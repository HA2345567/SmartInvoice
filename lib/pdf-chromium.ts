// lib/pdf-chromium.ts
// Sandboxed Playwright Chromium renderer for print-quality PDFs and visual screenshots.
// Security: disables JS execution, aborts all external/internal/file network requests,
// and enforces a hard timeout.

import { chromium, type Browser } from 'playwright';
import { existsSync } from 'node:fs';
import { InvoiceSnapshot } from './invoice-snapshot';
import { getTemplateDefinition } from './templates/catalog';
import { renderInvoiceHtml } from './templates/renderer';
import { BrandSettings } from './templates/schema';

export interface RenderPdfOptions {
  snapshot: InvoiceSnapshot;
  brand?: BrandSettings;
  timeoutMs?: number;
}

let sharedBrowser: Browser | null = null;
let launchingBrowser: Promise<Browser> | null = null;

function browserExecutable(): string | undefined {
  const configured = process.env.PDF_CHROMIUM_EXECUTABLE_PATH;
  if (configured) {
    if (!existsSync(configured)) throw new Error('PDF_CHROMIUM_EXECUTABLE_PATH does not point to an installed browser.');
    return configured;
  }
  if (existsSync(chromium.executablePath())) return undefined;
  if (process.platform === 'win32') {
    const installed = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];
    const found = installed.find(path => existsSync(path));
    if (found) return found;
  }
  throw new Error('PDF browser is not installed. Run npx playwright install chromium or configure PDF_CHROMIUM_EXECUTABLE_PATH.');
}

async function getSandboxedBrowser(): Promise<Browser> {
  if (sharedBrowser && sharedBrowser.isConnected()) {
    return sharedBrowser;
  }
  if (!launchingBrowser) {
    launchingBrowser = chromium.launch({headless: true, executablePath: browserExecutable(), timeout: 15_000});
  }
  try {
    sharedBrowser = await launchingBrowser;
    return sharedBrowser;
  } finally {
    launchingBrowser = null;
  }
}

export async function closeSandboxedBrowser(): Promise<void> {
  if (sharedBrowser) {
    const browser = sharedBrowser;
    sharedBrowser = null;
    await Promise.race([
      browser.close().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  }
}

async function withSandboxedPage<T>(
  html: string,
  timeoutMs: number,
  paperSize: 'A4' | 'Letter',
  fn: (page: import('playwright').Page) => Promise<T>
): Promise<T> {
  const browser = await getSandboxedBrowser();
  const viewport = paperSize === 'Letter' ? { width: 816, height: 1056 } : { width: 794, height: 1123 };
  const context = await browser.newContext({
    javaScriptEnabled: false,
    offline: true,
    viewport,
  });

  try {
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);

    // Block all network and file:// requests inside the PDF sandbox
    await page.route('**/*', (route) => route.abort());
    await page.setContent(html, { waitUntil: 'load', timeout: timeoutMs });
    return await fn(page);
  } finally {
    await context.close();
  }
}

export async function renderInvoicePdfBuffer(opts: RenderPdfOptions): Promise<Buffer> {
  const template = getTemplateDefinition(opts.snapshot.templateId);
  const paperSize = opts.brand?.paperSize || 'A4';
  const html = renderInvoiceHtml(opts.snapshot, template, opts.brand);
  const timeoutMs = opts.timeoutMs ?? 15_000;

  return withSandboxedPage(html, timeoutMs, paperSize, async (page) => {
    const pdfUint8 = await page.pdf({
      printBackground: true,
      preferCSSPageSize: true,
      tagged: true,
    });
    return Buffer.from(new Uint8Array(pdfUint8));
  });
}

export async function renderInvoiceScreenshotBuffer(
  opts: RenderPdfOptions & { fullPage?: boolean }
): Promise<Buffer> {
  const template = getTemplateDefinition(opts.snapshot.templateId);
  const paperSize = opts.brand?.paperSize || 'A4';
  const html = renderInvoiceHtml(opts.snapshot, template, opts.brand);
  const timeoutMs = opts.timeoutMs ?? 15_000;

  return withSandboxedPage(html, timeoutMs, paperSize, async (page) => {
    const pngUint8 = await page.screenshot({
      type: 'png',
      animations: 'disabled',
      fullPage: opts.fullPage ?? true,
    });
    return Buffer.from(new Uint8Array(pngUint8));
  });
}
