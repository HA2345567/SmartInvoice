import {subscriptionEntitled} from './subscription-billing';
export const WORKSPACE_TRIAL_MS=7*86400000;
/** Billing and trial dates are read on the server; browser clocks cannot extend access. */
export async function readWorkspaceEntitlement(userId:string,db:any,now=Date.now()){
 const [billing,trial,user]=await Promise.all([
  db.workspaceRecord.findUnique({where:{userId_kind_id:{userId,kind:'billing',id:'current'}}}),
  db.workspaceRecord.findUnique({where:{userId_kind_id:{userId,kind:'preferences',id:'plan-trial'}}}),
  db.user.findUnique({where:{id:userId},select:{createdAt:true}}),
 ]);
 const starts=[trial?.createdAt,user?.createdAt].map(value=>value instanceof Date?value.getTime():Date.parse(String(value||''))).filter(Number.isFinite);
 const endsAt=starts.length?Math.min(...starts)+WORKSPACE_TRIAL_MS:null;
 const paid=subscriptionEntitled(billing?.data,now),activeTrial=Boolean(endsAt&&endsAt>now);
 const planId=paid?(billing?.data?.planId||'team'):null;
 return {status:paid?'paid' as const:activeTrial?'trial' as const:'expired' as const,entitled:paid||activeTrial,endsAt,daysRemaining:endsAt?Math.max(0,Math.ceil((endsAt-now)/86400000)):0,planId,seatLimit:paid?(planId==='team'?3:1):activeTrial?3:0};
}
