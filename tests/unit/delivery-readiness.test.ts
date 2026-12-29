import {describe,it,expect,afterEach} from 'bun:test';
import {EmailService} from '../../lib/email-service';
import {PaymentService} from '../../lib/payment-service';
const originalFetch=globalThis.fetch;
afterEach(()=>{globalThis.fetch=originalFetch;});
describe('delivery acceptance',()=>{
 it('requires affirmative SMTP acceptance and no rejected/deferred recipients',async()=>{
  for(const [receipt,expected] of [[{accepted:[],rejected:['a@example.test']},false],[{accepted:['a@example.test'],rejected:[]},true],[{accepted:['a@example.test'],pending:['b@example.test']},false],[{},false]] as const){
   const service=new EmailService({host:'smtp.example.test',port:587,secure:false,auth:{user:'test',pass:'test'}});(service as any).transporter={sendMail:async()=>receipt};
   expect(await service.sendEmail({to:'a@example.test',subject:'test',html:'test'})).toBe(expected);
  }
 });
 it('rejects mismatched financial/reference responses without persisting a payment link',async()=>{
  const data=PaymentService.generatePaymentLink({id:'invoice',invoiceNumber:'INV1',amount:12.34,clientCurrency:'USD',clientName:'A',clientEmail:'a@example.test'});
  const good={id:'plink_test',status:'created',amount:1234,amount_paid:0,currency:'USD',reference_id:'invoice',short_url:'https://rzp.io/i/test'};
  for(const changed of [{amount:1},{currency:'INR'},{reference_id:'other'},{amount_paid:1},{status:'paid'},{short_url:'http://rzp.io/test'},{id:'bad'}]){
   globalThis.fetch=(async()=>Response.json({...good,...changed})) as typeof fetch;
   await expect(new PaymentService('test','test').createPaymentLink(data)).rejects.toThrow();
  }
  globalThis.fetch=(async()=>Response.json(good)) as typeof fetch;
  expect((await new PaymentService('test','test').createPaymentLink(data)).id).toBe('plink_test');
 });
});
