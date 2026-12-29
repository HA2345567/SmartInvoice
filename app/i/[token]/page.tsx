import type { Metadata } from 'next';
import { PublicInvoiceClient } from './PublicInvoiceClient';

export const metadata: Metadata = {
  title: 'Invoice | SmartInvoice',
  robots: { index: false, follow: false },
};

export default async function PublicInvoicePage(props: { params: Promise<{ token: string }> }) {
  const params = await props.params;
  return <PublicInvoiceClient token={params.token} />;
}
