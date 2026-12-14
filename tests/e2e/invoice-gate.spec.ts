import { test, expect } from '@playwright/test';
import { DESIGN_STYLES } from '../../components/invoices/config/styleConfig';
import { INVOICE_TYPES } from '../../components/invoices/config/templateConfig';

test.describe('SmartInvoice Access & PDF Quality Gate', () => {
  test('guest can open invoice builder without signing in and without horizontal overflow at 360px, 768px, 1440px', async ({ page }) => {
    await page.goto('/dashboard/create');
    await expect(page).toHaveURL(/\/dashboard\/create/);
    await expect(page.locator('body')).toContainText(/Create New Invoice/i);

    for (const vp of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(vp);
      const hasOverflow = await page.evaluate(() => {
        return document.documentElement.scrollWidth > document.documentElement.clientWidth;
      });
      expect(hasOverflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
  });

  test('unknown routes render custom 404 page', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist-404');
    expect(res?.status()).toBe(404);
    await expect(page.locator('body')).toContainText(/404/i);
  });

  test('guest is redirected to login on protected dashboard routes', async ({ page }) => {
    const protectedRoutes = [
      '/dashboard',
      '/dashboard/analytics',
      '/dashboard/invoices',
      '/dashboard/proposals',
      '/dashboard/clients',
      '/dashboard/expenses',
      '/dashboard/tax',
      '/dashboard/reports',
      '/dashboard/agent',
      '/dashboard/settings',
      '/dashboard/reminders',
      '/dashboard/feedback',
    ];

    for (const route of protectedRoutes) {
      await page.goto(route);
      await expect(page).toHaveURL(/\/auth\/login\?redirect=/);
    }
  });

  test('guest can generate valid PDFs across all 31 themes x 12 invoice types (372 combinations)', async ({ request }) => {
    test.setTimeout(120000);
    let verifiedCount = 0;

    for (const style of DESIGN_STYLES) {
      for (const invType of INVOICE_TYPES) {
        const res = await request.post('/api/invoices/preview', {
          data: {
            invoiceType: invType.id,
            theme: style.id,
            invoiceNumber: `INV-${style.id.toUpperCase()}-${invType.id.toUpperCase()}`,
            date: '2026-12-09',
            dueDate: '2027-01-08',
            clientName: 'Acme Corp',
            clientEmail: 'billing@acme.test',
            clientAddress: '100 Main St, Suite 400, San Francisco, CA 94105',
            clientCurrency: '$',
            items: [
              { id: '1', description: `${style.name} - ${invType.name} line item`, quantity: 2, rate: 500, amount: 1000 },
            ],
            subtotal: 1000,
            taxRate: 10,
            taxAmount: 100,
            discountRate: 0,
            discountAmount: 0,
            amount: 1100,
            hsCode: '8471.30',
            countryOfOrigin: 'US',
            shippingTerms: 'FOB',
            sellerTaxId: 'GST-123',
            buyerTaxId: 'GST-456',
            consultantName: 'Alex Mercer',
            totalHours: 10,
            hourlyRate: 150,
            retainerAmount: 5000,
            retainerTerms: 'Monthly advisory',
            employeeName: 'Jordan',
            reimbursementMethod: 'ACH',
          },
        });

        expect(res.status(), `Failed for ${style.id} x ${invType.id}`).toBe(200);
        expect(res.headers()['content-type']).toContain('application/pdf');
        const body = await res.body();
        expect(body.subarray(0, 4).toString()).toBe('%PDF');
        expect(body.length).toBeGreaterThan(1000);
        verifiedCount++;
      }
    }

    expect(verifiedCount).toBe(DESIGN_STYLES.length * INVOICE_TYPES.length);
    expect(verifiedCount).toBeGreaterThanOrEqual(360);
  });

  test('50-line-item multi-page PDF pagination and multi-currency stress test', async ({ request }) => {
    const items = Array.from({ length: 50 }, (_, i) => ({
      id: String(i + 1),
      description: `Enterprise Cloud Compute & Support Tier Item #${i + 1} — Multi-region redundancy`,
      quantity: 2,
      rate: 125.5,
      amount: 251,
    }));

    for (const currency of ['$', '€', '£', '₹', '¥']) {
      const res = await request.post('/api/invoices/preview', {
        data: {
          invoiceType: 'tax',
          theme: 'apple',
          invoiceNumber: 'INV-STRESS-50',
          date: '2026-12-09',
          dueDate: '2027-01-08',
          clientName: 'Global Enterprise Holdings Ltd.',
          clientEmail: 'ap@global-enterprise.test',
          clientAddress: 'One Infinite Loop, Cupertino, CA 95014, United States of America',
          clientCurrency: currency,
          items,
          subtotal: 12550,
          taxRate: 18,
          taxAmount: 2259,
          discountRate: 0,
          discountAmount: 0,
          amount: 14809,
          sellerTaxId: 'US-94-3829104',
          buyerTaxId: 'EU-VAT-9928172',
        },
      });

      expect(res.status()).toBe(200);
      const body = await res.body();
      const pdfText = body.toString('latin1');
      expect(body.subarray(0, 4).toString()).toBe('%PDF');
      expect(pdfText).toContain('Page 1 of');
    }
  });

  test('unauthenticated mutations and cron endpoints fail closed with 401', async ({ request }) => {
    const createRes = await request.post('/api/invoices', {
      data: {
        clientName: 'Test',
        clientEmail: 'test@example.com',
        items: [{ description: 'Item', quantity: 1, rate: 100, amount: 100 }],
      },
    });
    expect(createRes.status()).toBe(401);

    const recurringRes = await request.get('/api/cron/recurring');
    expect(recurringRes.status()).toBe(401);

    const remindersRes = await request.get('/api/cron/reminders');
    expect(remindersRes.status()).toBe(401);
  });

  test('health endpoint returns structured status', async ({ request }) => {
    const res = await request.get('/api/health');
    expect([200, 503]).toContain(res.status());
    const json = await res.json();
    expect(json).toHaveProperty('status');
    expect(json).toHaveProperty('timestamp');
  });
});
