import type { Metadata } from 'next';
import { PublicInvoiceClient } from './PublicInvoiceClient';

export const metadata: Metadata = {
  title: 'Invoice | SmartInvoice',
  robots: { index: false, follow: false },
};

export default function PublicInvoicePage({ params }: { params: { token: string } }) {
  return <PublicInvoiceClient token={params.token} />;
}
