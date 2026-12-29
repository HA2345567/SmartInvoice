import { describe, expect, test } from 'bun:test';
import { invoiceCatalogItem } from '../../lib/invoice-catalog-item';
import { invoiceEditorCalculation } from '../../lib/invoice-editor-validation';

describe('adding catalog products to an invoice', () => {
  test('keeps the product description and price in a valid independent line item', () => {
    const item = invoiceCatalogItem({ name: 'Consulting', details: 'Discovery workshop', quantity: 2, price: 125 }, 'new-line');
    expect(item).toEqual({ id: 'new-line', description: 'Consulting\nDiscovery workshop', quantity: 2, rate: 125, amount: 250 });
    expect(invoiceEditorCalculation({ items: [item], clientCurrency: 'INR' })?.amount).toBe(250);
  });
  test('rejects unusable catalog prices and quantities before changing the invoice', () => {
    for (const price of [-1, Infinity, NaN]) expect(() => invoiceCatalogItem({ name: 'Work', quantity: 1, price }, 'new-line')).toThrow();
    for (const quantity of [0, -1, Infinity]) expect(() => invoiceCatalogItem({ name: 'Work', quantity, price: 1 }, 'new-line')).toThrow();
  });
});
