import dotenv from 'dotenv';dotenv.config({path:'.env.local'});dotenv.config();
import {PrismaClient} from '@prisma/client';
import {randomUUID} from 'crypto';
import assert from 'node:assert/strict';
import {importWorkspaceCsv} from '../lib/csv-import';
const db=new PrismaClient({log:[]}),ids=[randomUUID(),randomUUID()];let checks=0;
const check=(a:unknown,b:unknown)=>{assert.deepEqual(a,b);checks++;};
async function reject(fn:()=>Promise<unknown>){let failed=false;try{await fn();}catch{failed=true;}check(failed,true);}
async function main(){
 try{
  for(const id of ids)await db.user.create({data:{id,email:`csv-${id}@example.invalid`,name:'Disposable CSV verification',password:'unused-not-a-hash'}});
  const csv='name,email,company\n"Customer, One",one@example.invalid,Example\nCustomer Two,two@example.invalid,Other\n';
  check((await importWorkspaceCsv(db,ids[0],'Customers',csv)).imported,2);
  check((await importWorkspaceCsv(db,ids[0],'Customers',csv)).imported,0);
  check(await db.client.count({where:{userId:ids[1]}}),0);
  await reject(()=>importWorkspaceCsv(db,ids[0],'Customers','name,email\nNew customer,new@example.invalid\nExisting,one@example.invalid\n'));
  check(await db.client.count({where:{userId:ids[0]}}),2);
  const foreign=await db.client.create({data:{userId:ids[1],name:'Foreign',email:'foreign@example.invalid'}});
  await reject(()=>importWorkspaceCsv(db,ids[0],'Projects',`name,clientId\nFirst,\nSecond,${foreign.id}\n`));
  check(await db.project.count({where:{userId:ids[0]}}),0);
  check((await importWorkspaceCsv(db,ids[0],'Projects','name,clientEmail\nDesign,one@example.invalid\n')).imported,1);
  const project=await db.project.findFirstOrThrow({where:{userId:ids[0]}});
  check(project.clientId,(await db.client.findFirstOrThrow({where:{userId:ids[0],email:'one@example.invalid'}})).id);
  await reject(()=>importWorkspaceCsv(db,ids[1],'Tasks',`title,projectId\nForeign access,${project.id}\n`));
  check((await importWorkspaceCsv(db,ids[0],'Tasks',`title,projectId\nReview,${project.id}\n`)).imported,1);
  check((await importWorkspaceCsv(db,ids[0],'Expenses','description,amount,date,currency\nSupplies,25.50,2026-12-01,USD\n')).imported,1);
  const invoiceCsv='invoiceNumber,clientName,clientEmail,description,quantity,rate,date,dueDate,currency\nCSV-001,Customer,one@example.invalid,Precision,100,0.0125,2026-12-01,2026-12-31,USD\n';
  check((await importWorkspaceCsv(db,ids[0],'Invoices',invoiceCsv)).imported,1);
  check((await importWorkspaceCsv(db,ids[0],'Invoices',invoiceCsv)).imported,0);
  const invoice=await db.invoice.findFirstOrThrow({where:{userId:ids[0]}});check(Number(invoice.amount),1.25);check(invoice.status,'draft');check(invoice.emailSent,false);
  await reject(()=>importWorkspaceCsv(db,ids[0],'Invoices',invoiceCsv.replace('0.0125','25')));
  check(Number((await db.invoice.findUniqueOrThrow({where:{id:invoice.id}})).amount),1.25);
  await reject(()=>importWorkspaceCsv(db,ids[0],'Customers','name,email,userId\nOther,a@example.invalid,foreign\n'));
  console.log(JSON.stringify({passed:true,checks,resources:['Customers','Projects','Tasks','Expenses','Invoices'],verified:['retry idempotency','atomic rollback','foreign relationship denial','authoritative totals'],outbound:'No messages or payments sent'}));
 }finally{await db.user.deleteMany({where:{id:{in:ids}}});await db.$disconnect();}
}
main().catch(e=>{console.error({passed:false,error:e instanceof Error?e.message:'CSV integration failed'});process.exitCode=1;});
