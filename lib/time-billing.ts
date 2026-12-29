import {randomBytes} from 'crypto';
import {z} from 'zod';
import {PrismaClient} from '@prisma/client';
import {invoiceTotals} from './invoice-validation';
import {assignDocumentNumber} from './document-numbering';
export const timeBillingSchema=z.object({projectId:z.string().uuid(),entryIds:z.array(z.string().uuid()).min(1).max(100).refine(v=>new Set(v).size===v.length),idempotencyKey:z.string().uuid()});
export async function invoiceTrackedTime(db:Pick<PrismaClient,'$transaction'>,userId:string,data:z.infer<typeof timeBillingSchema>){
 return db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`time-billing:${userId}`}))`;
  const prior=await tx.invoice.findFirst({where:{userId,metadata:{path:['timeBillingKey'],equals:data.idempotencyKey}}});
  if(prior){const meta=prior.metadata as any;if(meta.projectId!==data.projectId||JSON.stringify([...meta.timeEntryIds].sort())!==JSON.stringify([...data.entryIds].sort()))throw new Error('IDEMPOTENCY_CONFLICT');return prior;}
  const project=await tx.project.findFirst({where:{id:data.projectId,userId},include:{client:true}});
  if(!project||!project.client||project.client.userId!==userId)throw new Error('CLIENT_REQUIRED');
  const entries=await tx.timeEntry.findMany({where:{id:{in:data.entryIds},userId,projectId:project.id,stoppedAt:{not:null},billable:true,invoiced:false}});
  if(entries.length!==data.entryIds.length||entries.some(e=>e.durationSeconds<=0))throw new Error('ENTRIES_UNAVAILABLE');
  const now=new Date(),{shippingAmount,withholdingRate,withholdingAmount,...computed}=invoiceTotals({clientCurrency:project.currency||'USD',items:entries.map(e=>({id:e.id,description:e.description||project.name,quantity:e.durationSeconds/3600,rate:Number(e.hourlyRate||0)}))});
  const created=await tx.invoice.create({data:{userId,clientId:project.client.id,clientName:project.client.name,clientEmail:project.client.email,clientAddress:project.client.address,clientCurrency:project.currency||'USD',invoiceNumber:await assignDocumentNumber(tx,userId,'timesheet'),...computed,invoiceType:'timesheet',status:'draft',date:now.toISOString().slice(0,10),dueDate:new Date(now.getTime()+30*86400000).toISOString().slice(0,10),publicToken:randomBytes(24).toString('hex'),publicEnabled:true,metadata:{shippingAmount,withholdingRate,withholdingAmount,projectId:project.id,timeEntryIds:data.entryIds,timeBillingKey:data.idempotencyKey},createdAt:now.toISOString(),updatedAt:now.toISOString()}});
  await tx.timeEntry.updateMany({where:{id:{in:data.entryIds},userId,invoiced:false},data:{invoiced:true}});
  return created;
 },{timeout:15000});
}
