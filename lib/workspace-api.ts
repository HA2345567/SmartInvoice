import {NextRequest,NextResponse} from 'next/server';
import {randomUUID} from 'crypto';
import {ZodError} from 'zod';
import {getWorkspaceUser as defaultAuth} from './workspace-access';
import {prisma as defaultPrisma} from './prisma';
import {recordId,validateWorkspaceRecord,type WorkspaceKind} from './workspace-schemas';
import {assignDocumentNumber} from './document-numbering';
import {INTERNAL_PREFERENCE_PREFIXES,internalPreferenceId} from './workspace-internal-records';

const noStore={'Cache-Control':'private, no-store'};
function output(row:any){return {...row.data,id:row.id,_version:row.version,createdAt:row.createdAt,updatedAt:row.updatedAt};}
async function payload(req:NextRequest){const raw=await req.text();if(Buffer.byteLength(raw)>512*1024)throw new RangeError('Document is too large');try{return JSON.parse(raw);}catch{throw new SyntaxError('Invalid JSON');}}
function failure(error:any){
 if(error instanceof ZodError)return NextResponse.json({error:'Invalid document',details:error.issues.map(i=>({field:i.path.join('.'),message:i.message}))},{status:400});
 if(error instanceof SyntaxError||error instanceof RangeError)return NextResponse.json({error:error.message},{status:400});
 if(error?.code==='P2002')return NextResponse.json({error:'A document with this number or ID already exists'},{status:409});
 console.error('Workspace operation failed',{code:error?.code||'INTERNAL'});
 return NextResponse.json({error:'Unable to save or load this document. Please retry.'},{status:500});
}
type Context={params:{id:string}};
export function workspaceHandlers(kind:WorkspaceKind,dependencies?:{db:typeof defaultPrisma;authenticate:typeof defaultAuth}){
 const prisma=dependencies?.db||defaultPrisma;
 const getAuthUser=dependencies?.authenticate||defaultAuth;
 return {
 async list(req:NextRequest){const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});try{
  const cursor=req.nextUrl.searchParams.get('cursor');const rows=await prisma.workspaceRecord.findMany({where:{userId:user.id,kind,...(cursor?{id:{gt:recordId.parse(cursor)}}:{}),...(kind==='preferences'?{AND:INTERNAL_PREFERENCE_PREFIXES.map(prefix=>({id:{not:{startsWith:prefix}}}))}:{})},orderBy:{id:'asc'},take:251});
  const more=rows.length>250;const items=rows.slice(0,250);return NextResponse.json(items.map(output),{headers:{...noStore,...(more?{'X-Next-Cursor':items[items.length-1].id}:{})}});
 }catch(e){return failure(e);}},
 async create(req:NextRequest){const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});try{
  const body=await payload(req);const id=recordId.parse(body?.id||randomUUID());const data=validateWorkspaceRecord(kind,body);
  if(kind==='preferences'&&internalPreferenceId(id))return NextResponse.json({error:'This document ID is reserved.'},{status:400});
  if(kind==='pages'&&data.projectId&&!await prisma.project.findFirst({where:{id:String(data.projectId),userId:user.id},select:{id:true}}))return NextResponse.json({error:'Project not found'},{status:404});
  const row=kind==='quotes'?await prisma.$transaction(async tx=>{
   const number=await assignDocumentNumber(tx,user.id,'quote',data.number);return tx.workspaceRecord.create({data:{userId:user.id,kind,id,data:{...data,number} as any}});
  }):await prisma.workspaceRecord.create({data:{userId:user.id,kind,id,data:data as any}});return NextResponse.json(output(row),{status:201,headers:noStore});
 }catch(e){return failure(e);}},
 async get(req:NextRequest,{params}:Context){const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});try{
  if(kind==='preferences'&&internalPreferenceId(params.id))return NextResponse.json({error:'Document not found'},{status:404});
  const row=await prisma.workspaceRecord.findUnique({where:{userId_kind_id:{userId:user.id,kind,id:recordId.parse(params.id)}}});return row?NextResponse.json(output(row),{headers:noStore}):NextResponse.json({error:'Document not found'},{status:404});
 }catch(e){return failure(e);}},
 async update(req:NextRequest,{params}:Context){const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});try{
  const id=recordId.parse(params.id),body=await payload(req),data=validateWorkspaceRecord(kind,body);
  if(kind==='preferences'&&internalPreferenceId(id))return NextResponse.json({error:'Document not found'},{status:404});
  if(!Number.isSafeInteger(body._version)||body._version<1)return NextResponse.json({error:'Document version is required. Reload before saving.'},{status:400});
  if(kind==='pages'&&data.projectId&&!await prisma.project.findFirst({where:{id:String(data.projectId),userId:user.id},select:{id:true}}))return NextResponse.json({error:'Project not found'},{status:404});
  const result=await prisma.$transaction(async tx=>{
   if(kind==='quotes'){
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`document-number:quote:${user.id}`}))`;
    const current=await tx.workspaceRecord.findUnique({where:{userId_kind_id:{userId:user.id,kind,id}}});if(!current||current.version!==body._version)return null;
    const previous=(current.data as any)?.number,desired=data.number||previous;
    data.number=desired&&desired===previous?desired:await assignDocumentNumber(tx,user.id,'quote',desired,{excludeId:id});
   }
   const changed=await tx.workspaceRecord.updateMany({where:{userId:user.id,kind,id,version:body._version},data:{data:data as any,version:{increment:1}}});if(!changed.count)return null;return tx.workspaceRecord.findUnique({where:{userId_kind_id:{userId:user.id,kind,id}}});});
  if(!result){const exists=await prisma.workspaceRecord.count({where:{userId:user.id,kind,id}});return NextResponse.json({error:exists?'This document changed elsewhere. Reload before saving.':'Document not found'},{status:exists?409:404});}
  return NextResponse.json(output(result),{headers:noStore});
 }catch(e){return failure(e);}},
 async remove(req:NextRequest,{params}:Context){const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});try{
  const id=recordId.parse(params.id);const version=Number(req.headers.get('If-Match'));if(!Number.isSafeInteger(version)||version<1)return NextResponse.json({error:'Document version is required'},{status:400});
  if(kind==='preferences'&&id==='plan-trial')return NextResponse.json({error:'Trial history cannot be reset or deleted.'},{status:403});
  if(kind==='preferences'&&internalPreferenceId(id))return NextResponse.json({error:'Document not found'},{status:404});
  const result=await prisma.workspaceRecord.deleteMany({where:{userId:user.id,kind,id,version}});return result.count?new NextResponse(null,{status:204}):NextResponse.json({error:'Document changed or was not found. Reload before deleting.'},{status:409});
 }catch(e){return failure(e);}},
};}
