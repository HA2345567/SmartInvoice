import type { Metadata } from 'next';
import SmartInvoiceLanding from '@/components/landing/SmartInvoiceLanding';

export const metadata: Metadata = {
  title: { absolute: 'SmartInvoice — Invoice smarter. Get paid faster.' },
  description: 'Create an invoice, choose a design and download a PDF. SmartInvoice brings your invoicing details, clients and saved documents into one workspace.',
  openGraph: {
    title: 'SmartInvoice — Invoice smarter. Get paid faster.',
    description: 'Less paperwork. A clearer next step. Create your first invoice with SmartInvoice.',
    type: 'website',
    images: [{ url: '/landing/smartinvoice-og.png?v=pixel-s', width: 1200, height: 630, alt: 'SmartInvoice invoice builder and document preview' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SmartInvoice — Invoice smarter. Get paid faster.',
    description: 'Create, customize and download your next invoice.',
    images: ['/landing/smartinvoice-og.png?v=pixel-s'],
  },
};

export default function LandingPage() { return <SmartInvoiceLanding />; }
