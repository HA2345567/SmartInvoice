import {describe,it,expect} from 'bun:test';
import {midnightInvoiceHtml} from '../../lib/midnight-invoice-html';
import {generateInvoiceDocumentPdf} from '../../lib/invoice-document-pdf';

const base:any={documentTemplate:'midnight',invoiceNumber:'REAL-INPUT',date:'2026-12-21',dueDate:'2027-01-20',clientCurrency:'USD',companyName:'User business',clientName:'User customer',items:[{description:'User service',quantity:2.5,rate:120},{description:'Research',quantity:1,rate:85},{description:'Review',quantity:1.25,rate:64}]};
describe('Midnight document contracts',()=>{
 it('uses authoritative fractional and adjustment totals instead of supplied amount fields',()=>{
  const html=midnightInvoiceHtml({...base,amount:999999,subtotal:999999,discountRate:7.5,taxRate:10.25,shippingAmount:18.5,withholdingRate:2});
  expect(html).toContain('$465.00');expect(html).toContain('$484.11');expect(html).toContain('-$34.88');expect(html).toContain('-$8.60');expect(html.includes('999999')).toBe(false);
 });
 it('escapes user content, preserves multiline and extra fields, and omits disabled sections',()=>{
  const html=midnightInvoiceHtml({...base,companyName:'<script>alert(1)</script>',clientName:'A & B',companyExtraFields:[{id:'x',label:'Registration',value:'<record>'}],notes:'Line one\nLine two',showPaymentDetails:false,paymentNotes:'hidden-bank',showSignature:false,signatureName:'hidden-signature'});
  expect(html).toContain('&lt;script&gt;');expect(html.includes('<script>')).toBe(false);expect(html).toContain('A &amp; B');expect(html).toContain('Registration: &lt;record&gt;');expect(html).toContain('Line one\nLine two');expect(html.includes('hidden-bank')).toBe(false);expect(html.includes('hidden-signature')).toBe(false);
 });
 it('retains currency precision, user colors, optional supply date and signature',()=>{
  const html=midnightInvoiceHtml({...base,clientCurrency:'KWD',paperColor:'#123456',inkColor:'#abcdef',supplyDate:'2026-12-22',showSignature:true,signatureName:'Zoë & Alex',items:[{description:'Precision',quantity:1,rate:1.234}]});
  expect(html).toContain('1.234');expect(html).toContain('#123456');expect(html).toContain('#abcdef');expect(html).toContain('Dec 22, 2026');expect(html).toContain('Zoë &amp; Alex');
 });
 it('rejects network images and local path traversal before opening a renderer',async()=>{
  for(const image of ['https://example.invalid/logo.png','/brand/../../private.svg']){
   let rejected=false;try{await generateInvoiceDocumentPdf({...base,headerCover:'custom',headerCoverImage:image});}catch{rejected=true;}expect(rejected).toBe(true);
  }
 });
 it('preserves specialized invoice details and safe payment links',()=>{
  for(const [invoiceType,field,value,label] of [
   ['proforma','validityPeriod','Thirty days','PROFORMA INVOICE'],['interim','milestoneDescription','Research completed','INTERIM INVOICE'],
   ['final','projectName','Final delivery','FINAL INVOICE'],['recurring','billingCycle','monthly','RECURRING INVOICE'],
   ['credit-note','creditReason','Returned goods','CREDIT NOTE'],['past-due','originalDueDate','2026-12-01','PAST DUE NOTICE'],
   ['commercial','hsCode','123456','COMMERCIAL INVOICE'],['tax','sellerTaxId','TAX-123','TAX INVOICE'],
   ['timesheet','consultantName','Consultant name','TIMESHEET INVOICE'],['retainer','retainerTerms','Monthly scope','RETAINER INVOICE'],
   ['expense','employeeName','Employee name','EXPENSE REPORT'],
  ]){
   const html=midnightInvoiceHtml({...base,invoiceType,[field]:value});expect(html).toContain(value);expect(html).toContain(`<h1>${label}</h1>`);
  }
  expect(midnightInvoiceHtml({...base,paymentLink:'https://payments.example/review'})).toContain('href="https://payments.example/review"');
  expect(midnightInvoiceHtml({...base,paymentLink:'javascript:alert(1)'}).includes('javascript:')).toBe(false);
 });
});
