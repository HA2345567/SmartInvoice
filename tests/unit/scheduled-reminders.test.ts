import {it,expect} from 'bun:test';
import {processScheduledReminder} from '../../lib/scheduled-reminders';

const today=new Date('2026-12-13T12:00:00Z');
function fixture(overrides:Record<string,unknown>={}){
 const invoice:any={id:'invoice',status:'sent',dueDate:'2026-12-01',remindersSent:0,user:{reminderEmails:true},clientEmail:'test@example.invalid',...overrides};
 let locks=0,reads=0,sends=0;
 const tx:any={$executeRaw:async()=>{locks++;},invoice:{findUnique:async()=>{expect(locks).toBeGreaterThan(reads++);return invoice;},update:async({data}:any)=>{Object.assign(invoice,{...data,...(data.remindersSent?{remindersSent:invoice.remindersSent+data.remindersSent.increment}:{})});return invoice;}}};
 const db:any={$transaction:async(fn:any)=>fn(tx)};
 return {invoice,run:(delivered=true)=>processScheduledReminder(db,invoice.id,today,async()=>{sends++;return delivered;}),sends:()=>sends};
}
it('rechecks a settled invoice after acquiring the row lock',async()=>{for(const status of ['paid','void','draft']){const f=fixture({status});expect(await f.run()).toEqual({markedOverdue:0,remindersSent:0,skipped:1});expect(f.invoice.status).toBe(status);expect(f.sends()).toBe(0);}});
it('does not mark an invoice due today overdue, and respects opt-out and cooldown',async()=>{for(const overrides of [{dueDate:'2026-12-13'},{user:{reminderEmails:false}},{lastReminderSent:'2026-12-12'},{remindersSent:5}]){const f=fixture(overrides);await f.run();expect(f.sends()).toBe(0);}});
it('records a successful reminder once and skips a repeat scheduler attempt',async()=>{const f=fixture();expect(await f.run()).toEqual({markedOverdue:1,remindersSent:1,skipped:0});expect(await f.run()).toEqual({markedOverdue:0,remindersSent:0,skipped:1});expect(f.sends()).toBe(1);expect(f.invoice.remindersSent).toBe(1);});
it('reports failed delivery and leaves the invoice eligible for retry',async()=>{const f=fixture();expect(await f.run(false)).toEqual({markedOverdue:1,remindersSent:0,skipped:0,deliveryFailed:true});expect(f.invoice.status).toBe('overdue');expect(f.invoice.remindersSent).toBe(0);expect(f.invoice.lastReminderSent).toBeUndefined();expect(await f.run()).toEqual({markedOverdue:0,remindersSent:1,skipped:0});expect(f.sends()).toBe(2);});
