import {describe,it,expect} from 'bun:test';
import {createHmac} from 'crypto';
import {NextRequest} from 'next/server';
import {validateWorkspaceRecord} from '../../lib/workspace-schemas';
import {workspaceHandlers} from '../../lib/workspace-api';
import {invoiceTotals,sanitizeInvoiceInput} from '../../lib/invoice-validation';
import {PaymentService,PaymentConfigurationError,verifyPaymentSignature} from '../../lib/payment-service';

const req=(method='GET',data?:unknown)=>new NextRequest('http://localhost/api/products',{method,...(data===undefined?{}:{body:JSON.stringify(data),headers:{'Content-Type':'application/json'}})});
function memoryDb(){
 const rows:any[]=[];const matches=(r:any,w:any)=>Object.entries(w).every(([k,v])=>r[k]===v);
 const workspaceRecord={
  findMany:async({where}:any)=>rows.filter(r=>matches(r,where)),
  findUnique:async({where}:any)=>rows.find(r=>matches(r,where.userId_kind_id))||null,
  count:async({where}:any)=>rows.filter(r=>matches(r,where)).length,
  create:async({data}:any)=>{if(rows.some(r=>r.userId===data.userId&&r.kind===data.kind&&r.id===data.id))throw {code:'P2002'};const r={...data,version:1,createdAt:new Date(),updatedAt:new Date()};rows.push(r);return r;},
  updateMany:async({where,data}:any)=>{const r=rows.find(r=>matches(r,where));if(!r)return {count:0};r.data=data.data;r.version++;return {count:1};},
  deleteMany:async({where}:any)=>{const index=rows.findIndex(r=>matches(r,where));if(index<0)return {count:0};rows.splice(index,1);return {count:1};},
 };
 const db:any={workspaceRecord,project:{findFirst:async()=>null},$transaction:async(fn:any)=>fn(db)};return db;
}
describe('Workspace ownership and concurrency contracts',()=>{
 it('does not expose or accept writes to internal document counters',async()=>{
  const h=workspaceHandlers('preferences',{db:memoryDb(),authenticate:async()=>({id:'a'} as any)});
  for(const id of ['_internal_document_number_sales','_internal_proposal_financials_p1']) {
  expect((await h.create(req('POST',{id,values:{},templates:[]}))).status).toBe(400);
  expect((await h.get(req(),{params:{id}})).status).toBe(404);
  expect((await h.update(req('PUT',{values:{},templates:[],_version:1}),{params:{id}})).status).toBe(404);
  expect((await h.remove(new NextRequest('http://localhost',{method:'DELETE',headers:{'If-Match':'1'}}),{params:{id}})).status).toBe(404);
  }
 });
 it('denies all anonymous operations',async()=>{const h=workspaceHandlers('products',{db:memoryDb(),authenticate:async()=>null});expect((await h.list(req())).status).toBe(401);expect((await h.create(req('POST',{}))).status).toBe(401);expect((await h.get(req(),{params:{id:'p'}})).status).toBe(401);expect((await h.update(req('PUT',{}),{params:{id:'p'}})).status).toBe(401);expect((await h.remove(req('DELETE'),{params:{id:'p'}})).status).toBe(401);});
 it('isolates identical document IDs and rejects cross-user edits and stale writes',async()=>{
  const db=memoryDb(),a=workspaceHandlers('products',{db,authenticate:async()=>({id:'a'} as any)}),b=workspaceHandlers('products',{db,authenticate:async()=>({id:'b'} as any)});
  const body={id:'p',name:'Design',price:125,quantity:2,userId:'b'};
  expect((await a.create(req('POST',body))).status).toBe(201);
  expect(await (await b.list(req())).json()).toEqual([]);
  expect((await b.get(req(),{params:{id:'p'}})).status).toBe(404);
  expect((await b.update(req('PUT',{...body,_version:1}),{params:{id:'p'}})).status).toBe(404);
  expect((await a.update(req('PUT',{...body,price:200,_version:1}),{params:{id:'p'}})).status).toBe(200);
  expect((await a.update(req('PUT',{...body,price:300,_version:1}),{params:{id:'p'}})).status).toBe(409);
  expect((await a.create(req('POST',body))).status).toBe(409);
  expect((await b.create(req('POST',{...body,name:'Private B'}))).status).toBe(201);
  const result=await (await a.get(req(),{params:{id:'p'}})).json();expect(result.price).toBe(200);expect(result.userId).toBeUndefined();
 });
 it('rejects invalid JSON and foreign project association',async()=>{
  const h=workspaceHandlers('pages',{db:memoryDb(),authenticate:async()=>({id:'a'} as any)});
  expect((await h.create(new NextRequest('http://localhost',{method:'POST',body:'{'}))).status).toBe(400);
  expect((await h.create(req('POST',{id:'page',title:'Brief',blocks:[],projectId:'foreign'}))).status).toBe(404);
 });
});
describe('Authoritative financial inputs',()=>{
 it('rejects invalid product numbers and impossible quote dates',()=>{
  for(const price of [-1,Infinity,NaN])expect(()=>validateWorkspaceRecord('products',{name:'A',price})).toThrow();
  expect(()=>validateWorkspaceRecord('quotes',{number:'Q',client:'A',date:'2026-02-30',validUntil:'2026-03-10',currency:'USD',items:[{id:'a',description:'A',quantity:1,rate:1}]})).toThrow();
 });
 it('recalculates supplied quote totals and clamps excessive fixed discount',()=>{
  const q=validateWorkspaceRecord('quotes',{number:'Q',client:'A',date:'2026-01-01',validUntil:'2026-02-01',currency:'USD',discount:500,tax:15,total:999,items:[{id:'a',description:'A',quantity:2,rate:100}]});expect(q.subtotal).toBe(200);expect(q.discount).toBe(200);expect(q.total).toBe(0);
 });
 it('retains fractional quantities and four-decimal rates, supports zero-decimal currency',()=>{
  const data={clientCurrency:'USD',items:[{description:'A',quantity:100,rate:.0125}],taxRate:0,discountRate:0};expect(invoiceTotals(data).amount).toBe(1.25);
  expect(invoiceTotals({...data,clientCurrency:'JPY',items:[{description:'A',quantity:1,rate:100.5}]}).amount).toBe(100);
  expect(()=>invoiceTotals({...data,items:[{description:'A',quantity:Infinity,rate:1}]})).toThrow();
 });
 it('removes delivery and provider fields while retaining invoice design metadata',()=>{
  const clean=sanitizeInvoiceInput({userId:'other',paymentLink:'https://bad',emailSent:true,metadata:{providerPaymentLinkId:'fake',lastGeneratedAt:'fake',coverImage:'/cover.png'}});expect(clean.userId).toBeUndefined();expect(clean.paymentLink).toBeUndefined();expect(clean.metadata).toEqual({coverImage:'/cover.png'});
 });
});
describe('Payment provider contracts',()=>{
 it('verifies raw-body signatures and rejects tampering/malformed signatures',()=>{const raw='{"event":"payment_link.paid"}',signature=createHmac('sha256','test-secret').update(raw).digest('hex');expect(verifyPaymentSignature(raw,signature,'test-secret')).toBe(true);expect(verifyPaymentSignature(raw+' ',signature,'test-secret')).toBe(false);expect(verifyPaymentSignature(raw,'xyz','test-secret')).toBe(false);expect(verifyPaymentSignature(raw,signature,'')).toBe(false);});
 it('keeps actual currency, stable invoice reference and disables automatic notifications',()=>{const data=PaymentService.generatePaymentLink({id:'invoice',invoiceNumber:'INV1',amount:12.34,clientCurrency:'USD',clientName:'A',clientEmail:'a@example.test'});expect(data.amount).toBe(1234);expect(data.currency).toBe('USD');expect(data.reference_id).toBe('invoice');expect(data.notify).toEqual({sms:false,email:false});});
 it('fails closed without provider credentials',async()=>{await expect(new PaymentService('','').createPaymentLinkForInvoice({id:'invoice',amount:1,clientCurrency:'USD'})).rejects.toBeInstanceOf(PaymentConfigurationError);});
});
