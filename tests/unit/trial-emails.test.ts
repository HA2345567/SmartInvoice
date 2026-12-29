import {expect,it} from 'bun:test';
import {signupTrialRecords,processTrialEmails,TRIAL_EMAIL_KIND} from '../../lib/trial-emails';
function fixture(paid=false,notifications=true){
 const jobs:any[]=signupTrialRecords('2026-12-01T00:00:00Z').filter(row=>row.kind===TRIAL_EMAIL_KIND).map(row=>({...row,userId:'owner',version:1,user:{email:'test@example.invalid',name:'Test User',emailNotifications:notifications}}));
 const db={workspaceRecord:{findMany:async({where}:any)=>structuredClone(jobs.filter(row=>row.data.state==='pending'&&row.createdAt<=where.createdAt.lte)).reverse(),findUnique:async()=>paid?{data:{status:'active',planVerified:true,currentEnd:9999999999}}:null,updateMany:async({where,data}:any)=>{const row=jobs.find(row=>row.id===where.id);if(!row||row.version!==where.version||row.data.state!=='pending')return{count:0};row.data=data.data;row.version++;return{count:1};},update:async({where,data}:any)=>{const row=jobs.find(row=>row.id===where.userId_kind_id.id);row.data=data.data;return row;}}};return {jobs,db};
}
it('queues exactly four emails on signup and sends at day 1, 3, 6, and 7',async()=>{
 const f=fixture();let sent=0;const send=async()=>{sent++;return true;};
 expect(f.jobs.length).toBe(4);
 for(const [at,total] of [['2026-12-01T00:00:00Z',1],['2026-12-02T23:59:59Z',1],['2026-12-03T00:00:00Z',2],['2026-12-06T00:00:00Z',3],['2026-12-07T00:00:00Z',4]] as const){await processTrialEmails(f.db,send,'https://example.com',new Date(at));expect(sent).toBe(total);}
 await processTrialEmails(f.db,send,'https://example.com',new Date('2026-12-07T01:00:00Z'));expect(sent).toBe(4);
});
it('does not send a backlog of stale messages or messages to paid and opted-out users',async()=>{
 let sent=0;const send=async()=>{sent++;return true;};const f=fixture();
 const result=await processTrialEmails(f.db,send,'https://example.com',new Date('2026-12-06T01:00:00Z'));expect(result.sent).toBe(1);expect(result.skipped).toBe(2);
 for(const db of [fixture(true).db,fixture(false,false).db]){expect((await processTrialEmails(db,send,'https://example.com',new Date('2026-12-07'))).sent).toBe(0);}
 expect(sent).toBe(1);
});
it('prevents concurrent duplicate sends and does not automatically repeat ambiguous delivery',async()=>{
 const f=fixture();let calls=0;const send=async()=>{calls++;throw Error('Provider unavailable');};
 await Promise.all([processTrialEmails(f.db,send,'https://example.com',new Date('2026-12-01')),processTrialEmails(f.db,send,'https://example.com',new Date('2026-12-01'))]);expect(calls).toBe(1);expect(f.jobs[0].data.state).toBe('unconfirmed');
});
