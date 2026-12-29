import {NextRequest,NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {verifyCronRequest} from '@/lib/cron-auth';
import {ReminderService} from '@/lib/reminder-service';
import {EmailService} from '@/lib/email-service';
import {reminderEmailText} from '@/lib/email-copy';
import {processScheduledReminder,type ReminderDelivery} from '@/lib/scheduled-reminders';

export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(!verifyCronRequest(request))return NextResponse.json({error:'Unauthorized'},{status:401});
 const today=new Date();
 const email=EmailService.isConfigured()?new EmailService():null;
 const deliver:ReminderDelivery|null=email?async(invoice,daysOverdue)=>{
  const reminder=ReminderService.generateReminderMessage({id:invoice.id,invoiceNumber:invoice.invoiceNumber,clientName:invoice.clientName,clientEmail:invoice.clientEmail,amount:Number(invoice.amount||0),dueDate:invoice.dueDate!,daysOverdue,remindersSent:invoice.remindersSent||0});
  return email.sendEmail({to:invoice.clientEmail,subject:reminder.subject,text:reminderEmailText(invoice.clientName,invoice.invoiceNumber,invoice.clientCurrency||'USD',Number(invoice.amount||0),invoice.dueDate!,invoice.paymentLink||'')});
 }:null;
 try{
  const candidates=await prisma.invoice.findMany({where:{status:{in:['sent','overdue']}},select:{id:true}});
  const counts={markedOverdue:0,remindersSent:0,skipped:0};
  const errors:Array<{invoiceId:string;error:string}>=[];
  for(const {id} of candidates){
   try{const result=await processScheduledReminder(prisma,id,today,deliver);counts.markedOverdue+=result.markedOverdue;counts.remindersSent+=result.remindersSent;counts.skipped+=result.skipped;if(result.deliveryFailed)errors.push({invoiceId:id,error:'Reminder delivery was not confirmed. The invoice remains eligible for retry.'});}
   catch{errors.push({invoiceId:id,error:'Reminder could not be completed; check delivery logs before retrying.'});}
  }
  return NextResponse.json({success:errors.length===0,processed:candidates.length,...counts,errors},{status:errors.length?503:200});
 }catch{console.error('Scheduled reminder query failed');return NextResponse.json({error:'Failed to process reminder cron'},{status:500});}
}
