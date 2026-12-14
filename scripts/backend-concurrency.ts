import dotenv from 'dotenv';
dotenv.config({path:'.env.local'});dotenv.config();
import {PrismaClient} from '@prisma/client';
import {randomUUID} from 'crypto';
import assert from 'node:assert/strict';
import {processScheduledReminder} from '../lib/scheduled-reminders';
import {deliverOwnedInvoice} from '../lib/invoice-delivery';
const db=new PrismaClient({log:[]});
const userId=randomUUID();
async function main(){
 let deliveries=0;
 try{
  await db.user.create({data:{id:userId,email:`concurrency-${userId}@example.invalid`,name:'Disposable verification',password:'not-a-login-hash',reminderEmails:true}});
  const invoice=await db.invoice.create({data:{userId,invoiceNumber:'VERIFY',clientName:'Test',clientEmail:'verification@example.invalid',amount:100,status:'sent',date:'2026-12-01',dueDate:'2026-12-02'}});
  const deliver=async()=>{deliveries++;return true;};
  const results=await Promise.all(Array.from({length:4},()=>processScheduledReminder(db,invoice.id,new Date('2026-12-13T12:00:00Z'),deliver)));
  assert.equal(deliveries,1);assert.equal(results.reduce((n,r)=>n+r.remindersSent,0),1);assert.equal(results.reduce((n,r)=>n+r.markedOverdue,0),1);
  const saved=await db.invoice.findUniqueOrThrow({where:{id:invoice.id}});assert.equal(saved.remindersSent,1);
  await db.invoice.update({where:{id:invoice.id},data:{status:'paid'}});
  const settled=await processScheduledReminder(db,invoice.id,new Date('2026-12-20T12:00:00Z'),deliver);
  assert.equal(settled.remindersSent,0);assert.equal((await db.invoice.findUniqueOrThrow({where:{id:invoice.id}})).status,'paid');assert.equal(deliveries,1);
  const draft=await db.invoice.create({data:{userId,invoiceNumber:'SEND-VERIFY',clientName:'Test',clientEmail:'verification@example.invalid',status:'draft',amount:100}});
  let sends=0;
  const resultsSend=await Promise.all(Array.from({length:3},()=>deliverOwnedInvoice(db,userId,draft.id,async()=>{sends++;return true;})));
  assert.equal(sends,1);assert.equal(resultsSend.filter(result=>result.alreadySent).length,2);
  assert.equal((await db.invoice.findUniqueOrThrow({where:{id:draft.id}})).emailSent,true);
  await db.invoice.update({where:{id:draft.id},data:{status:'paid'}});
  assert.equal((await deliverOwnedInvoice(db,userId,draft.id,async()=>{sends++;return true;})).status,409);
  const failedDraft=await db.invoice.create({data:{userId,invoiceNumber:'SEND-FAILED',clientName:'Test',clientEmail:'verification@example.invalid',status:'draft'}});
  assert.equal((await deliverOwnedInvoice(db,userId,failedDraft.id,async()=>false)).status,502);
  assert.equal((await db.invoice.findUniqueOrThrow({where:{id:failedDraft.id}})).status,'draft');
  assert.equal((await deliverOwnedInvoice(db,'foreign-owner',failedDraft.id,async()=>{sends++;return true;})).status,404);
  console.log(JSON.stringify({passed:true,checks:14,concurrentSchedulers:4,deliveries:'mock only',fixtures:'generated account deleted in finally'}));
 }finally{await db.user.deleteMany({where:{id:userId}});await db.$disconnect();}
}
main().catch(e=>{console.error({passed:false,error:e instanceof Error?e.message:'Concurrency verification failed'});process.exitCode=1;});
