import {expect,it} from 'bun:test';
import {NextRequest} from 'next/server';
import {GET} from '../../app/api/cron/reminders/route';
import {prisma} from '../../lib/prisma';
import {EmailService} from '../../lib/email-service';

it('reports SMTP rejection and exceptions as retryable cron failures without marking delivery sent',async()=>{
 const env={CRON_SECRET:process.env.CRON_SECRET,EMAIL_USER:process.env.EMAIL_USER,EMAIL_PASS:process.env.EMAIL_PASS};
 const originalFind=prisma.invoice.findMany,originalTransaction=prisma.$transaction,originalSend=EmailService.prototype.sendEmail;
 process.env.CRON_SECRET='reminder-unit-test';process.env.EMAIL_USER='sender@example.invalid';process.env.EMAIL_PASS='test-only';
 const invoice:any={id:'reminder-test',status:'sent',dueDate:'2020-01-01',remindersSent:0,clientName:'Customer',clientEmail:'recipient@example.invalid',invoiceNumber:'INV-TEST',amount:100,user:{reminderEmails:true}};
 const tx:any={$executeRaw:async()=>{},invoice:{findUnique:async()=>invoice,update:async({data}:any)=>{Object.assign(invoice,data);return invoice;}}};
 (prisma.invoice as any).findMany=async()=>[{id:invoice.id}];
 (prisma as any).$transaction=async(fn:any)=>fn(tx);
 try{
  for(const throws of [false,true]){
   EmailService.prototype.sendEmail=async()=>{if(throws)throw new Error('SMTP unavailable');return false;};
   const response=await GET(new NextRequest('http://localhost/api/cron/reminders',{headers:{Authorization:'Bearer reminder-unit-test'}}));
   expect(response.status).toBe(503);
   const body=await response.json();expect(body.success).toBe(false);expect(body.errors).toHaveLength(1);expect(body.remindersSent).toBe(0);expect(body.skipped).toBe(0);
   expect(invoice.status).toBe('overdue');expect(invoice.remindersSent).toBe(0);expect(invoice.lastReminderSent).toBeUndefined();
  }
 }finally{
  prisma.invoice.findMany=originalFind;prisma.$transaction=originalTransaction;EmailService.prototype.sendEmail=originalSend;
  for(const [key,value] of Object.entries(env)){if(value===undefined)delete process.env[key];else process.env[key]=value;}
 }
});
