import {withWorkspaceAccess} from '@/lib/workspace-access';
import {getWorkspaceUser} from '@/lib/workspace-access';
import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {AuthService} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {ReminderService} from '@/lib/reminder-service';
import {EmailService} from '@/lib/email-service';
import {reminderEmailText} from '@/lib/email-copy';
import {processScheduledReminder} from '@/lib/scheduled-reminders';
import {checkRateLimit} from '@/lib/rate-limit';
const schema=z.object({invoiceIds:z.array(z.string().min(1).max(80)).min(1).max(100),sendEmail:z.boolean().default(true)});
async function POSTHandler(request:NextRequest){
 const user=await getWorkspaceUser(request);
 if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:'Provide between 1 and 100 invoice IDs and a boolean sendEmail flag.'},{status:400});
 const {invoiceIds,sendEmail}=parsed.data;
 const rate=checkRateLimit('reminder:send:'+user.id,20,60000);
 if(!rate.allowed)return NextResponse.json({error:'Please wait before sending more reminders.'},{status:429,headers:{'Retry-After':String(rate.retryAfterSec)}});
 if(sendEmail&&!EmailService.isConfigured())return NextResponse.json({error:'Email delivery is not configured.'},{status:503});
 const email=sendEmail?new EmailService():null,today=new Date(),results=[];
 for(const invoiceId of Array.from(new Set(invoiceIds))){
  try{
   const invoice=await prisma.invoice.findFirst({where:{id:invoiceId,userId:user.id}});
   if(!invoice){results.push({invoiceId,success:false,error:'Invoice not found'});continue;}
   if(!['sent','overdue'].includes(invoice.status||'')){results.push({invoiceId,success:false,error:'Only outstanding invoices can receive reminders'});continue;}
   if(!sendEmail){
    const daysOverdue=Math.max(0,Math.floor((today.getTime()-Date.parse(invoice.dueDate||''))/86400000)||0);
    const preview=ReminderService.generateReminderMessage({id:invoice.id,invoiceNumber:invoice.invoiceNumber,clientName:invoice.clientName,clientEmail:invoice.clientEmail,amount:Number(invoice.amount||0),dueDate:invoice.dueDate||'',daysOverdue,remindersSent:invoice.remindersSent||0});
    results.push({invoiceId,success:true,emailSent:false,preview:true,subject:preview.subject,tone:preview.tone,urgency:preview.urgency});continue;
   }
   const result=await processScheduledReminder(prisma,invoiceId,today,async current=>email!.sendEmail({to:current.clientEmail,subject:'Payment reminder: Invoice '+current.invoiceNumber,text:reminderEmailText(current.clientName,current.invoiceNumber,current.clientCurrency||'USD',Number(current.amount||0),current.dueDate!,current.paymentLink||'',Math.max(0,Math.floor((today.getTime()-Date.parse(current.dueDate||''))/86400000)))}),user.id);
   results.push({invoiceId,success:result.remindersSent===1,emailSent:result.remindersSent===1,...(result.deliveryFailed?{error:'Reminder delivery was not confirmed. Please retry or check email delivery settings.'}:result.skipped?{error:'Reminder not delivered or invoice is not eligible. Check status, due date, preferences and cooldown.'}:{})});
  }catch{results.push({invoiceId,success:false,error:'Unable to complete reminder. Check delivery logs before retrying.'});}
 }
 const successful=results.filter(r=>r.success).length;
 return NextResponse.json({success:successful===results.length,results,summary:{total:results.length,successful,emailsSent:results.filter(r=>r.emailSent).length,failed:results.length-successful}});
}

export const POST=withWorkspaceAccess(POSTHandler);
