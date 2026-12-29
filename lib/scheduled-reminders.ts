import type {PrismaClient} from '@prisma/client';

type DeliveryInvoice = Awaited<ReturnType<PrismaClient['invoice']['findFirstOrThrow']>>;
export type ReminderDelivery = (invoice: DeliveryInvoice, daysOverdue: number) => Promise<boolean>;

/** Serialize scheduler attempts with ordinary invoice writes, then recheck eligibility. */
export async function processScheduledReminder(db: Pick<PrismaClient, '$transaction'>,id:string,today:Date,deliver:ReminderDelivery|null,userId?:string){
 return db.$transaction(async tx=>{
  await tx.$executeRaw`SELECT id FROM invoices WHERE id = ${id} FOR UPDATE`;
  const invoice=await tx.invoice.findUnique({where:{id},include:{user:true}});
  if(!invoice||(userId&&invoice.userId!==userId)||!['sent','overdue'].includes(invoice.status||'')||!invoice.dueDate)return {markedOverdue:0,remindersSent:0,skipped:1};
  const todayStr=today.toISOString().slice(0,10),due=new Date(invoice.dueDate);
  if(!Number.isFinite(due.getTime())||due.toISOString().slice(0,10)>=todayStr)return {markedOverdue:0,remindersSent:0,skipped:1};
  const markedOverdue=invoice.status==='sent'?1:0;
  if(markedOverdue)await tx.invoice.update({where:{id},data:{status:'overdue',updatedAt:today.toISOString()}});
  const last=invoice.lastReminderSent?new Date(invoice.lastReminderSent).getTime():NaN;
  if(!deliver||!invoice.clientEmail||invoice.user.reminderEmails===false||(invoice.remindersSent||0)>=5||(Number.isFinite(last)&&today.getTime()-last<3*86400000))return {markedOverdue,remindersSent:0,skipped:1};
  const days=Math.max(1,Math.floor((Date.parse(todayStr)-Date.parse(due.toISOString().slice(0,10)))/86400000));
  let delivered=false;
  try{delivered=await deliver(invoice,days);}catch{}
  if(!delivered)return {markedOverdue,remindersSent:0,skipped:0,deliveryFailed:true};
  await tx.invoice.update({where:{id},data:{remindersSent:{increment:1},lastReminderSent:todayStr,updatedAt:today.toISOString()}});
  return {markedOverdue,remindersSent:1,skipped:0};
 },{maxWait:5000,timeout:60000});
}
