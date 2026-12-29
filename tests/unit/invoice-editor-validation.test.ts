import { describe, expect, test } from 'bun:test';
import { invoiceEditorCalculation, invoiceEditorError } from '../../lib/invoice-editor-validation';
import { invoiceTotals } from '../../lib/invoice-validation';

const draft = () => ({ clientName: 'QA Customer', clientEmail: 'qa@example.invalid', invoiceNumber: 'QA-1', date: '2026-12-18', dueDate: '2027-01-17', items: [{ description: 'Design', quantity: 1, rate: 100 }], clientCurrency: 'INR' });

describe('invoice editor save and PDF validation', () => {
  test('accepts complete invoices and same-day payment terms', () => {
    expect(invoiceEditorError(draft())).toBeNull();
    expect(invoiceEditorError({ ...draft(), dueDate: '2026-12-18' })).toBeNull();
  });
  test('rejects missing, impossible and reversed dates before PDF export', () => {
    for (const date of ['', '2026-02-30', '2026-13-01']) expect(invoiceEditorError({ ...draft(), date })).toBe('Enter a valid issue date.');
    expect(invoiceEditorError({ ...draft(), dueDate: '' })).toBe('Enter a valid due date.');
    expect(invoiceEditorError({ ...draft(), dueDate: '2026-12-17' })).toBe('Due date cannot precede issue date.');
  });
  test('rejects invalid contacts and incomplete items', () => {
    expect(invoiceEditorError({ ...draft(), clientEmail: 'broken@' })).toContain('valid email');
    expect(invoiceEditorError({ ...draft(), items: [] })).not.toBeNull();
    expect(invoiceEditorError({ ...draft(), items: [{ description: ' ', quantity: 1, rate: 1 }] })).toContain('Item 1');
  });
  test('rejects non-finite, negative and excessive amounts', () => {
    for (const quantity of [0, -1, Infinity, 1_000_001]) expect(invoiceEditorError({ ...draft(), items: [{ description: 'Design', quantity, rate: 1 }] })).not.toBeNull();
    for (const rate of [-1, NaN, Infinity, 1_000_000_001]) expect(invoiceEditorError({ ...draft(), items: [{ description: 'Design', quantity: 1, rate }] })).not.toBeNull();
    expect(invoiceEditorError({ ...draft(), taxRate: 101 })).not.toBeNull();
    expect(invoiceEditorError({ ...draft(), discountRate: -1 })).not.toBeNull();
    expect(invoiceEditorError({ ...draft(), shippingAmount: -1 })).not.toBeNull();
    expect(invoiceEditorError({ ...draft(), withholdingRate: 101 })).not.toBeNull();
  });
  test('matches saved totals for fractional lines, adjustments and currency precision', () => {
    for (const clientCurrency of ['USD', 'INR', 'JPY', 'KWD']) {
      const input = { ...draft(), clientCurrency, items: [{ description: 'A', quantity: 1, rate: 0.005 }, { description: 'B', quantity: 3.3, rate: 19.9555 }], discountRate: 12.5, taxRate: 18, shippingAmount: 2.55, withholdingRate: 5 };
      const displayed = invoiceEditorCalculation(input);
      const saved = invoiceTotals(input);
      expect({ ...displayed, items: displayed?.items.map(item => item.amount) }).toEqual({ ...saved, items: saved.items.map(item => item.amount) });
    }
    const result = invoiceEditorCalculation({ ...draft(), items: [{ description: '', quantity: 1, rate: 0.005 }, { description: '', quantity: 1, rate: 0.005 }] });
    expect(result?.subtotal).toBe(0);
    expect(result?.items.map(item => item.amount)).toEqual([0, 0]);
  });
  test('allows incomplete descriptions while editing and reports uncomputable amounts', () => {
    expect(invoiceEditorCalculation({ ...draft(), items: [] })?.amount).toBe(0);
    expect(invoiceEditorCalculation({ ...draft(), taxRate: Infinity })).toBeNull();
    const overflow = { ...draft(), items: [{ description: 'Large', quantity: 1_000_000, rate: 1_000_000_000 }] };
    expect(invoiceEditorCalculation(overflow)).toBeNull();
    expect(invoiceEditorError(overflow)).toContain('supported range');
  });
});
