// tests/fixtures/invoices.ts
// Realistic and stress-case invoice fixtures for unit, PDF, and visual regression tests.

import { buildInvoiceSnapshot, InvoiceSnapshot } from '../../lib/invoice-snapshot';

export const FIXTURE_QUIET_STANDARD: InvoiceSnapshot = buildInvoiceSnapshot({
  invoiceId: 'inv-quiet-001',
  invoiceNumber: 'INV-2026-0042',
  status: 'sent',
  templateId: 'quiet',
  templateVersion: '1.0.0',
  issuedAt: '2026-12-01T09:00:00Z',
  dueAt: '2026-12-31T09:00:00Z',
  locale: 'en-US',
  timezone: 'America/New_York',
  currency: 'USD',
  seller: {
    name: 'Northwind Design Studio',
    email: 'billing@northwind.example',
    phone: '+1 (415) 555-0192',
    address: '440 Terry Ave N, Suite 300, Seattle, WA 98109',
    taxId: 'US-EIN-94-3829102',
  },
  buyer: {
    name: 'Claire Vance',
    company: 'Helios Robotics Inc.',
    email: 'accounts.payable@helios-robotics.example',
    address: '2150 Shattuck Ave, Berkeley, CA 94704',
    taxId: 'US-EIN-81-2204918',
  },
  items: [
    {
      description: 'Design system architecture and component tokens',
      quantity: 1,
      unitPriceMajor: 4800,
      note: 'Includes WCAG AA contrast verification and Figma token sync',
    },
    {
      description: 'Print-ready PDF template engineering',
      quantity: 24,
      unitPriceMajor: 185,
    },
    {
      description: 'Accessibility & paged-media QA audit',
      quantity: 8,
      unitPriceMajor: 160,
    },
  ],
  taxRatePercent: 8.25,
  discountRatePercent: 5,
  terms: 'Net 30 days via ACH or wire transfer',
  paymentInstructions: 'ACH Routing 121000358 • Account •••• 4821',
  notes: 'Thank you for partnering with Northwind Design Studio.',
});

export const FIXTURE_STRESS_200_ITEMS: InvoiceSnapshot = buildInvoiceSnapshot({
  invoiceId: 'inv-stress-200',
  invoiceNumber: 'INV-2026-0200',
  status: 'overdue',
  templateId: 'quiet',
  templateVersion: '1.0.0',
  issuedAt: '2026-11-01T09:00:00Z',
  dueAt: '2026-11-15T09:00:00Z',
  locale: 'en-US',
  timezone: 'UTC',
  currency: 'USD',
  seller: {
    name: 'Meridian Cloud Infrastructure Ltd.',
    email: 'ar@meridian.example',
    address: '100 Bishopsgate, London EC2N 4AG, UK',
  },
  buyer: {
    name: 'Operations Procurement Team',
    company: 'Global Logistics Holdings',
    email: 'ap-invoices@globallogistics.example',
  },
  items: Array.from({ length: 200 }, (_, i) => ({
    description: `Compute cluster node-hour batch #${String(i + 1).padStart(3, '0')} — region eu-west-1`,
    quantity: 12.5,
    unitPriceMinor: 425, // $0.0425 with unitPriceScale=100
    unitPriceScale: 100,
  })),
  taxRatePercent: 10,
  terms: 'Net 15',
});

export const FIXTURE_STRESS_I18N_CREDITS_XSS: InvoiceSnapshot = buildInvoiceSnapshot({
  invoiceId: 'inv-stress-i18n',
  invoiceNumber: 'INV-2026-0999',
  status: 'paid',
  templateId: 'quiet',
  templateVersion: '1.0.0',
  issuedAt: '2026-12-05T12:00:00Z',
  dueAt: '2026-12-20T12:00:00Z',
  locale: 'en-US',
  timezone: 'Asia/Tokyo',
  currency: 'JPY',
  seller: {
    name: 'Studio Kōbō 東京 🚀 <script>alert(1)</script>',
    email: 'very.long.international.billing.department+invoices@subdomain.enterprise-example.co.jp',
    logoDataUri:
      'data:image/svg+xml;base64,' +
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="24"><script>alert("xss")</script><rect width="80" height="24" fill="#18181B"/></svg>').toString('base64'),
  },
  buyer: {
    name: 'شركة النور للتقنية / חברת האור',
    email: 'finance@alnoor.example',
  },
  items: [
    { description: 'Enterprise localization — العربية / עברית / 日本語', quantity: 2, unitPriceMinor: 250000 },
    { description: 'Zero-fee onboarding setup', quantity: 1, unitPriceMinor: 0 },
    { description: 'Service credit adjustment', quantity: 1, unitPriceMinor: -35000 },
  ],
  taxRatePercent: 10,
  notes: 'Note with <img src=x onerror=alert(1)> escaped safely.',
});
