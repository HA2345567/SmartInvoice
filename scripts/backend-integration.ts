import 'dotenv/config';
import dotenv from 'dotenv';
dotenv.config({path:'.env.local',override:true});
import {randomUUID} from 'crypto';
import assert from 'node:assert/strict';
import {PrismaClient} from '@prisma/client';
import {NextRequest} from 'next/server';
import {workspaceHandlers} from '../lib/workspace-api';
import {invoiceTrackedTime} from '../lib/time-billing';
import {deleteOwnedInvoice} from '../lib/invoice-deletion';
import {convertProposal} from '../lib/proposal-conversion';
const db=new PrismaClient({log:[]}),ids=[randomUUID(),randomUUID()];let checks=0;
const request=(method:string,data?:unknown,version?:number)=>new NextRequest('http://localhost/api/products',{method,headers:{'Content-Type':'application/json',...(version?{'If-Match':String(version)}:{})},...(data?{body:JSON.stringify(data)}:{})});
const check=(actual:unknown,expected:unknown)=>{assert.deepEqual(actual,expected);checks++;};
async function main(){
 try{await db.$transaction(async tx=>{
  for(const id of ids)await tx.user.create({data:{id,email:`backend-check-${id}@example.invalid`,name:'Temporary verification',password:'unused-not-a-login-hash'}});
  const adapter:any={workspaceRecord:tx.workspaceRecord,project:tx.project,$transaction:async(fn:any)=>fn(tx)};
  const handlers=(kind:'products'|'quotes'|'pages',id:string)=>workspaceHandlers(kind,{db:adapter,authenticate:async()=>({id} as any)});
  for(const kind of ['products','quotes','pages'] as const){
   const a=handlers(kind,ids[0]),b=handlers(kind,ids[1]),id=randomUUID();
   const value=kind==='products'?{name:'Consulting',price:125,quantity:2}:kind==='pages'?{title:'Brief',customer:'Test',status:'Draft',blocks:[]}:{number:'Q-TEST',client:'Test',currency:'USD',date:'2026-12-01',validUntil:'2026-12-31',items:[{id:'item',description:'Consulting',quantity:2,rate:125}]};
   const created=await a.create(request('POST',{id,...value,userId:ids[1]}));check(created.status,201);
   check(await (await b.list(request('GET'))).json(),[]);
   check((await b.get(request('GET'),{params:{id}})).status,404);
   check((await b.update(request('PUT',{...value,_version:1}),{params:{id}})).status,404);
   check((await a.update(request('PUT',{...value,_version:1}),{params:{id}})).status,200);
   check((await a.update(request('PUT',{...value,_version:1}),{params:{id}})).status,409);
   check((await a.remove(request('DELETE',undefined,1),{params:{id}})).status,409);
   check((await a.remove(request('DELETE',undefined,2),{params:{id}})).status,204);
  }
  const project=await tx.project.create({data:{userId:ids[0],name:'Verification project'}});
  await tx.timeEntry.create({data:{userId:ids[0],projectId:project.id,startedAt:new Date().toISOString()}});
  await tx.$executeRawUnsafe('SAVEPOINT duplicate_timer');let duplicate=false;
  try{await tx.timeEntry.create({data:{userId:ids[0],projectId:project.id,startedAt:new Date().toISOString()}});}catch(e){duplicate=(e as any).code==='P2002';}
  await tx.$executeRawUnsafe('ROLLBACK TO SAVEPOINT duplicate_timer');check(duplicate,true);
  const client=await tx.client.create({data:{userId:ids[0],name:'Verification customer',email:'verification@example.invalid'}});
  await tx.project.update({where:{id:project.id},data:{clientId:client.id}});
  await tx.timeEntry.updateMany({where:{userId:ids[0]},data:{stoppedAt:new Date().toISOString(),durationSeconds:3600,hourlyRate:125}});
  const entry=await tx.timeEntry.findFirstOrThrow({where:{userId:ids[0]}}),billing={projectId:project.id,entryIds:[entry.id],idempotencyKey:randomUUID()};
  const nested:any={$transaction:async(fn:any)=>fn(tx)};
  const proposal=await tx.proposal.create({data:{
   userId:ids[0],proposalNumber:'CONVERSION-CHECK',title:'Conversion check',
   clientName:'Temporary customer',clientEmail:'conversion@example.invalid',
   amount:999999,status:'sent',
   items:JSON.stringify([{description:'Design',quantity:2,rate:125}]),
  }});
  check(await convertProposal(nested,ids[1],proposal.id),null);
  const converted=await convertProposal(nested,ids[0],proposal.id,new Date('2026-12-17T00:00:00Z'));
  assert.ok(converted);
  check(Number(converted.amount),250);
  check(Number(converted.subtotal),250);
  check((converted.items as any[])[0].amount,250);
  check(converted.dueDate,'2027-01-16');
  check((await tx.proposal.findUniqueOrThrow({where:{id:proposal.id}})).status,'accepted');
  check((await convertProposal(nested,ids[0],proposal.id)).id,converted.id);
  check(await tx.invoice.count({where:{userId:ids[0],metadata:{path:['convertedFromProposalId'],equals:proposal.id}}}),1);
  const invalidProposal=await tx.proposal.create({data:{
   userId:ids[0],proposalNumber:'INVALID-CONVERSION',title:'Invalid conversion',
   clientName:'Temporary customer',clientEmail:'conversion@example.invalid',
   items:'invalid JSON',
  }});
  let invalidConversionRejected=false;
  try{await convertProposal(nested,ids[0],invalidProposal.id);}catch(error){invalidConversionRejected=error instanceof SyntaxError;}
  check(invalidConversionRejected,true);
  check(await tx.invoice.count({where:{userId:ids[0],metadata:{path:['convertedFromProposalId'],equals:invalidProposal.id}}}),0);
  check((await tx.proposal.findUniqueOrThrow({where:{id:invalidProposal.id}})).status,'draft');
  const invoice=await invoiceTrackedTime(nested,ids[0],billing);check(Number(invoice.amount),125);
  check((await invoiceTrackedTime(nested,ids[0],billing)).id,invoice.id);
  let fingerprintRejected=false;try{await invoiceTrackedTime(nested,ids[0],{...billing,entryIds:[randomUUID()]});}catch{fingerprintRejected=true;}check(fingerprintRejected,true);
  check((await tx.timeEntry.findUniqueOrThrow({where:{id:entry.id}})).invoiced,true);
  let rejected=false;try{await invoiceTrackedTime(nested,ids[1],billing);}catch{rejected=true;}check(rejected,true);
  rejected=false;try{await invoiceTrackedTime(nested,ids[0],{...billing,idempotencyKey:randomUUID()});}catch{rejected=true;}check(rejected,true);
  check(await deleteOwnedInvoice(nested,ids[1],invoice.id),false);
  check(await deleteOwnedInvoice(nested,ids[0],invoice.id),true);
  check((await tx.timeEntry.findUniqueOrThrow({where:{id:entry.id}})).invoiced,false);
  const settled=await invoiceTrackedTime(nested,ids[0],{...billing,idempotencyKey:randomUUID()});
  await tx.invoice.update({where:{id:settled.id},data:{status:'paid'}});
  rejected=false;try{await deleteOwnedInvoice(nested,ids[0],settled.id);}catch{rejected=true;}check(rejected,true);
  check((await tx.timeEntry.findUniqueOrThrow({where:{id:entry.id}})).invoiced,true);
  throw new Error('EXPECTED_TEST_ROLLBACK');
 },{timeout:120000});}catch(e){if(!(e instanceof Error)||e.message!=='EXPECTED_TEST_ROLLBACK')throw e;}
 check(await db.user.count({where:{id:{in:ids}}}),0);
 console.log(JSON.stringify({passed:true,checks,resources:['products','quotes','pages','timer uniqueness','time billing and retries','proposal conversion, totals and retries'],fixtures:'transaction rolled back; no existing records changed'}));
}
main().catch(e=>{console.error(JSON.stringify({passed:false,error:e instanceof Error?e.message:'Integration failure'}));process.exitCode=1;}).finally(()=>db.$disconnect());
