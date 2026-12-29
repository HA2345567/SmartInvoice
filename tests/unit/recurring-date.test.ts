import {test,expect} from 'bun:test';
import {advanceBillingDate} from '../../lib/recurring-date';
test('recurring dates advance deterministically across month and leap boundaries',()=>{
 expect(advanceBillingDate('2026-01-31','monthly')).toBe('2026-02-28');
 expect(advanceBillingDate('2024-02-29','yearly')).toBe('2025-02-28');
 expect(advanceBillingDate('2026-12-28','weekly')).toBe('2027-01-04');
 expect(advanceBillingDate('2026-11-30','quarterly')).toBe('2027-02-28');
});
test('recurring dates reject invalid dates and unsupported cycles',()=>{
 for(const [date,cycle] of [['2026-02-30','monthly'],['not-a-date','yearly'],['2026-12-18','daily']]){
  let rejected=false;try{advanceBillingDate(date,cycle);}catch{rejected=true;}expect(rejected).toBe(true);
 }
});

import {sanitizeInvoiceInput} from '../../lib/invoice-validation';
test('renewal activation requires a usable date and cycle',()=>{
 for(const input of [{autoRenewal:true},{autoRenewal:true,billingCycle:'monthly',nextBillingDate:'2026-02-30'},{autoRenewal:'true'},{billingCycle:'daily'}]){
  let rejected=false;try{sanitizeInvoiceInput(input);}catch{rejected=true;}expect(rejected).toBe(true);
 }
 expect(sanitizeInvoiceInput({autoRenewal:true,billingCycle:'annually',nextBillingDate:'2026-12-18'}).autoRenewal).toBe(true);
 expect(advanceBillingDate('2026-12-18','annually')).toBe('2027-12-18');
});

