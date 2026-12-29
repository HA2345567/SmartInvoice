import { createHash, randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from './prisma';
import { checkRateLimit, getClientIp } from './rate-limit';
import {readProposalFinancials,withProposalFinancials,storedProposalFinancials,proposalFinancialBreakdown} from './proposal-financials';

const headers = {'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer', 'X-Robots-Tag':'noindex, nofollow', 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'", 'Content-Type':'text/html; charset=utf-8'};
const escape = (v:unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export const hashProposalToken = (token:string) => createHash('sha256').update(token).digest('hex');
export function proposalSnapshot(p:any) {
  let items = p.items;
  if (typeof items === 'string') { try { items = JSON.parse(items); } catch { items = []; } }
  return {title:String(p.title || ''), number:String(p.proposalNumber || ''), clientName:String(p.clientName || ''), clientEmail:String(p.clientEmail || ''), amount:Number(p.amount || 0), items:Array.isArray(items) ? items.map((i:any) => ({description:String(i.description || ''),quantity:Number(i.quantity || 0),rate:Number(i.rate || 0)})) : [], scope:String(p.scope || ''), terms:String(p.terms || ''), date:String(p.date || ''), validUntilDays:Number(p.validUntilDays || 30),...(storedProposalFinancials(p)?{financials:storedProposalFinancials(p)}:{})};
}
const digest = (p:any) => createHash('sha256').update(JSON.stringify(proposalSnapshot(p))).digest('hex');
export async function issueProposalLink(db:any, ownerId:string, proposal:any, now = new Date()) {
  const token = randomBytes(32).toString('hex');
  const snapshot = proposalSnapshot(proposal);
  await db.workspaceRecord.create({data:{userId:ownerId,kind:'proposal-public',id:hashProposalToken(token),data:{proposalId:proposal.id,expiresAt:new Date(now.getTime()+7*86400000).toISOString(),digest:digest(proposal),snapshot}}});
  return token;
}
function page(title:string, body:string, status=200) {
  return new NextResponse(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><style>body{margin:0;background:#f4f4f5;color:#18181b;font:16px/1.6 system-ui}main{max-width:760px;margin:32px auto;background:white;padding:32px;border-radius:16px}table{width:100%;border-collapse:collapse}td,th{padding:12px;border-bottom:1px solid #ddd;text-align:left}.lines{white-space:pre-wrap}button{background:#171717;color:white;padding:14px 24px;border:0;border-radius:8px;cursor:pointer}@media(max-width:600px){main{margin:0;padding:20px;border-radius:0}}</style></head><body><main>${body}</main></body></html>`, {status,headers});
}
function validUntil(snapshot:any): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(snapshot.date)) return null;
  const date = new Date(snapshot.date + 'T00:00:00.000Z');
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + snapshot.validUntilDays);
  return date.toISOString().slice(0,10);
}
const unavailable = () => page('Proposal unavailable','<h1>Proposal unavailable</h1><p>This link is invalid, expired, or the proposal has changed. Please contact the sender.</p>',404);
export function createPublicProposal(deps:{db?:any; now?:()=>Date}={}) {
  const db=deps.db || prisma, now=deps.now || (()=>new Date());
  async function lookup(token:string) {
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const link=await db.workspaceRecord.findFirst({where:{kind:'proposal-public',id:hashProposalToken(token)}});
    if (!link || !Number.isFinite(Date.parse(link.data?.expiresAt)) || Date.parse(link.data.expiresAt)<=now().getTime()) return null;
    let proposal=await db.proposal.findFirst({where:{id:link.data.proposalId,userId:link.userId}});
    if(proposal)proposal=withProposalFinancials(proposal,await readProposalFinancials(db,link.userId,proposal.id));
    if (!proposal || digest(proposal)!==link.data.digest || !['sent','accepted'].includes(proposal.status)) return null;
    return {link,proposal};
  }
  return {
    async GET(_req:NextRequest,{params}:{params:{token:string}}) {
      try {
        const result=await lookup(params.token); if(!result) return unavailable();
        const {proposal,link}=result, s=link.data.snapshot;
        const rows=s.items.map((i:any)=>`<tr><td>${escape(i.description)}</td><td>${escape(i.quantity)}</td><td>USD ${escape(Number(i.rate).toFixed(2))}</td></tr>`).join('');
        const until=validUntil(s);
        const expired=Boolean(until && now().toISOString().slice(0,10)>until);
        const action=proposal.status==='accepted' ? '<p><strong>This proposal has been accepted.</strong></p>' : expired ? '<p>This proposal has expired. Please contact the sender.</p>' : '<form method="post"><p>By selecting Accept proposal, you confirm that you accept the proposal shown above.</p><button type="submit">Accept proposal</button></form>';
        return page(s.title,`<p>Proposal ${escape(s.number)}</p><h1>${escape(s.title)}</h1><p>Prepared for ${escape(s.clientName)}</p>${until ? `<p>Valid until ${escape(until)}</p>` : ''}<p class="lines">${escape(s.scope)}</p><table><thead><tr><th>Description</th><th>Quantity</th><th>Rate</th></tr></thead><tbody>${rows}</tbody></table>${proposalFinancialBreakdown(s.financials)}<p><strong>Total: USD ${escape(Number(s.amount).toFixed(2))}</strong></p><p class="lines">${escape(s.terms)}</p>${action}`);
      } catch { return page('Temporarily unavailable','<h1>Temporarily unavailable</h1><p>Please try again later.</p>',503); }
    },
    async POST(req:NextRequest,{params}:{params:{token:string}}) {
      try {
        const limit=checkRateLimit(`proposal-public:${getClientIp(req)}`,30,60000);
        if (!limit.allowed) return page('Please wait','<h1>Please wait</h1><p>Try again shortly.</p>',429);
        const origin=req.headers.get('origin');
        if (origin && origin !== req.nextUrl.origin) return page('Request rejected','<h1>Request rejected</h1>',403);
        const result=await lookup(params.token); if(!result) return unavailable();
        if(result.proposal.status==='accepted') return page('Proposal accepted','<h1>Proposal accepted</h1><p>This proposal has already been accepted.</p>');
        const until=validUntil(result.link.data.snapshot);
        if (until && now().toISOString().slice(0,10)>until) return page('Proposal expired','<h1>Proposal expired</h1><p>Please contact the sender.</p>',409);
        const {link,proposal}=result, acceptedAt=now().toISOString();
        const accepted=await db.$transaction(async (tx:any)=>{
          const changed=await tx.proposal.updateMany({where:{id:proposal.id,userId:link.userId,status:'sent',updatedAt:proposal.updatedAt},data:{status:'accepted',updatedAt:acceptedAt}});
          if(!changed.count) return false;
          await tx.workspaceRecord.create({data:{userId:link.userId,kind:'proposal-acceptance',id:hashProposalToken(params.token),data:{proposalId:proposal.id,acceptedAt,digest:link.data.digest}}});
          return true;
        });
        if(!accepted) return page('Proposal changed','<h1>Proposal changed</h1><p>Please reload and contact the sender if necessary.</p>',409);
        return page('Proposal accepted',`<h1>Proposal accepted</h1><p>Your acceptance was recorded on ${escape(acceptedAt)}.</p>`);
      } catch { return page('Temporarily unavailable','<h1>Temporarily unavailable</h1><p>Please try again later.</p>',503); }
    }
  };
}
