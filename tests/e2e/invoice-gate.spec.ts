import { test, expect } from '@playwright/test';
import { DESIGN_STYLES } from '../../components/invoices/config/styleConfig';
import { INVOICE_TYPES } from '../../components/invoices/config/templateConfig';
import { readFile } from 'node:fs/promises';

function fixtureAddress(index: number) {
  return `198.18.${Math.floor(index / 250)}.${index % 250 + 1}`;
}

test.describe('SmartInvoice Access & PDF Quality Gate', () => {
  test('guest can open invoice builder without signing in and without horizontal overflow at 360px, 768px, 1440px', async ({ page }) => {
    await page.goto('/dashboard/create');
    await expect(page).toHaveURL(/\/dashboard\/create/);
    await expect(page.getByLabel('Client name', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Item 1 description', { exact: true })).toBeVisible();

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
        // Independent local fixture identities keep the full matrix separate from quota tests.
        const res = await request.post('/api/invoices/preview', {
          headers: { 'x-forwarded-for': fixtureAddress(verifiedCount) },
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

    for (const [index, currency] of Array.from(['$', '€', '£', '₹', '¥'].entries())) {
      const res = await request.post('/api/invoices/preview', {
        headers: { 'x-forwarded-for': fixtureAddress(500 + index) },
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
      expect((pdfText.match(/\/Type\s*\/Page\b/g) || []).length).toBeGreaterThan(1);
    }
  });

  test('anonymous PDF preview quota returns a retry interval after ten requests', async ({ request }) => {
    for (let index = 0; index < 11; index++) {
      const response = await request.post('/api/invoices/preview', {
        headers: { 'x-forwarded-for': fixtureAddress(550) },
        data: { items: [{ description: 'Invalid amount', quantity: 1, rate: -1 }] },
      });
      expect(response.status()).toBe(index < 10 ? 400 : 429);
      if (index === 10) expect(Number(response.headers()['retry-after'])).toBeGreaterThan(0);
    }
  });

  test('guest signature uses a loaded local font and the editor downloads a PDF', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 1440, height: 1100 });
    const fontResponses: string[] = [];
    const externalFonts: string[] = [];
    page.on('response', response => {
      if (response.ok() && /\.(woff2?|ttf)(?:\?|$)/.test(response.url())) fontResponses.push(response.url());
    });
    page.on('request', request => {
      if (/fonts\.(googleapis|gstatic)\.com/.test(request.url())) externalFonts.push(request.url());
    });
    await page.goto('/dashboard/create');
    const closePanel = page.getByLabel('Close invoice panel', { exact: true });
    if (await closePanel.isVisible()) await closePanel.click();
    for (const [field, value] of [
      ['Business name', 'Verification Studio'],
      ['Client name', 'PDF Verification'],
      ['Client email', 'pdf@example.invalid'],
      ['Item 1 description', 'Local signature verification'],
      ['Item 1 price', '125'],
    ]) await page.getByLabel(field, { exact: true }).fill(value);
    const addSignature = page.getByRole('button', { name: 'Signature', exact: true });
    await addSignature.evaluate(node => node.scrollIntoView({ block: 'center' }));
    await addSignature.click();
    await expect(page.getByLabel('Signatory name', { exact: true })).toBeVisible();
    await page.getByLabel('Signatory name', { exact: true }).fill('Studio North');
    const signature = page.getByLabel('Signature of Studio North', { exact: true });
    await expect(signature).toBeVisible();
    const loadedFont = await signature.evaluate(async node => {
      const family = getComputedStyle(node).fontFamily;
      await document.fonts.load('48px ' + family, 'Studio North');
      await document.fonts.ready;
      return { family, loaded: document.fonts.check('48px ' + family, 'Studio North') };
    });
    expect(loadedFont.family).toContain('__');
    expect(loadedFont.loaded).toBe(true);
    expect(fontResponses.some(url => url.includes('/_next/static/media/'))).toBe(true);
    expect(externalFonts).toEqual([]);
    await signature.screenshot({ path: testInfo.outputPath('local-signature.png') });
    await page.screenshot({ path: testInfo.outputPath('guest-editor.png'), fullPage: true });
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 60000 }),
      page.locator('.invoice-action-primary').click(),
    ]);
    expect(await download.failure()).toBeNull();
    const file = testInfo.outputPath('guest-invoice.pdf');
    await download.saveAs(file);
    const bytes = await readFile(file);
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1000);
    await testInfo.attach('local-signature', { path: testInfo.outputPath('local-signature.png'), contentType: 'image/png' });
    await testInfo.attach('guest-invoice', { path: file, contentType: 'application/pdf' });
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
