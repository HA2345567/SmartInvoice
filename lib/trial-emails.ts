import {renderEmailTemplate} from './email-templates';
export const TRIAL_EMAIL_KIND='trial-email';
export const TRIAL_MS=7*86400000;
export const TRIAL_STAGES=[{id:'day-1',after:0,template:'trial_started'},{id:'day-3',after:2*86400000,template:'trial_day_three'},{id:'day-6',after:5*86400000,template:'trial_ending'},{id:'day-7',after:6*86400000,template:'trial_final_day'}] as const;
export function signupTrialRecords(now:string){
 return [{id:'plan-trial',kind:'preferences',createdAt:new Date(now),data:{values:{},templates:[]}},...TRIAL_STAGES.map(stage=>({id:stage.id,kind:TRIAL_EMAIL_KIND,createdAt:new Date(Date.parse(now)+stage.after),data:{state:'pending',trialStartedAt:now,trialEndsAt:new Date(Date.parse(now)+TRIAL_MS).toISOString()}}))];
}
export async function processTrialEmails(db:any,send:(message:{to:string;subject:string;text:string})=>Promise<boolean>,appUrl:string,now=new Date()){
 const jobs=await db.workspaceRecord.findMany({where:{kind:TRIAL_EMAIL_KIND,createdAt:{lte:now},data:{path:['state'],equals:'pending'}},include:{user:{select:{email:true,name:true,emailNotifications:true}}},orderBy:{createdAt:'desc'},take:100});
 const result={sent:0,skipped:0,unconfirmed:0};
 for(const job of jobs){
  const stage=TRIAL_STAGES.find(item=>item.id===job.id);if(!stage)continue;
  const claim=await db.workspaceRecord.updateMany({where:{userId:job.userId,kind:job.kind,id:job.id,version:job.version,data:{path:['state'],equals:'pending'}},data:{data:{...job.data,state:'sending'},version:{increment:1}}});if(claim.count!==1)continue;
  const finish=async(state:string,reason?:string)=>db.workspaceRecord.update({where:{userId_kind_id:{userId:job.userId,kind:job.kind,id:job.id}},data:{data:{...job.data,state,reason:reason||'',finishedAt:now.toISOString()}}});
  const ends=Date.parse(job.data.trialEndsAt),start=Date.parse(job.data.trialStartedAt);
  const next=TRIAL_STAGES.find(item=>item.after>stage.after);
  const expiredMessage=next?now.getTime()>=start+next.after:now.getTime()>=ends;
  const subscription=await db.workspaceRecord.findUnique({where:{userId_kind_id:{userId:job.userId,kind:'billing',id:'current'}}});
  const paid=subscription?.data?.status==='active'&&subscription?.data?.planVerified===true&&Number(subscription?.data?.currentEnd)*1000>now.getTime();
  if(!Number.isFinite(ends)||!job.user||job.user.emailNotifications===false||expiredMessage||paid){await finish('skipped',paid?'Paid account':expiredMessage?'Message no longer current':'Notifications disabled or invalid job');result.skipped++;continue;}
  const values={name:job.user.name||'there',trial_end_date:new Intl.DateTimeFormat('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(ends))+' UTC',workspace_url:appUrl+'/dashboard',billing_url:appUrl+'/dashboard/upgrade'};
  let accepted=false;try{accepted=await send({to:job.user.email,...renderEmailTemplate(stage.template,values)});}catch{}
  await finish(accepted?'sent':'unconfirmed');if(accepted)result.sent++;else result.unconfirmed++;
 }
 return result;
}
