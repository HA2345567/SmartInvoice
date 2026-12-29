import { NextRequest, NextResponse } from 'next/server';
import { prisma } from './prisma';
import { getWorkspaceUser, workspaceErrorResponse } from './workspace-access';
import { EmailService } from './email-service';
import {proposalEmailText} from './email-copy';
import { checkRateLimit } from './rate-limit';
import { issueProposalLink } from './proposal-public';
import {readProposalFinancials,withProposalFinancials,proposalFinancialBreakdown} from './proposal-financials';

const escape = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function proposalEmail(proposal: any, sender: string, url?: string) {
  let items = proposal.items;
  if (typeof items === 'string') { try { items = JSON.parse(items); } catch { items = []; } }
  const rows = (Array.isArray(items) ? items : []).map((item: any) =>
    `<tr><td>${escape(item.description)}</td><td>${escape(item.quantity)}</td><td>${escape(item.rate ?? item.unitPrice ?? 0)}</td></tr>`).join('');
  return `<p>Hello ${escape(proposal.clientName)},</p><p>${escape(sender)} has prepared a proposal for you.</p><h1>${escape(proposal.title)}</h1><p>Proposal ${escape(proposal.proposalNumber)}</p><p style="white-space:pre-wrap">${escape(proposal.scope)}</p><table><thead><tr><th>Description</th><th>Quantity</th><th>Rate (USD)</th></tr></thead><tbody>${rows}</tbody></table>${proposalFinancialBreakdown(proposal)}<p><strong>Total: USD ${Number(proposal.amount || 0).toFixed(2)}</strong></p><p style="white-space:pre-wrap">${escape(proposal.terms)}</p>${url ? `<p><a href="${escape(url)}">Review and accept this proposal</a> (link expires in seven days).</p>` : ''}<p>Contact the sender with any questions.</p>`;
}

export function createProposalDelivery(deps: { db?: any; auth?: typeof getWorkspaceUser; send?: (data: {to:string;subject:string;text:string}) => Promise<boolean>; configured?: () => boolean; baseUrl?: string } = {}) {
  const db = deps.db || prisma, auth = deps.auth || getWorkspaceUser;
  return async (request: NextRequest, { params }: { params: { id: string } }) => {
    try {
      const user = await auth(request);
      if (!user) return NextResponse.json({error:'Unauthorized'}, {status:401});
      if (user.workspaceRole === 'viewer') return NextResponse.json({error:'Viewer access is read-only'}, {status:403});
      let proposal = await db.proposal.findFirst({where:{id:params.id,userId:user.id}});
      if (!proposal) return NextResponse.json({error:'Proposal not found'}, {status:404});
      if (proposal.status !== 'draft') return NextResponse.json({error:'Only draft proposals can be sent'}, {status:409});
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(proposal.clientEmail)) return NextResponse.json({error:'A valid client email is required'}, {status:400});
      if (!(deps.configured || (() => Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS)))()) return NextResponse.json({error:'Email delivery is not configured'}, {status:503});
      proposal=withProposalFinancials(proposal,await readProposalFinancials(db,user.id,params.id));
      let origin: URL;
      try { origin = new URL(deps.baseUrl || process.env.NEXT_PUBLIC_APP_URL || ''); if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password) throw new Error(); }
      catch { return NextResponse.json({error:'Public proposal URL is not configured'}, {status:503}); }
      const limit = checkRateLimit(`proposal-send:${user.actorId}`, 10, 60000);
      if (!limit.allowed) return NextResponse.json({error:'Please wait before sending more proposals'}, {status:429});
      const kind = 'proposal-delivery', id = params.id;
      try {
        await db.workspaceRecord.create({data:{userId:user.id,kind,id,data:{state:'pending',recipient:proposal.clientEmail,startedAt:new Date().toISOString()}}});
      } catch (error: any) {
        if (error.code !== 'P2002') throw error;
        return NextResponse.json({error:'A delivery attempt already exists. Reconcile its outcome before sending again.'}, {status:409});
      }
      const token = await issueProposalLink(db, user.id, proposal);
      const publicUrl = new URL(`/api/proposals/public/${token}`, origin).href;
      let sent = false;
      try { sent = await (deps.send || (data => new EmailService().sendEmail(data)))({to:proposal.clientEmail,subject:`Proposal ${proposal.proposalNumber}: ${proposal.title}`.replace(/[\r\n]/g,' '),text:proposalEmailText(proposal,user.company || user.name || 'SmartInvoice',publicUrl)}); } catch {}
      if (!sent) {
        await db.workspaceRecord.update({where:{userId_kind_id:{userId:user.id,kind,id}},data:{data:{state:'unknown',recipient:proposal.clientEmail}}});
        return NextResponse.json({error:'Delivery outcome is unconfirmed. Reconcile before retrying.'}, {status:502});
      }
      const [updated] = await db.$transaction([
        db.proposal.updateMany({where:{id,userId:user.id,status:'draft',updatedAt:proposal.updatedAt},data:{status:'sent',updatedAt:new Date().toISOString()}}),
        db.workspaceRecord.update({where:{userId_kind_id:{userId:user.id,kind,id}},data:{data:{state:'sent',recipient:proposal.clientEmail,sentAt:new Date().toISOString()}}}),
      ]);
      if (!updated.count) return NextResponse.json({error:'Email was sent, but the proposal changed concurrently. Reconcile its status.'}, {status:409});
      return NextResponse.json({status:'sent'});
    } catch (error) { return workspaceErrorResponse(error); }
  };
}
