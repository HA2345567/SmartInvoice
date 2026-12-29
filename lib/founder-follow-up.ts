import {renderEmailTemplate} from './email-templates';

export const FOUNDER_FOLLOW_UP_KIND='founder-follow-up';
export const FOUNDER_FOLLOW_UP_ID='signup-feedback-v1';
const delay=24*60*60*1000;

/** Nested user creation makes account creation and the queued email atomic. */
export function founderFollowUpRecord(signupAt:string){
 return {id:FOUNDER_FOLLOW_UP_ID,kind:FOUNDER_FOLLOW_UP_KIND,createdAt:new Date(signupAt),data:{state:'pending',dueAt:new Date(Date.parse(signupAt)+delay).toISOString()}};
}

export async function processFounderFollowUps(db:any,send:(message:{to:string;subject:string;text:string;replyTo:string})=>Promise<boolean>,now=new Date()){
 const rows=await db.workspaceRecord.findMany({where:{kind:FOUNDER_FOLLOW_UP_KIND,id:FOUNDER_FOLLOW_UP_ID,createdAt:{lte:new Date(now.getTime()-delay)},data:{path:['state'],equals:'pending'}},include:{user:{select:{email:true,name:true,emailNotifications:true}}},orderBy:{createdAt:'asc'},take:25});
 const result={sent:0,skipped:0,unconfirmed:0};
 for(const row of rows){
  // Compare-and-set claim prevents concurrent cron invocations from sending twice.
  const claim=await db.workspaceRecord.updateMany({where:{userId:row.userId,kind:row.kind,id:row.id,version:row.version,data:{path:['state'],equals:'pending'}},data:{data:{...row.data,state:'sending',claimedAt:now.toISOString()},version:{increment:1}}});
  if(claim.count!==1)continue;
  const key={userId_kind_id:{userId:row.userId,kind:row.kind,id:row.id}};
  if(!row.user||row.user.emailNotifications===false){
   await db.workspaceRecord.update({where:key,data:{data:{...row.data,state:'skipped',reason:'Notifications disabled',finishedAt:now.toISOString()}}});result.skipped++;continue;
  }
  let accepted=false;
  try{accepted=await send({to:row.user.email,...renderEmailTemplate('founder_feedback',{name:row.user.name||'there'}),replyTo:process.env.FOUNDER_REPLY_TO?.trim()||'curiousharsh03@gmail.com'});}catch{/* An ambiguous delivery must not be automatically retried. */}
  await db.workspaceRecord.update({where:key,data:{data:{...row.data,state:accepted?'sent':'unconfirmed',finishedAt:now.toISOString()}}});
  if(accepted)result.sent++;else result.unconfirmed++;
 }
 return result;
}
