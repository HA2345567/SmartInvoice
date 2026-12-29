import {describe,test,expect} from 'bun:test';
import {calculateProposalFinancials,storedProposalFinancials,withProposalFinancials} from '../../lib/proposal-financials';

describe('proposal financial consistency',()=>{
 const items=[{description:'Consulting',quantity:1,rate:100}];
 test('tax follows discount and the authoritative total is 88',()=>{
  const {financials}=calculateProposalFinancials(items,{taxRate:10,discountRate:20});
  expect(financials).toEqual({currency:'USD',subtotal:100,taxRate:10,discountRate:20,taxAmount:8,discountAmount:20,amount:88});
 });
 test('partial edits retain untouched rates and explicit zero clears a rate',()=>{
  const previous=calculateProposalFinancials(items,{taxRate:10,discountRate:20}).financials;
  expect(calculateProposalFinancials(items,{taxRate:0},previous).financials.amount).toBe(80);
  expect(calculateProposalFinancials(items,{},previous).financials.amount).toBe(88);
 });
 test('fractional item rates use invoice rounding and reject invalid adjustments',()=>{
  expect(calculateProposalFinancials([{description:'Usage',quantity:100,rate:.0125}],{taxRate:12.5}).financials.amount).toBe(1.41);
  for(const value of [-1,101,Infinity,'not-a-number'])expect(()=>calculateProposalFinancials(items,{taxRate:value})).toThrow();
 });
 test('legacy proposals keep their original amount and no new snapshot fields',()=>{
  const proposal={amount:123,items};expect(withProposalFinancials(proposal,null)).toBe(proposal);
  expect(storedProposalFinancials({taxRate:10})).toBeNull();
 });
});
