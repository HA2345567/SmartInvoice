import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { invoiceEditorCalculation } from '../lib/invoice-editor-validation';
import { invoiceCatalogItem } from '../lib/invoice-catalog-item';

const base = process.argv[2] || 'http://localhost:3000';
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('This QA script only targets a local server.');
const db = new PrismaClient({ log: [] });
const id = randomUUID(), email = `invoice-qa-${id}@example.invalid`;
let cookie = '', checks = 0;
function check(actual: unknown, expected: unknown, label: string) {
  assert.deepEqual(actual, expected, label);
  checks++;
  console.log(`PASS ${label}`);
}
async function call(path: string, method = 'GET', body?: unknown) {
  const response = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json', Origin: base, ...(cookie ? { Cookie: cookie } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(90000),
  });
  return { response, data: response.headers.get('content-type')?.includes('json') ? await response.json() : null };
}
async function main() {
  try {
    const password = randomUUID() + randomUUID();
    await db.user.create({ data: { id, email, name: 'Disposable invoice QA', company: 'QA Studio', password: await bcrypt.hash(password, 12) } });
    check((await call('/api/invoices', 'POST', {})).response.status, 401, 'guest cannot save');
    const login = await call('/api/auth/login', 'POST', { email, password });
    check(login.response.status, 200, 'real login');
    const token = login.response.headers.get('set-cookie')?.match(/(?:^|,\s*)auth-token=([^;]+)/)?.[1];
    assert.ok(token, 'login cookie required');
    cookie = `auth-token=${token}`;
    const body = {
      invoiceNumber: `QA-${id.slice(0, 8)}`, clientName: 'QA Customer', clientEmail: 'customer@example.invalid',
      date: '2026-12-19', dueDate: '2027-01-18', status: 'draft', clientCurrency: 'INR', clientGST: 'QA-TAX-ID',
      items: [{ id: 'line-1', description: 'Long description '.repeat(40), quantity: 3.3, rate: 19.9555 }],
      taxRate: 18, discountRate: 12.5, shippingAmount: 2.55, withholdingRate: 5,
      companyName: 'QA Studio', documentTemplate: 'midnight', paperColor: '#0c0d0f', inkColor: '#ededf0',
      documentFont: 'Plus Jakarta Sans', documentLayout: 'Centered', logoSize: 42, headerCover: 'meadow',
      pageBackground: 'url(/invoice-covers/meadow.webp)', notes: 'Disposable QA invoice',
    };
    check((await call('/api/invoices', 'POST', { ...body, dueDate: '2026-12-18' })).response.status, 400, 'reversed dates rejected');
    check((await call('/api/invoices', 'POST', { ...body, items: [{ description: 'Invalid', quantity: 1, rate: -1 }] })).response.status, 400, 'negative rate rejected');
    const created = await call('/api/invoices', 'POST', body);
    check(created.response.status, 200, 'save customized draft');
    const invoiceId = created.data.invoice.id, path = `/api/invoices/${invoiceId}`;
    check(created.data.invoice.amount, invoiceEditorCalculation(body)?.amount, 'editor total matches saved total');
    const loaded = await call(path);
    check(loaded.response.status, 200, 'reload saved invoice');
    for (const key of ['documentTemplate', 'paperColor', 'inkColor', 'documentFont', 'documentLayout', 'logoSize', 'headerCover', 'pageBackground'] as const) {
      check(loaded.data.metadata[key], body[key], `persist ${key}`);
    }
    check((await call('/api/invoices', 'POST', body)).response.status, 409, 'duplicate invoice number rejected');
    const edited = await call(path, 'PUT', { items: body.items, clientGST: '', logoSize: 70, headerCover: 'none', pageBackground: '', notes: 'Edited QA invoice' });
    check(edited.response.status, 200, 'edit draft with long saved description');
    const reloaded = (await call(path)).data;
    check(reloaded.metadata.logoSize, 70, 'reload edited logo size');
    check(reloaded.metadata.headerCover, 'none', 'reload removed cover');
    check(reloaded.metadata.pageBackground, '', 'reload cleared background');
    check(reloaded.metadata.documentFont, body.documentFont, 'retain untouched font');
    check(reloaded.clientGST, undefined, 'removed customer tax ID stays cleared');
    const product = await call('/api/products', 'POST', { name: 'QA Consulting', details: 'Catalog line verification', quantity: 2, price: 125 });
    check(product.response.status, 201, 'save reusable catalog product');
    const catalog = await call('/api/products');
    check(catalog.data.some((item: any) => item.id === product.data.id), true, 'load product in invoice catalog');
    const catalogItem = invoiceCatalogItem(product.data, randomUUID());
    const catalogItems = [...body.items, catalogItem];
    const withCatalog = await call(path, 'PUT', { items: catalogItems });
    check(withCatalog.response.status, 200, 'save invoice containing a catalog line');
    check(withCatalog.data.invoice.amount, invoiceEditorCalculation({ ...body, items: catalogItems })?.amount, 'catalog line total matches saved invoice');
    const coverImage = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB9kAAAAASUVORK5CYII=';
    check((await call(path, 'PUT', { headerCover: 'custom', headerCoverImage: coverImage, pageBackground: `url(${coverImage})` })).response.status, 200, 'save uploaded cover and matching background');
    const custom = (await call(path)).data;
    check(custom.metadata.headerCover, 'custom', 'reload uploaded cover selection');
    check(custom.metadata.headerCoverImage, coverImage, 'reload uploaded cover image');
    check(custom.metadata.pageBackground, `url(${coverImage})`, 'reload matching cover background');
    check((await call(path, 'PUT', { headerCover: 'none', headerCoverImage: '', pageBackground: '' })).response.status, 200, 'remove uploaded cover and matching background');
    check((await call(path)).data.metadata.headerCoverImage, '', 'removed upload stays cleared');
    check((await call(path, 'PUT', { logoSize: 999 })).response.status, 400, 'invalid customization rejected');
    check((await call(path, 'PUT', { dueDate: '2026-02-30' })).response.status, 400, 'impossible date rejected');
    const pdf = await call(path + '/pdf');
    check(pdf.response.status, 200, 'saved invoice PDF download');
    check(pdf.response.headers.get('content-type'), 'application/pdf', 'PDF content type');
    const bytes = Buffer.from(await pdf.response.arrayBuffer());
    check(bytes.subarray(0, 5).toString(), '%PDF-', 'PDF file signature');
    check(bytes.length > 1000, true, 'PDF contains document bytes');
    await mkdir('artifacts/backend', { recursive: true });
    await writeFile('artifacts/backend/create-invoice-http-qa.pdf', new Uint8Array(bytes));
    console.log(JSON.stringify({ passed: true, checks, pdfBytes: bytes.length, transport: 'HTTP and real login cookie', limitation: 'Saved-invoice PDF endpoint; browser canvas export remains unverified', outbound: 'No email or payment requests' }));
  } finally {
    await db.user.deleteMany({ where: { id, email } });
    await db.$disconnect();
    console.log('Disposable QA account and records cleaned up.');
  }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Invoice QA failed'); process.exitCode = 1; });
