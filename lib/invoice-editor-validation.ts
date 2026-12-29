import { createInvoiceSchema, invoiceDateSchema, invoiceTotals } from './invoice-validation';

/** Incomplete descriptions remain editable; money uses the same rounding as persistence. */
export function invoiceEditorCalculation(data: Record<string, any>) {
  try {
    return invoiceTotals({
      ...data,
      items: (Array.isArray(data.items) && data.items.length ? data.items : [{ quantity: 0, rate: 0 }])
        .map((item: Record<string, any>) => ({ description: 'Line item', quantity: item.quantity, rate: item.rate })),
    });
  } catch {
    return null;
  }
}

/** Keep save and PDF export validation identical, including native-input bypasses. */
export function invoiceEditorError(data: Record<string, any>): string | null {
  if (!String(data.clientName || '').trim()) return 'Client name is required.';
  if (!invoiceDateSchema.safeParse(data.date).success) return 'Enter a valid issue date.';
  if (!invoiceDateSchema.safeParse(data.dueDate).success) return 'Enter a valid due date.';
  if (data.dueDate < data.date) return 'Due date cannot precede issue date.';
  if (!String(data.clientEmail || '').trim()) return 'Client email is required.';
  const result = createInvoiceSchema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    if (issue.path[0] === 'clientEmail') return 'Please enter a valid email address.';
    if (issue.path[0] === 'items' && typeof issue.path[1] === 'number') {
      return `Item ${issue.path[1] + 1} ${String(issue.path[2] || '')}: ${issue.message}`;
    }
    return `${String(issue.path[0] || 'Invoice')}: ${issue.message}`;
  }
  const emptyQuantity = result.data.items.findIndex(item => item.quantity <= 0);
  if (emptyQuantity !== -1) return `Item ${emptyQuantity + 1} quantity must be greater than 0.`;
  if (!invoiceEditorCalculation(data)) return 'Invoice amounts exceed the supported range. Reduce the quantity or price.';
  return null;
}
