import {describe,it,expect} from 'bun:test';
import {invoiceTotals,validateInvoiceDates} from '../../lib/invoice-validation';
import {extractInvoiceMetadata,mapInvoiceToPdfData} from '../../lib/invoice-pdf-mapper';

const input={clientCurrency:'USD',items:[{description:'Design',quantity:1,rate:100}],discountRate:10,taxRate:10,shippingAmount:5,withholdingRate:5};
describe('Invoice adjustments and signature persistence',()=>{
 it('rejects impossible dates and reversed invoice periods',()=>{
  expect(()=>validateInvoiceDates({date:'2026-02-31'})).toThrow();
  expect(()=>validateInvoiceDates({date:'2026-12-13',dueDate:'2026-12-01'})).toThrow();
  expect(()=>validateInvoiceDates({date:'2028-02-29',dueDate:'2028-03-01'})).not.toThrow();
 });
 it('calculates the amount due from authoritative rates and line items',()=>{
  const result=invoiceTotals({...input,amount:99999,withholdingAmount:999});
  expect(result.subtotal).toBe(100);expect(result.discountAmount).toBe(10);expect(result.taxAmount).toBe(9);
  expect(result.withholdingAmount).toBe(4.5);expect(result.amount).toBe(99.5);
 });
 it('removes adjustments and supports currency symbols without changing currency precision',()=>{
  expect(invoiceTotals({...input,shippingAmount:0,withholdingRate:0}).amount).toBe(99);
  expect(invoiceTotals({...input,clientCurrency:'C$'}).amount).toBe(99.5);
  expect(()=>invoiceTotals({...input,shippingAmount:-1})).toThrow();
  expect(()=>invoiceTotals({...input,withholdingRate:101})).toThrow();
 });
 it('preserves zeroed adjustments and removed signatures across metadata merges',()=>{
  const metadata=extractInvoiceMetadata({metadata:{shippingAmount:20,withholdingRate:5,signatureName:'Old name',showSignature:true},shippingAmount:0,withholdingRate:0,signatureName:'',showSignature:false});
  expect(metadata.shippingAmount).toBe(0);expect(metadata.withholdingRate).toBe(0);expect(metadata.signatureName).toBe('');expect(metadata.showSignature).toBe(false);
 });
 it('includes adjustments and a typed signature in the saved-invoice PDF mapping',()=>{
  const result=mapInvoiceToPdfData({...input,...invoiceTotals(input),metadata:{signatureName:'Avery Stone',showSignature:true,shippingAmount:5,withholdingRate:5,withholdingAmount:4.5}});
  expect(result.amount).toBe(99.5);expect(result.signatureName).toBe('Avery Stone');expect(result.withholdingAmount).toBe(4.5);
 });
});
