import {DOCUMENT_NUMBER_TYPES,NUMBER_LIMIT,NUMBER_COUNTER_PREFIX,validNumberPrefix,type DocumentNumberType} from './document-number-config';
export {invoiceNumberType} from './document-number-config';
const storageKind='preferences';
const counterId=(type:DocumentNumberType)=>NUMBER_COUNTER_PREFIX+type;
const invoiceFamily=(type:DocumentNumberType)=>!['quote','proposal','receipt'].includes(type);
export class DocumentNumberConflict extends Error {code='P2002';constructor(){super('This document number already exists. Choose another number.');}}
const stem=(prefix:string)=>/[-/_.]$/.test(prefix)?prefix:prefix+'-';
function suffix(number:string,prefix:string):number {
 const start=stem(prefix);if(!number.startsWith(start))return 0;
 const match=/^(?:\d{8}-)?(\d{1,9})$/.exec(number.slice(start.length));return match?Number(match[1]):0;
}
async function state(tx:any,userId:string,type:DocumentNumberType,snapshot?:any){
 const [preference,user,counter]=snapshot?[snapshot.preference,snapshot.user,snapshot.records.find((r:any)=>r.kind===storageKind&&r.id===counterId(type))]:await Promise.all([
  tx.workspaceRecord.findUnique({where:{userId_kind_id:{userId,kind:'preferences',id:'invoicing'}}}),
  tx.user.findUnique({where:{id:userId},select:{invoicePrefix:true,autoGenerateNumbers:true}}),
  tx.workspaceRecord.findUnique({where:{userId_kind_id:{userId,kind:storageKind,id:counterId(type)}}}),
 ]);
 const values=preference?.data?.values||{},definition=DOCUMENT_NUMBER_TYPES[type];
 const selected=values[`${definition.label} Prefix`]??(type==='sales'?user?.invoicePrefix:undefined);
 const prefix=validNumberPrefix(selected)?selected:definition.prefix;
 const configured=Number(values[`Next ${definition.label} Number`]||1),persisted=Number(counter?.data?.next||1);
 const rows=snapshot?(invoiceFamily(type)?snapshot.invoices:type==='proposal'?snapshot.proposals:type==='quote'?snapshot.records.filter((r:any)=>r.kind==='quotes'):[]):invoiceFamily(type)?await tx.invoice.findMany({where:{userId,invoiceNumber:{startsWith:stem(prefix)}},select:{id:true,invoiceNumber:true}})
  :type==='proposal'?await tx.proposal.findMany({where:{userId,proposalNumber:{startsWith:stem(prefix)}},select:{id:true,proposalNumber:true}})
  :type==='quote'?await tx.workspaceRecord.findMany({where:{userId,kind:'quotes'},select:{id:true,data:true}}):[];
 const numbers=rows.map((r:any)=>String(r.invoiceNumber??r.proposalNumber??r.data?.number??''));
 const next=numbers.reduce((max:number,n:string)=>Math.max(max,suffix(n,prefix)+1),Math.max(1,Number.isSafeInteger(configured)&&configured<=NUMBER_LIMIT?configured:1,Number.isSafeInteger(persisted)?persisted:1));
 return {prefix,next,includeDate:values['Include date in number']===true,enabled:!invoiceFamily(type)||user?.autoGenerateNumbers!==false};
}
function format(value:Awaited<ReturnType<typeof state>>,now:Date){
 if(value.next>NUMBER_LIMIT)throw new RangeError('Document numbering limit reached. Contact support before creating another document.');
 return stem(value.prefix)+(value.includeDate?now.toISOString().slice(0,10).replaceAll('-','')+'-':'')+String(value.next).padStart(4,'0');
}
/** Called inside the document's transaction, so allocation rolls back if saving fails. */
export async function assignDocumentNumber(tx:any,userId:string,type:DocumentNumberType,requested?:unknown,options:{automatic?:boolean;excludeId?:string;now?:Date}={}){
 await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${invoiceFamily(type)?'invoice-number':'document-number:'+type}:${userId}`}))`;
 const current=await state(tx,userId,type),now=options.now||new Date();
 if(requested!==undefined&&requested!==null&&typeof requested!=='string')throw new RangeError('Document number must be text.');
 const automatic=options.automatic||!String(requested??'').trim();
 if(automatic&&!current.enabled)throw new RangeError('Automatic numbering is disabled. Enter a document number before saving.');
 const number=automatic?format(current,now):String(requested).trim();
 if(!number||number.length>64||/[\x00-\x1f]/.test(number))throw new RangeError('Document number must contain 1–64 printable characters.');
 const where={userId,...(options.excludeId?{id:{not:options.excludeId}}:{})};
 const duplicate=invoiceFamily(type)?await tx.invoice.findFirst({where:{...where,invoiceNumber:number},select:{id:true}})
  :type==='proposal'?await tx.proposal.findFirst({where:{...where,proposalNumber:number},select:{id:true}})
  :await tx.workspaceRecord.findFirst({where:{...where,kind:type==='quote'?'quotes':'receipts',data:{path:['number'],equals:number}},select:{id:true}});
 if(duplicate)throw new DocumentNumberConflict();
 const next=Math.max(current.next,automatic?current.next+1:suffix(number,current.prefix)+1);
 await tx.workspaceRecord.upsert({where:{userId_kind_id:{userId,kind:storageKind,id:counterId(type)}},create:{userId,kind:storageKind,id:counterId(type),data:{next}},update:{data:{next},version:{increment:1}}});
 return number;
}
/** Suggestions never consume a number. The authoritative value is assigned at save time. */
export async function previewDocumentNumber(db:any,userId:string,type:DocumentNumberType,now=new Date()){
 const current=await state(db,userId,type);return {type,...current,number:current.enabled?format(current,now):''};
}
export async function documentNumberOverview(db:any,userId:string){
 const [records,user,invoices,proposals]=await Promise.all([
  db.workspaceRecord.findMany({where:{userId,kind:{in:['preferences',storageKind,'quotes']}},select:{kind:true,id:true,data:true}}),
  db.user.findUnique({where:{id:userId},select:{invoicePrefix:true,autoGenerateNumbers:true}}),
  db.invoice.findMany({where:{userId},select:{invoiceNumber:true}}),db.proposal.findMany({where:{userId},select:{proposalNumber:true}}),
 ]);
 const snapshot={records,user,invoices,proposals,preference:records.find((r:any)=>r.kind==='preferences'&&r.id==='invoicing')};
 const entries=await Promise.all((Object.keys(DOCUMENT_NUMBER_TYPES) as DocumentNumberType[]).map(async type=>[type,await state(db,userId,type,snapshot)]));
 return Object.fromEntries(entries);
}
