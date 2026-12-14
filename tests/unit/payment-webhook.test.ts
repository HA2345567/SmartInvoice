import {it,expect} from 'bun:test';
import {createHmac} from 'crypto';
import {NextRequest} from 'next/server';
import {prisma} from '../../lib/prisma';
import {POST} from '../../app/api/payments/webhook/route';

it('reconciles a signed full payment once and rejects mismatches without touching other invoices',async()=>{
 const originalSecret=process.env.RAZORPAY_WEBHOOK_SECRET;process.env.RAZORPAY_WEBHOOK_SECRET='unit-test-secret';
 const originalFind=prisma.invoice.findUnique,originalUpdate=prisma.invoice.updateMany;
 const invoice:any={id:'invoice-a',amount:100,clientCurrency:'USD',status:'sent',paymentLink:'https://rzp.io/l/test',metadata:{providerPaymentLinkId:'plink_test'}};let changes=0;
 (prisma.invoice as any).findUnique=async({where}:any)=>where.id===invoice.id?{...invoice}:null;
 (prisma.invoice as any).updateMany=async({where,data}:any)=>{if(where.id!==invoice.id||!where.status.in.includes(invoice.status)||where.amount!==invoice.amount||where.updatedAt!==invoice.updatedAt||where.paymentLink!==invoice.paymentLink)return {count:0};Object.assign(invoice,data);changes++;return {count:1};};
 const event={event:'payment_link.paid',payload:{payment_link:{entity:{id:'plink_test',reference_id:'invoice-a',status:'paid',short_url:invoice.paymentLink,currency:'USD',amount:10000,amount_paid:10000}}}};
 const send=(body:unknown,valid=true)=>{const raw=JSON.stringify(body),signature=createHmac('sha256','unit-test-secret').update(raw).digest('hex');return POST(new NextRequest('http://localhost/api/payments/webhook',{method:'POST',body:raw,headers:{'x-razorpay-signature':valid?signature:'bad'}}));};
 try{
  expect((await send(event,false)).status).toBe(401);expect(changes).toBe(0);
  expect((await send({...event,payload:{payment_link:{entity:{...event.payload.payment_link.entity,amount_paid:9999}}}})).status).toBe(409);expect(changes).toBe(0);
  // An edit committed after the webhook read must prevent settlement.
  const originalRead=(prisma.invoice as any).findUnique;
  let raced=false;
  (prisma.invoice as any).findUnique=async(args:any)=>{const snapshot=await originalRead(args);if(!raced){raced=true;invoice.amount=200;invoice.updatedAt='changed';}return snapshot;};
  expect((await send(event)).status).toBe(409);expect(changes).toBe(0);
  invoice.amount=100;invoice.updatedAt=undefined;(prisma.invoice as any).findUnique=originalRead;
  expect((await send(event)).status).toBe(200);expect(invoice.status).toBe('paid');expect(changes).toBe(1);
  expect((await send(event)).status).toBe(200);expect(changes).toBe(1);
  expect((await send({...event,payload:{payment_link:{entity:{...event.payload.payment_link.entity,reference_id:'another-invoice'}}}})).status).toBe(404);expect(changes).toBe(1);
 }finally{prisma.invoice.findUnique=originalFind;prisma.invoice.updateMany=originalUpdate;if(originalSecret===undefined)delete process.env.RAZORPAY_WEBHOOK_SECRET;else process.env.RAZORPAY_WEBHOOK_SECRET=originalSecret;}
});
