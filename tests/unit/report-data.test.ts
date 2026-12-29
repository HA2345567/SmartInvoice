import { test, expect } from 'bun:test';
import { reportRows, reportAmount, reportCurrencies, reportCurrency } from '../../lib/report-data';

test('reports read both invoice lists and the expenses API envelope', () => {
  const expense = { amount: 125, currency: 'INR' };
  expect(reportRows([expense], 'expenses')).toEqual([expense]);
  expect(reportRows({ expenses: [expense], total: 125 }, 'expenses')).toEqual([expense]);
  expect(reportRows({ error: 'Unavailable' }, 'expenses')).toEqual([]);
});

test('reports use quote totals and separate currencies instead of adding unlike amounts', () => {
  const rows = [{ amount: 100, clientCurrency: '$' }, { total: 250, currency: 'INR' }, { amount: '50.25', currency: 'INR' }];
  expect(reportCurrencies(rows)).toEqual(['INR', 'USD']);
  expect(rows.filter(row => reportCurrency(row) === 'INR').reduce((sum, row) => sum + reportAmount(row), 0)).toBe(300.25);
  expect(reportAmount({ amount: 0, total: 999 })).toBe(0);
  expect(reportAmount({ amount: 'invalid' })).toBe(0);
});
