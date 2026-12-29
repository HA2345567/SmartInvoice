import { documentCurrency } from './document-currency';

export type ReportRow = {
  amount?: number | string; total?: number | string;
  currency?: string; clientCurrency?: string;
};

/** Collection APIs return either arrays or an envelope named after the resource. */
export function reportRows<T>(body: unknown, resource: string): T[] {
  if (Array.isArray(body)) return body;
  if (!body || typeof body !== 'object') return [];
  const rows = (body as Record<string, unknown>)[resource];
  return Array.isArray(rows) ? rows : [];
}

export function reportCurrency(row: ReportRow) {
  return documentCurrency(row.currency || row.clientCurrency);
}

export function reportAmount(row: ReportRow) {
  const amount = Number(row.amount ?? row.total ?? 0);
  return Number.isFinite(amount) ? amount : 0;
}

export function reportCurrencies(rows: ReportRow[]) {
  return Array.from(new Set(rows.map(reportCurrency))).sort();
}
