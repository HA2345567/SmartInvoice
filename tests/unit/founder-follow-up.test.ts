import {expect,it} from 'bun:test';
import {founderFollowUpRecord,processFounderFollowUps} from '../../lib/founder-follow-up';
function fixture(signupAt:string,notifications=true){
 const row:any={...founderFollowUpRecord(signupAt),userId:'owner',version:1,user:{email:'test@example.invalid',name:'Harsh',emailNotifications:notifications}};
 const db={workspaceRecord:{
  findMany:async({where}:any)=>row.data.state==='pending'&&row.createdAt<=where.createdAt.lte?[structuredClone(row)]:[],
  updateMany:async({where,data}:any)=>{if(row.data.state!=='pending'||where.version!==row.version)return {count:0};row.data=data.data;row.version++;return {count:1};},
  update:async({data}:any)=>{row.data=data.data;return row;},
 }};return {row,db};
}
it('sends only after 24 hours and never repeats the signup message',async()=>{
 const f=fixture('2026-12-26T10:00:00Z');const messages:any[]=[];const send=async(message:any)=>{messages.push(message);return true;};
 expect((await processFounderFollowUps(f.db,send,new Date('2026-12-27T09:59:59Z'))).sent).toBe(0);
 expect((await processFounderFollowUps(f.db,send,new Date('2026-12-27T10:00:00Z'))).sent).toBe(1);
 await processFounderFollowUps(f.db,send,new Date('2026-12-28T10:00:00Z'));
 expect(messages.length).toBe(1);expect(messages[0].text).toContain('Harsh Bhardwaj');expect(messages[0].replyTo).toContain('@');expect(messages[0].html).toBeUndefined();
});
it('claims once across concurrent workers and respects disabled notifications',async()=>{
 const f=fixture('2026-12-26T10:00:00Z');let calls=0;const send=async()=>{calls++;return true;};
 await Promise.all([processFounderFollowUps(f.db,send,new Date('2026-12-28')),processFounderFollowUps(f.db,send,new Date('2026-12-28'))]);expect(calls).toBe(1);
 const optedOut=fixture('2026-12-26T10:00:00Z',false);expect((await processFounderFollowUps(optedOut.db,send,new Date('2026-12-28'))).skipped).toBe(1);expect(calls).toBe(1);
});
it('retains an unconfirmed outcome without automatically duplicating delivery',async()=>{
 const f=fixture('2026-12-26T10:00:00Z');let calls=0;const send=async()=>{calls++;throw Error('Connection lost');};
 expect((await processFounderFollowUps(f.db,send,new Date('2026-12-28'))).unconfirmed).toBe(1);
 await processFounderFollowUps(f.db,send,new Date('2026-12-28'));expect(calls).toBe(1);expect(f.row.data.state).toBe('unconfirmed');
});
