import {describe,it,expect} from 'bun:test';
import {NextRequest} from 'next/server';
import {billingOwner,billingFailure} from '../../lib/billing-http';
import {BillingError} from '../../lib/subscription-billing';
import {PaymentConfigurationError} from '../../lib/payment-service';
describe('billing HTTP boundary',()=>{
 it('rejects anonymous, editor and viewer billing management',async()=>{
  const req=new NextRequest('https://example.test/api/billing/checkout',{method:'POST',body:JSON.stringify({price:1,ownerId:'foreign'})});
  for(const role of [null,'editor','viewer']){
   try{await billingOwner(req,(async()=>role?{id:'owner',actorId:'member',workspaceRole:role}:null) as any);throw new Error('Expected access denial');}catch(e){const response=billingFailure(e);expect(response.status).toBe(role?403:401);expect(response.headers.get('cache-control')).toBe('private, no-store');}
  }
 });
 it('uses resolved owner identity, never body owner or price',async()=>{const req=new NextRequest('https://example.test/api/billing/checkout',{method:'POST',body:'{"ownerId":"foreign","price":1}'});const owner=await billingOwner(req,(async()=>({id:'authenticated-owner',actorId:'authenticated-owner',workspaceRole:'owner'})) as any);expect(owner.id).toBe('authenticated-owner');});
 it('returns actionable configuration and conflict responses without provider secrets',async()=>{expect(billingFailure(new PaymentConfigurationError('secret-value')).status).toBe(503);expect(await billingFailure(new PaymentConfigurationError('secret-value')).text()).not.toContain('secret-value');expect(billingFailure(new BillingError('Checkout requires reconciliation')).status).toBe(409);expect(billingFailure(new Error('provider-key-secret')).status).toBe(502);expect(await billingFailure(new Error('provider-key-secret')).text()).not.toContain('provider-key-secret');});
});
