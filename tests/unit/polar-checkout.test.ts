import {describe,it,expect} from 'bun:test';
import {createPolarCheckout,getPolarPlans} from '../../lib/polar';
function fixture(){
 const records=new Map<string,any>();let calls=0,mode='ok';
 const id=(where:any)=>where.userId_kind_id.id;
 const db:any={records,workspaceMember:{count:async()=>0},$executeRaw:async()=>{},$transaction:async(fn:any)=>fn(db),workspaceRecord:{
  findUnique:async({where}:any)=>records.get(id(where)),
  create:async({data}:any)=>{records.set(data.id,{...data});return data;},
  upsert:async({where,create,update}:any)=>{const row=records.has(id(where))?{...records.get(id(where)),...update}:create;records.set(id(where),row);return row;},
  update:async({where,data}:any)=>{const row={...records.get(id(where)),...data};records.set(id(where),row);return row;},
 }};
 const client={customers:{getStateExternal:async()=>({id:'customer',external_id:'owner',active_subscriptions:[]})},products:{get:async(productId:string)=>{const plan=Object.values(getPolarPlans()).find(plan=>plan.productId===productId)!;return {id:productId,recurring_interval:'month',recurring_interval_count:1,prices:[{amount_type:'fixed',price_amount:mode==='wrong-price'?1:plan.amount,price_currency:'usd'}]};}},checkouts:{create:async(body:any)=>{calls++;if(mode==='timeout')throw new Error('Ambiguous timeout');if(mode==='rejected')throw Object.assign(new Error('Rejected'),{statusCode:422});expect(body.external_customer_id).toBe('owner');expect(body.allow_trial).toBe(false);return {id:'checkout',url:'https://polar.sh/checkout/test',expires_at:new Date(Date.now()+600000).toISOString()};}}};
 return {db,client,calls:()=>calls,mode:(value:string)=>{mode=value;}};
}
describe('Polar checkout ownership, pricing and retries',()=>{
 const owner={id:'owner',email:'owner@smartinvoice.dev',name:'Owner'};
 it('reuses an unexpired checkout and never creates two subscriptions from repeated clicks',async()=>{const f=fixture();const first=await createPolarCheckout(f.db,owner,'solo','https://smartinvoice.dev',f.client);expect((await createPolarCheckout(f.db,owner,'solo','https://smartinvoice.dev',f.client)).checkoutId).toBe(first.checkoutId);expect(f.calls()).toBe(1);await expect(createPolarCheckout(f.db,owner,'team','https://smartinvoice.dev',f.client)).rejects.toThrow('Another plan checkout');});
 it('rejects a changed catalog price before any checkout is created',async()=>{const f=fixture();f.mode('wrong-price');await expect(createPolarCheckout(f.db,owner,'solo','https://smartinvoice.dev',f.client)).rejects.toThrow('advertised');expect(f.calls()).toBe(0);});
 it('does not retry ambiguous provider creation but allows retry after a definite rejection',async()=>{const f=fixture();f.mode('timeout');await expect(createPolarCheckout(f.db,owner,'solo','https://smartinvoice.dev',f.client)).rejects.toThrow();f.mode('ok');await expect(createPolarCheckout(f.db,owner,'solo','https://smartinvoice.dev',f.client)).rejects.toThrow('reconciliation');expect(f.calls()).toBe(1);const g=fixture();g.mode('rejected');await expect(createPolarCheckout(g.db,owner,'solo','https://smartinvoice.dev',g.client)).rejects.toThrow();g.mode('ok');expect((await createPolarCheckout(g.db,owner,'solo','https://smartinvoice.dev',g.client)).checkoutId).toBe('checkout');});
 it('prevents duplicate paid subscriptions and enforces Solo membership capacity',async()=>{const f=fixture();f.db.records.set('current',{data:{status:'active',planVerified:true,currentEnd:Math.floor(Date.now()/1000)+3600}});await expect(createPolarCheckout(f.db,owner,'team','https://smartinvoice.dev',f.client)).rejects.toThrow('already active');f.db.records.delete('current');f.db.workspaceMember.count=async()=>1;await expect(createPolarCheckout(f.db,owner,'solo','https://smartinvoice.dev',f.client)).rejects.toThrow('workspace members');expect(f.calls()).toBe(0);});
});
