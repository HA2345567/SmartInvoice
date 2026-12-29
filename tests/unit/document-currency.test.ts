import {describe,expect,test} from 'bun:test';
import {documentCurrency,documentMoney} from '../../lib/document-currency';

describe('document currency display',()=>{
 test('normalizes existing symbol-based and ISO currencies',()=>{
  expect(documentCurrency('₹')).toBe('INR');
  expect(documentCurrency('eur')).toBe('EUR');
  expect(documentCurrency('$')).toBe('USD');
  expect(documentCurrency('INR (₹)')).toBe('INR');
 });
 test('uses the invoice currency and retains fractional amounts',()=>{
  expect(documentMoney('2500','INR')).toBe('₹2,500.00');
  expect(documentMoney(12.34,'EUR')).toBe('€12.34');
  expect(documentMoney(Number.NaN,'USD')).toBe('$0.00');
 });
});
