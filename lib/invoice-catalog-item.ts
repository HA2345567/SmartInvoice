import { invoiceItems } from './invoice-validation';

export function invoiceCatalogItem(product: { name: string; details?: string; quantity: number; price: number }, id: string) {
  const [item] = invoiceItems.parse([{
    id, description: [product.name, product.details].filter(Boolean).join('\n').slice(0, 1000),
    quantity: product.quantity, rate: product.price,
  }]);
  if (item.quantity <= 0) throw new RangeError('Product quantity must be greater than zero.');
  return { ...item, id, amount: item.quantity * item.rate };
}
