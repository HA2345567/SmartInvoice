import {it,expect} from 'bun:test';
import {AIAgentService,type FollowUpAction} from '../../lib/ai-agent';
import {prisma} from '../../lib/prisma';
import {EmailService} from '../../lib/email-service';

it('AI follow-ups enforce the same locked outstanding-state and delivery accounting as scheduled reminders',async()=>{
 const originalTransaction=prisma.$transaction,originalSend=EmailService.prototype.sendEmail;
 const env={EMAIL_USER:process.env.EMAIL_USER,EMAIL_PASS:process.env.EMAIL_PASS,RESEND_API_KEY:process.env.RESEND_API_KEY};
 process.env.EMAIL_USER='fixture@example.invalid';process.env.EMAIL_PASS='not-a-real-secret';delete process.env.RESEND_API_KEY;
 let invoice:any,sends=0,updates=0;
 const tx:any={$executeRaw:async()=>{},invoice:{findUnique:async()=>invoice,update:async({data}:any)=>{updates++;Object.assign(invoice,{...data,...(data.remindersSent?{remindersSent:invoice.remindersSent+1}:{})});return invoice;}}};
 (prisma as any).$transaction=async(fn:any)=>fn(tx);
 EmailService.prototype.sendEmail=async()=>{sends++;return true;};
 const action:FollowUpAction={invoiceId:'invoice',invoiceNumber:'TEST',clientName:'Untrusted',clientEmail:'attacker@example.invalid',amount:1,daysOverdue:100,suggestedTone:'polite',subject:'Reminder',body:'Please review your invoice.'};
 const fixture=(overrides:Record<string,unknown>={})=>({id:'invoice',userId:'owner',status:'sent',dueDate:'2000-01-01',clientEmail:'actual@example.invalid',remindersSent:0,user:{reminderEmails:true},...overrides});
 async function denied(){let rejected=false;try{await AIAgentService.executeFollowUp('owner',action);}catch{rejected=true;}expect(rejected).toBe(true);}
 try{
  for(const overrides of [{status:'paid'},{status:'void'},{status:'draft'},{userId:'foreign'},{user:{reminderEmails:false}},{lastReminderSent:new Date().toISOString()},{remindersSent:5}]){invoice=fixture(overrides);const previous=invoice.remindersSent;await denied();expect(invoice.remindersSent).toBe(previous);if(['paid','void','draft'].includes(invoice.status))expect(invoice.status).toBe(overrides.status);}
  expect(sends).toBe(0);
  invoice=fixture();expect(await AIAgentService.executeFollowUp('owner',action)).toBe(true);expect(sends).toBe(1);expect(invoice.remindersSent).toBe(1);
  await denied();expect(sends).toBe(1);
 }finally{prisma.$transaction=originalTransaction;EmailService.prototype.sendEmail=originalSend;for(const [key,value] of Object.entries(env)){if(value===undefined)delete process.env[key];else process.env[key]=value;}}
});
