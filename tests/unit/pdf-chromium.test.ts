import { afterAll, describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  closeSandboxedBrowser,
  renderInvoicePdfBuffer,
  renderInvoiceScreenshotBuffer,
} from '../../lib/pdf-chromium';
import {
  FIXTURE_QUIET_STANDARD,
  FIXTURE_STRESS_200_ITEMS,
  FIXTURE_STRESS_I18N_CREDITS_XSS,
} from '../fixtures/invoices';

const SCRATCH_DIR = path.resolve('artifacts/backend/pdf');

describe('Sandboxed Chromium PDF & visual output for Quiet template', () => {
  afterAll(async () => {
    await closeSandboxedBrowser();
  });

  it('renders Quiet invoice PDF at A4 and US Letter with valid PDF header', async () => {
    const a4Pdf = await renderInvoicePdfBuffer({
      snapshot: FIXTURE_QUIET_STANDARD,
      brand: { paperSize: 'A4' },
    });
    const letterPdf = await renderInvoicePdfBuffer({
      snapshot: FIXTURE_QUIET_STANDARD,
      brand: { paperSize: 'Letter' },
    });

    expect(a4Pdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(letterPdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(a4Pdf.byteLength).toBeGreaterThan(10_000);
    expect(letterPdf.byteLength).toBeGreaterThan(10_000);
  }, 30_000);

  it('renders 200-line-item multi-page PDF and stress fixtures without crashing', async () => {
    const multiPagePdf = await renderInvoicePdfBuffer({
      snapshot: FIXTURE_STRESS_200_ITEMS,
      brand: { paperSize: 'A4' },
    });
    expect(multiPagePdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(multiPagePdf.byteLength).toBeGreaterThan(30_000);

    const i18nPdf = await renderInvoicePdfBuffer({
      snapshot: FIXTURE_STRESS_I18N_CREDITS_XSS,
      brand: { paperSize: 'A4' },
    });
    expect(i18nPdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  }, 30_000);

  it('saves PNG screenshots of Quiet template for visual inspection', async () => {
    fs.mkdirSync(SCRATCH_DIR, { recursive: true });
    const stdPng = await renderInvoiceScreenshotBuffer({
      snapshot: FIXTURE_QUIET_STANDARD,
      brand: { paperSize: 'A4' },
      fullPage: true,
    });
    const stressPng = await renderInvoiceScreenshotBuffer({
      snapshot: FIXTURE_STRESS_I18N_CREDITS_XSS,
      brand: { paperSize: 'A4' },
      fullPage: true,
    });

    fs.writeFileSync(path.join(SCRATCH_DIR, 'quiet-standard-a4.png'), new Uint8Array(stdPng));
    fs.writeFileSync(path.join(SCRATCH_DIR, 'quiet-stress-i18n.png'), new Uint8Array(stressPng));
    expect(stdPng.byteLength).toBeGreaterThan(10_000);
    expect(stressPng.byteLength).toBeGreaterThan(10_000);
  }, 30_000);
});
