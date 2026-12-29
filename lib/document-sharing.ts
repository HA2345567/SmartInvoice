import {createHash,randomBytes} from 'crypto';
import {NextRequest,NextResponse} from 'next/server';
import {prisma} from './prisma';
import {getWorkspaceUser,workspaceErrorResponse} from './workspace-access';
import {EmailService} from './email-service';

type Kind='quotes'|'pages';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};
const hash=(token:string)=>createHash('sha256').update(token).digest('hex');
const escape=(text:string)=>text.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const tokenPattern=/^[a-f0-9]{64}$/;
const unavailable=()=>NextResponse.json({error:'Document link is unavailable or expired'},{status:404,headers});

export function publicDocument(kind:Kind,data:any){
 const keys=kind==='quotes'?['number','client','address','date','validUntil','currency','notes','items','subtotal','discount','tax','taxAmount','total','appearance','sectionOrder']:['title','customer','blocks','appearance'];
 return Object.fromEntries(keys.filter(key=>data[key]!==undefined).map(key=>[key,data[key]]));
}

export function publicDocumentHtml(kind:Kind,data:any){
 const amount=(value:unknown)=>escape(`${data.currency||''} ${Number(value||0).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})}`);
 const content=kind==='quotes'?`<p>Quote ${escape(String(data.number||''))}</p><h1>${escape(String(data.client||''))}</h1><p class="lines">${escape(String(data.address||''))}</p><p>Issued ${escape(String(data.date||''))} · Valid until ${escape(String(data.validUntil||''))}</p><table><thead><tr><th>Description</th><th>Qty</th><th>Rate</th><th>Amount</th></tr></thead><tbody>${(data.items||[]).map((item:any)=>`<tr><td class="lines">${escape(String(item.description||''))}</td><td>${escape(String(item.quantity))}</td><td>${amount(item.rate)}</td><td>${amount(Number(item.quantity)*Number(item.rate))}</td></tr>`).join('')}</tbody></table><dl><dt>Subtotal</dt><dd>${amount(data.subtotal)}</dd><dt>Discount</dt><dd>${amount(data.discount)}</dd><dt>Tax</dt><dd>${amount(data.taxAmount)}</dd><dt>Total</dt><dd><strong>${amount(data.total)}</strong></dd></dl><p class="lines">${escape(String(data.notes||''))}</p>`:`<h1>${escape(String(data.title||'Shared document'))}</h1>${(data.blocks||[]).map((block:any)=>`<${block.type==='heading'?'h2':'p'} class="lines">${escape(String(block.text||''))}</${block.type==='heading'?'h2':'p'}>`).join('')}`;
 return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Shared ${kind==='quotes'?'quote':'page'}</title><style>body{margin:0;background:#f4f4f5;color:#18181b;font:15px/1.6 system-ui,sans-serif}main{max-width:760px;margin:32px auto;padding:32px;background:white;border-radius:16px;overflow-wrap:anywhere}table{width:100%;border-collapse:collapse;margin:32px 0}th,td{text-align:right;padding:12px 4px;border-bottom:1px solid #ddd}th:first-child,td:first-child{text-align:left}dl{display:grid;grid-template-columns:1fr auto;max-width:320px;margin:24px 0 24px auto}dd{text-align:right}.lines{white-space:pre-wrap}@media(max-width:600px){main{margin:0;padding:20px;border-radius:0}table{font-size:12px}}</style><main>${content}</main></html>`;
}

/** Separate share records cannot be replaced by ordinary document CRUD input. */
export function documentSharing(kind:Kind,deps:{db?:any;auth?:typeof getWorkspaceUser;send?:(data:{to:string;subject:string;text:string})=>Promise<boolean>;now?:()=>Date}={}){
 const db=deps.db||prisma,auth=deps.auth||getWorkspaceUser,now=deps.now||(()=>new Date());
 const shareKind=`document-share-${kind}`,deliveryKind=`document-delivery-${kind}`;
 const error=(e:unknown)=>workspaceErrorResponse(e);
 async function issue(ownerId:string,id:string){
  const token=randomBytes(32).toString('hex'),expiresAt=new Date(now().getTime()+7*86400000).toISOString();
  await db.workspaceRecord.create({data:{userId:ownerId,kind:shareKind,id:hash(token),data:{documentId:id,expiresAt}}});
  return {token,expiresAt};
 }
 async function owned(req:NextRequest,id:string){
  const user=await auth(req);if(!user)return {response:NextResponse.json({error:'Unauthorized'},{status:401})};
  if(user.workspaceRole==='viewer')return {response:NextResponse.json({error:'Viewer access is read-only'},{status:403})};
  const row=await db.workspaceRecord.findUnique({where:{userId_kind_id:{userId:user.id,kind,id}}});
  return row?{user,row}:{response:NextResponse.json({error:'Document not found'},{status:404})};
 }
 return {
 async share(req:NextRequest,{params}:{params:{id:string}}){try{
  const access=await owned(req,params.id);if(access.response)return access.response;
  const link=await issue(access.user.id,params.id);
  return NextResponse.json({...link,path:`/api/${kind}/public/${link.token}`},{status:201,headers});
 }catch(e){return error(e);}},
 async revoke(req:NextRequest,{params}:{params:{id:string}}){try{
  const access=await owned(req,params.id);if(access.response)return access.response;
  await db.workspaceRecord.deleteMany({where:{userId:access.user.id,kind:shareKind,data:{path:['documentId'],equals:params.id}}});
  return new NextResponse(null,{status:204,headers});
 }catch(e){return error(e);}},
 async publicRead(req:NextRequest,{params}:{params:{token:string}}){try{
  if(!tokenPattern.test(params.token))return unavailable();
  const link=await db.workspaceRecord.findFirst({where:{kind:shareKind,id:hash(params.token)}});
  if(!link||!link.data?.expiresAt||Date.parse(link.data.expiresAt)<=now().getTime()||!Number.isFinite(Date.parse(link.data.expiresAt)))return unavailable();
  const row=await db.workspaceRecord.findUnique({where:{userId_kind_id:{userId:link.userId,kind,id:link.data.documentId}}});
  if(!row)return unavailable();
  if(req.headers.get('accept')?.includes('text/html'))return new NextResponse(publicDocumentHtml(kind,row.data),{headers:{...headers,'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"}});
  return NextResponse.json({type:kind==='quotes'?'quote':'page',document:publicDocument(kind,row.data)},{headers});
 }catch(e){return error(e);}},
 async send(req:NextRequest,{params}:{params:{id:string}}){try{
  const access=await owned(req,params.id);if(access.response)return access.response;
  const {user,row}=access;let to=String(row.data.email||'');
  if(kind==='pages'){
   const raw=await req.text();if(raw.length>2048)return NextResponse.json({error:'Request too large'},{status:400});
   let input:any;try{input=JSON.parse(raw);}catch{return NextResponse.json({error:'Invalid JSON'},{status:400});}
   if(typeof input.email!=='string'||!/^\S+@\S+\.\S+$/.test(input.email))return NextResponse.json({error:'Customer email is required'},{status:400});
   const customer=await db.client.findFirst({where:{userId:user.id,name:String(row.data.customer||''),email:input.email}});
   if(!customer)return NextResponse.json({error:'Recipient must match this page customer'},{status:400});
   to=customer.email;
  }
  if(!/^\S+@\S+\.\S+$/.test(to))return NextResponse.json({error:'Save a valid customer email before sending'},{status:400});
  const origin=process.env.NEXT_PUBLIC_APP_URL;
  if(!origin||!/^https?:\/\//.test(origin))return NextResponse.json({error:'Document delivery URL is not configured'},{status:503});
  // A durable unique ledger prevents retries from duplicating an ambiguous send.
  try{await db.workspaceRecord.create({data:{userId:user.id,kind:deliveryKind,id:params.id,data:{state:'pending',documentId:params.id,recipient:to,startedAt:now().toISOString()}}});}
  catch(e:any){if(e.code!=='P2002')throw e;const previous=await db.workspaceRecord.findUnique({where:{userId_kind_id:{userId:user.id,kind:deliveryKind,id:params.id}}});return NextResponse.json({status:previous?.data?.state||'pending',message:previous?.data?.state==='sent'?'Already sent':'Delivery requires reconciliation before another attempt'},{status:previous?.data?.state==='sent'?200:409,headers});}
  const link=await issue(user.id,params.id),url=new URL(`/api/${kind}/public/${link.token}`,origin).href;
  const title=String(kind==='quotes'?row.data.number:row.data.title)||'Document';
  let sent=false;try{sent=await (deps.send||((data)=>new EmailService().sendEmail(data)))({to,subject:`${kind==='quotes'?'Quote':'Page'}: ${title}`.replace(/[\r\n]/g,' '),text:`Hello,\n\n${String(user.company||user.name||'SmartInvoice')} shared ${title} with you through SmartInvoice.\n\nView the document\n${url}\n\nThis link expires in seven days. Keep it private and contact the sender if you need an updated link.\n\nThank you,\nThe SmartInvoice team`});}catch{}
  await db.workspaceRecord.update({where:{userId_kind_id:{userId:user.id,kind:deliveryKind,id:params.id}},data:{data:{state:sent?'sent':'unknown',documentId:params.id,recipient:to,finishedAt:now().toISOString()}}});
  return NextResponse.json({status:sent?'sent':'unknown',message:sent?'Document sent':'Delivery outcome is unconfirmed; reconcile before retrying'},{status:sent?200:502,headers});
 }catch(e){return error(e);}},
 };
}
