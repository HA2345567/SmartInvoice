import {describe,it,expect} from 'bun:test';
const {planInvoiceNumberRepairs}=require('../../scripts/invoice-number-repair.cjs');

describe('legacy invoice number repair planning',()=>{
 it('keeps the oldest invoice unchanged and creates stable unique numbers for later copies',()=>{
  const result=planInvoiceNumberRepairs([
   {id:'later',userId:'owner',invoiceNumber:'INV-1',createdAt:'2026-02-01'},
   {id:'first',userId:'owner',invoiceNumber:'INV-1',createdAt:'2026-01-01'},
   {id:'same-number-other-owner',userId:'other',invoiceNumber:'INV-1',createdAt:'2026-01-01'},
  ]);
  expect(result.duplicateGroups).toBe(1);
  expect(result.repairs).toEqual([{id:'later',userId:'owner',from:'INV-1',to:'INV-1-2'}]);
 });
 it('skips already assigned suffixes and keeps every planned number unique per owner',()=>{
  const result=planInvoiceNumberRepairs([
   {id:'a',userId:'owner',invoiceNumber:'INV-7',createdAt:'2026-01-01'},
   {id:'b',userId:'owner',invoiceNumber:'INV-7',createdAt:'2026-02-01'},
   {id:'c',userId:'owner',invoiceNumber:'INV-7',createdAt:'2026-03-01'},
   {id:'existing',userId:'owner',invoiceNumber:'INV-7-2',createdAt:'2025-01-01'},
  ]);
  expect(result.repairs.map((repair:any)=>repair.to)).toEqual(['INV-7-3','INV-7-4']);
 });
 it('caps repaired values at 64 characters and handles malformed rows explicitly',()=>{
  const long='A'.repeat(64),result=planInvoiceNumberRepairs([
   {id:'a',userId:'owner',invoiceNumber:long,createdAt:'2026-01-01'},
   {id:'b',userId:'owner',invoiceNumber:long,createdAt:'2026-02-01'},
  ]);
  expect(result.repairs[0].to.length).toBe(64);
  expect(()=>planInvoiceNumberRepairs([{id:'x',userId:'owner'}])).toThrow();
 });
});
