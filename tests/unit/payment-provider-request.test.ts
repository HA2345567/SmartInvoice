import {expect,it} from 'bun:test';
import {PaymentService} from '../../lib/payment-service';

it('bounds payment provider requests and rejects redirects without automatic POST retries',async()=>{
 const originalFetch=globalThis.fetch;
 let calls=0;
 globalThis.fetch=(async(url:any,options:any)=>{
  calls++;
  expect(url).toBe('https://api.razorpay.com/v1/payment_links');
  expect(options.redirect).toBe('error');expect(options.signal).toBeInstanceOf(AbortSignal);
  throw new TypeError('Redirect rejected');
 }) as typeof fetch;
 try{
  await expect(new PaymentService('rzp_test_key','test-only').createPaymentLinkForInvoice({id:'invoice',amount:100,clientCurrency:'USD',invoiceNumber:'INV',clientName:'Customer',clientEmail:'recipient@example.invalid'})).rejects.toThrow('Redirect rejected');
  expect(calls).toBe(1);
 }finally{globalThis.fetch=originalFetch;}
});
