// lib/invoice-snapshot.ts
// Canonical, immutable invoice snapshot model.
// Every rendered PDF and public web invoice reads ONLY from a validated InvoiceSnapshot;
// templates never recompute totals or pull mutable user/client rows after send time.

import { z } from 'zod';
import { calculateInvoiceTotals, toMinorUnits } from './money';

export const IMMUTABLE_INVOICE_STATUSES = new Set(['sent', 'paid', 'overdue', 'void']);

export function isInvoiceImmutable(status?: string | null): boolean {
  return IMMUTABLE_INVOICE_STATUSES.has((status || '').toLowerCase());
}

export const SnapshotPartySchema = z.object({
  name: z.string().min(1),
  company: z.string().optional().default(''),
  email: z.string().optional().default(''),
  phone: z.string().optional().default(''),
  address: z.string().optional().default(''),
  taxId: z.string().optional().default(''),
  website: z.string().optional().default(''),
  logoDataUri: z.string().optional().default(''),
});

export const SnapshotLineItemSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  quantity: z.number().finite(),
  unitPriceMinor: z.number().int(),
  unitPriceScale: z.number().int().positive().default(1),
  lineAmountMinor: z.number().int(),
  note: z.string().optional(),
});

export const SnapshotTotalsSchema = z.object({
  subtotalMinor: z.number().int(),
  discountMinor: z.number().int(),
  taxMinor: z.number().int(),
  totalMinor: z.number().int(),
  taxBasisPoints: z.number().int().nonnegative().default(0),
  discountBasisPoints: z.number().int().nonnegative().default(0),
});

export const InvoiceSnapshotSchema = z.object({
  snapshotVersion: z.literal(1),
  frozenAt: z.string(),
  templateId: z.string().min(1),
  templateVersion: z.string().min(1),
  invoiceId: z.string().default('preview'),
  invoiceNumber: z.string().min(1),
  invoiceType: z.string().default('sales'),
  status: z.enum(['draft', 'sent', 'paid', 'overdue', 'void']).default('draft'),
  issuedAt: z.string().min(1),
  dueAt: z.string().min(1),
  locale: z.string().default('en-US'),
  timezone: z.string().default('UTC'),
  currency: z.string().length(3).default('USD'),
  seller: SnapshotPartySchema,
  buyer: SnapshotPartySchema,
  items: z.array(SnapshotLineItemSchema).min(1),
  totals: SnapshotTotalsSchema,
  payment: z.object({
    terms: z.string().optional().default(''),
    instructions: z.string().optional().default(''),
    link: z.string().optional().default(''),
  }).default({ terms: '', instructions: '', link: '' }),
  notes: z.string().optional().default(''),
});

export type InvoiceSnapshot = z.infer<typeof InvoiceSnapshotSchema>;

export interface BuildSnapshotInput {
  invoiceId?: string;
  invoiceNumber: string;
  invoiceType?: string;
  status?: 'draft' | 'sent' | 'paid' | 'overdue' | 'void';
  templateId: string;
  templateVersion: string;
  issuedAt: string;
  dueAt: string;
  locale?: string;
  timezone?: string;
  currency: string;
  seller: z.input<typeof SnapshotPartySchema>;
  buyer: z.input<typeof SnapshotPartySchema>;
  items: Array<{
    id?: string;
    description: string;
    quantity: number;
    unitPriceMajor?: number;
    unitPriceMinor?: number;
    unitPriceScale?: number;
    taxable?: boolean;
    note?: string;
  }>;
  taxRatePercent?: number;
  discountRatePercent?: number;
  discountMinor?: number;
  terms?: string;
  paymentInstructions?: string;
  paymentLink?: string;
  notes?: string;
}

export function buildInvoiceSnapshot(input: BuildSnapshotInput): InvoiceSnapshot {
  const currency = (input.currency || 'USD').toUpperCase().trim();
  const taxBasisPoints = Math.round((input.taxRatePercent ?? 0) * 100);
  const discountBasisPoints = Math.round((input.discountRatePercent ?? 0) * 100);

  const normalizedItems = input.items.map((item, idx) => {
    const scale = item.unitPriceScale ?? 1;
    const unitPriceMinor =
      typeof item.unitPriceMinor === 'number'
        ? Math.round(item.unitPriceMinor)
        : toMinorUnits(item.unitPriceMajor ?? 0, currency) * scale;
    return {
      id: item.id || `line-${idx + 1}`,
      description: item.description,
      quantity: item.quantity,
      unitPriceMinor,
      unitPriceScale: scale,
      taxable: item.taxable,
      note: item.note,
    };
  });

  const totals = calculateInvoiceTotals({
    currency,
    items: normalizedItems,
    taxBasisPoints,
    discountBasisPoints,
    discountMinor: input.discountMinor,
  });

  const snapshot: InvoiceSnapshot = {
    snapshotVersion: 1,
    frozenAt: new Date().toISOString(),
    templateId: input.templateId,
    templateVersion: input.templateVersion,
    invoiceId: input.invoiceId || 'preview',
    invoiceNumber: input.invoiceNumber,
    invoiceType: input.invoiceType || 'sales',
    status: input.status || 'draft',
    issuedAt: input.issuedAt,
    dueAt: input.dueAt,
    locale: input.locale || 'en-US',
    timezone: input.timezone || 'UTC',
    currency,
    seller: SnapshotPartySchema.parse(input.seller),
    buyer: SnapshotPartySchema.parse(input.buyer),
    items: normalizedItems.map((item, idx) => ({
      id: item.id,
      description: item.description,
      quantity: item.quantity,
      unitPriceMinor: item.unitPriceMinor,
      unitPriceScale: item.unitPriceScale,
      lineAmountMinor: totals.lineAmountsMinor[idx],
      note: item.note,
    })),
    totals: {
      subtotalMinor: totals.subtotalMinor,
      discountMinor: totals.discountMinor,
      taxMinor: totals.taxMinor,
      totalMinor: totals.totalMinor,
      taxBasisPoints,
      discountBasisPoints,
    },
    payment: {
      terms: input.terms || '',
      instructions: input.paymentInstructions || '',
      link: input.paymentLink || '',
    },
    notes: input.notes || '',
  };

  return InvoiceSnapshotSchema.parse(snapshot);
}
