import {describe,test,expect} from 'bun:test';
import {expenseInput,validExpenseReceipt} from '../../lib/expense-input';
describe('expense input',()=>{
 test('validates calendar dates and project IDs',()=>{
  expect(expenseInput.safeParse({description:'Hosting',amount:10,date:'2026-02-30'}).success).toBe(false);
  expect(expenseInput.safeParse({description:'Hosting',amount:10,projectId:'other-project'}).success).toBe(false);
  expect(expenseInput.safeParse({description:'Hosting',amount:10,date:'2026-12-17',projectId:'',vendorDomain:'example.com',currency:'INR'}).success).toBe(true);
 });
 test('accepts bounded image receipts and rejects spoofed content',()=>{
  const png=Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0,0,0,0,0]).toString('base64');
  expect(validExpenseReceipt('data:image/png;base64,'+png)).toBe(true);
  expect(validExpenseReceipt('data:image/png;base64,'+Buffer.from('<script>alert(1)</script>').toString('base64'))).toBe(false);
  expect(validExpenseReceipt('javascript:alert(1)')).toBe(false);
  expect(validExpenseReceipt('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  expect(validExpenseReceipt('data:image/png;base64,'+Buffer.alloc(1024*1024+1).toString('base64'))).toBe(false);
 });
});
