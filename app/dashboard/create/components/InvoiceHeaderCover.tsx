'use client';

import { invoiceHeaderCover,invoiceCoverPosition } from '@/lib/invoice-header-cover';

export function InvoiceHeaderCover({ data, className = '' }: { data: Record<string, any>; className?: string }) {
  const source = invoiceHeaderCover(data);
  return source ? <div className={`design-cover invoice-header-cover ${className}`}><img src={source} style={{objectPosition:`50% ${invoiceCoverPosition(data)}%`}} alt="Invoice header cover" /></div> : null;
}
