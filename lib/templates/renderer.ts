// lib/templates/renderer.ts
// Single pure HTML + CSS paged-media renderer for ALL invoice templates.
// Security: escapes all user content, strips unsafe SVG/URLs, enforces WCAG 4.5:1 contrast.
// Correctness: never recomputes totals; formats integer minor units from snapshot via Intl.NumberFormat.

import fs from 'node:fs';
import path from 'node:path';
import { InvoiceSnapshot } from '../invoice-snapshot';
import { formatMoney } from '../money';
import { resolveAccessibleAccent } from './contrast';
import { BrandSettings, BrandSettingsSchema, FONT_STACKS, TemplateDefinition } from './schema';

let cachedFontFacesCss: string | null = null;

function loadEmbeddedFontsCss(): string {
  if (cachedFontFacesCss !== null) return cachedFontFacesCss;

  const fontFiles: Array<{ family: string; weight: number; relPath: string }> = [
    { family: 'Archivo', weight: 600, relPath: 'node_modules/@fontsource/archivo/files/archivo-latin-600-normal.woff2' },
    { family: 'Archivo', weight: 700, relPath: 'node_modules/@fontsource/archivo/files/archivo-latin-700-normal.woff2' },
    { family: 'Plus Jakarta Sans', weight: 400, relPath: 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-400-normal.woff2' },
    { family: 'Plus Jakarta Sans', weight: 600, relPath: 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-600-normal.woff2' },
    { family: 'Plus Jakarta Sans', weight: 700, relPath: 'node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2' },
    { family: 'JetBrains Mono', weight: 400, relPath: 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2' },
    { family: 'JetBrains Mono', weight: 600, relPath: 'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2' },
  ];

  const rules: string[] = [];
  for (const f of fontFiles) {
    try {
      const fullPath = path.join(process.cwd(), f.relPath);
      if (fs.existsSync(fullPath)) {
        const b64 = fs.readFileSync(fullPath).toString('base64');
        rules.push(
          `@font-face{font-family:'${f.family}';font-style:normal;font-weight:${f.weight};font-display:swap;src:url(data:font/woff2;base64,${b64}) format('woff2');}`
        );
      }
    } catch {
      // Skip missing font file silently; remaining weights stay embedded
    }
  }
  cachedFontFacesCss = rules.join('\n');
  return cachedFontFacesCss;
}

export function escapeHtml(input: string | undefined | null): string {
  if (!input) return '';
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeLogoDataUri(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:image\/svg\+xml;base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    try {
      const decoded = Buffer.from(trimmed.split(',')[1] || '', 'base64').toString('utf8');
      const cleaned = decoded
        .replace(/<script[\s\S]*?<\/script>/gi, '')
        .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
        .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '')
        .replace(/javascript:/gi, '');
      return `data:image/svg+xml;base64,${Buffer.from(cleaned, 'utf8').toString('base64')}`;
    } catch {
      return '';
    }
  }
  return '';
}

function sanitizeHttpUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function formatDateInLocale(iso: string, locale: string, timeZone: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      timeZone,
    }).format(d);
  } catch {
    return iso.slice(0, 10);
  }
}

function formatUnitPrice(
  unitPriceMinor: number,
  unitPriceScale: number,
  currency: string,
  locale: string
): string {
  if (unitPriceScale <= 1) {
    return formatMoney(unitPriceMinor, currency, locale);
  }
  const extraDecimals = Math.round(Math.log10(unitPriceScale));
  const major = unitPriceMinor / (100 * unitPriceScale);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2 + extraDecimals,
      maximumFractionDigits: 2 + extraDecimals,
    }).format(major);
  } catch {
    return `${currency} ${major.toFixed(2 + extraDecimals)}`;
  }
}

export function renderInvoiceHtml(
  snapshot: InvoiceSnapshot,
  template: TemplateDefinition,
  rawBrand?: BrandSettings
): string {
  const brand = BrandSettingsSchema.parse(rawBrand || {});
  const t = template.tokens;
  const s = template.slots;

  const fontPairKey = brand.fontPair || t.fontPair;
  const fonts = FONT_STACKS[fontPairKey];
  const accent = resolveAccessibleAccent(brand.accentColor || t.accent, t.surface, t.ink);
  const marginMm = Math.max(12, t.pageMarginMm);
  const paperSizeCss = brand.paperSize === 'Letter' ? 'letter' : 'A4';
  const rowPad = t.density === 'compact' ? '6px 0' : t.density === 'spacious' ? '12px 0' : '9px 0';
  const sectionGap = t.density === 'compact' ? '18px' : t.density === 'spacious' ? '30px' : '24px';

  const logoSrc = brand.showLogo ? sanitizeLogoDataUri(snapshot.seller.logoDataUri) : '';
  const safePayUrl = sanitizeHttpUrl(snapshot.payment.link);
  const lang = snapshot.locale.split('-')[0] || 'en';
  const issuedDisplay = formatDateInLocale(snapshot.issuedAt, snapshot.locale, snapshot.timezone);
  const dueDisplay = formatDateInLocale(snapshot.dueAt, snapshot.locale, snapshot.timezone);

  const statusLabels: Record<string, string> = {
    draft: 'Draft',
    sent: 'Sent',
    paid: 'Paid',
    overdue: 'Overdue',
    void: 'Void',
  };
  const statusText = statusLabels[snapshot.status] || 'Draft';

  const rowsHtml = snapshot.items
    .map((item) => {
      const unitStr = formatUnitPrice(
        item.unitPriceMinor,
        item.unitPriceScale,
        snapshot.currency,
        snapshot.locale
      );
      const amountStr = formatMoney(item.lineAmountMinor, snapshot.currency, snapshot.locale);
      const qtyStr = new Intl.NumberFormat(snapshot.locale, { maximumFractionDigits: 4 }).format(item.quantity);

      return `<tr>
        <td class="col-desc" dir="auto">
          <div class="item-title">${escapeHtml(item.description)}</div>
          ${item.note ? `<div class="item-note">${escapeHtml(item.note)}</div>` : ''}
        </td>
        <td class="col-num">${escapeHtml(qtyStr)}</td>
        <td class="col-num">${escapeHtml(unitStr)}</td>
        <td class="col-num col-amt">${escapeHtml(amountStr)}</td>
      </tr>`;
    })
    .join('\n');

  const subtotalStr = formatMoney(snapshot.totals.subtotalMinor, snapshot.currency, snapshot.locale);
  const discountStr = formatMoney(snapshot.totals.discountMinor, snapshot.currency, snapshot.locale);
  const taxStr = formatMoney(snapshot.totals.taxMinor, snapshot.currency, snapshot.locale);
  const totalStr = formatMoney(snapshot.totals.totalMinor, snapshot.currency, snapshot.locale);

  const fontCss = loadEmbeddedFontsCss();

  return `<!DOCTYPE html>
<html lang="${escapeHtml(lang)}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(`Invoice ${snapshot.invoiceNumber} — ${snapshot.seller.name}`)}</title>
  <style>
    ${fontCss}
    @page {
      size: ${paperSizeCss};
      margin: ${marginMm}mm ${marginMm}mm ${marginMm + 6}mm ${marginMm}mm;
      @bottom-left {
        content: "Invoice ${escapeHtml(snapshot.invoiceNumber)}";
        font-family: ${fonts.body};
        font-size: 7.5pt;
        color: ${t.muted};
      }
      @bottom-right {
        content: "Page " counter(page) " of " counter(pages);
        font-family: ${fonts.body};
        font-size: 7.5pt;
        color: ${t.muted};
      }
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: ${t.surface};
      color: ${t.ink};
      font-family: ${fonts.body};
      font-size: ${t.baseFontPt}pt;
      line-height: 1.48;
      -webkit-font-smoothing: antialiased;
    }
    .doc {
      width: 100%;
      background: ${t.surface};
      color: ${t.ink};
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      padding-bottom: 18px;
      border-bottom: ${t.ruleWeightPt}pt solid ${t.rule};
      margin-bottom: ${sectionGap};
      ${s.header === 'stacked' ? 'flex-direction: column;' : ''}
      ${s.logoPlacement === 'top-center' ? 'align-items: center; text-align: center;' : ''}
    }
    .seller-logo {
      max-width: 140px;
      max-height: 44px;
      width: auto;
      height: auto;
      object-fit: contain;
      display: block;
      margin-bottom: 10px;
    }
    .seller-name {
      font-family: ${fonts.display};
      font-size: 13pt;
      font-weight: 700;
      letter-spacing: -0.015em;
      color: ${t.ink};
      margin: 0 0 4px 0;
    }
    .muted-line {
      color: ${t.muted};
      font-size: 8.5pt;
      margin: 0;
      overflow-wrap: anywhere;
    }
    .hero-meta {
      text-align: ${s.header === 'stacked' && s.logoPlacement !== 'top-center' ? 'left' : s.logoPlacement === 'top-center' ? 'center' : 'right'};
    }
    .doc-title {
      font-family: ${fonts.display};
      font-size: 10pt;
      font-weight: 600;
      color: ${accent};
      margin: 0 0 4px 0;
    }
    .inv-number {
      font-family: ${fonts.mono};
      font-size: 11pt;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      margin: 0 0 10px 0;
    }
    .amount-due-label {
      font-size: 8pt;
      color: ${t.muted};
      margin: 0;
    }
    .amount-due-value {
      font-family: ${fonts.display};
      font-size: ${(t.baseFontPt * t.totalScale).toFixed(1)}pt;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.025em;
      color: ${t.ink};
      margin: 2px 0 4px 0;
    }
    .status-pill {
      display: inline-block;
      border: ${t.ruleWeightPt}pt solid ${t.rule};
      border-radius: ${t.cornerRadiusPx}px;
      padding: 2px 8px;
      font-size: 8pt;
      font-weight: 600;
      color: ${accent};
      margin-top: 4px;
    }
    .parties {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      margin-bottom: ${sectionGap};
      ${s.parties === 'boxed-grid' ? `border: ${t.ruleWeightPt}pt solid ${t.rule}; padding: 14px; border-radius: ${t.cornerRadiusPx}px;` : ''}
    }
    .section-label {
      font-size: 8pt;
      font-weight: 600;
      color: ${t.muted};
      margin: 0 0 6px 0;
    }
    .party-name {
      font-weight: 600;
      font-size: 10pt;
      margin: 0 0 3px 0;
      overflow-wrap: anywhere;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      padding: 10px 0;
      border-top: ${t.ruleWeightPt}pt solid ${t.rule};
      border-bottom: ${t.ruleWeightPt}pt solid ${t.rule};
      margin-bottom: ${sectionGap};
    }
    .meta-val {
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      margin: 0;
    }
    table.items {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: ${sectionGap};
    }
    table.items thead {
      display: table-header-group;
    }
    table.items th {
      text-align: left;
      font-size: 8pt;
      font-weight: 600;
      color: ${t.muted};
      padding: 8px 0;
      border-bottom: ${Math.max(0.75, t.ruleWeightPt)}pt solid ${t.ink};
    }
    table.items th.col-num,
    table.items td.col-num {
      text-align: right;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
      padding-left: 12px;
    }
    table.items td {
      padding: ${rowPad};
      vertical-align: top;
      border-bottom: ${t.ruleWeightPt}pt solid ${t.rule};
      ${s.table === 'bordered' ? `border-left: ${t.ruleWeightPt}pt solid ${t.rule}; border-right: ${t.ruleWeightPt}pt solid ${t.rule}; padding-left: 8px; padding-right: 8px;` : ''}
    }
    ${s.table === 'zebra' && t.zebraBg ? `table.items tbody tr:nth-child(even) { background: ${t.zebraBg}; }` : ''}
    table.items tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .col-desc {
      width: 54%;
      overflow-wrap: anywhere;
    }
    .item-title {
      font-weight: 500;
      color: ${t.ink};
    }
    .item-note {
      font-size: 8pt;
      color: ${t.muted};
      margin-top: 2px;
    }
    .col-amt {
      font-weight: 600;
    }
    .totals-wrap {
      display: flex;
      justify-content: flex-end;
      margin-bottom: ${sectionGap};
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .totals-block {
      width: 260px;
      ${s.totals === 'summary-box' ? `border: ${t.ruleWeightPt}pt solid ${t.rule}; padding: 12px 14px; border-radius: ${t.cornerRadiusPx}px;` : ''}
    }
    .total-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-variant-numeric: tabular-nums;
    }
    .total-row.grand {
      margin-top: 6px;
      padding-top: 8px;
      border-top: ${Math.max(0.75, t.ruleWeightPt)}pt solid ${t.ink};
      font-size: 11.5pt;
      font-weight: 700;
    }
    .bottom-notes {
      border-top: ${t.ruleWeightPt}pt solid ${t.rule};
      padding-top: 14px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .footer-note {
      margin-top: 18px;
      font-size: 8pt;
      color: ${t.muted};
    }
    @media screen {
      body { padding: 28px; max-width: 840px; margin: 0 auto; }
    }
    @media print {
      body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <main class="doc">
    <header class="header">
      <div class="seller-block" dir="auto">
        ${logoSrc ? `<img class="seller-logo" src="${logoSrc}" alt="${escapeHtml(snapshot.seller.name)} logo" />` : ''}
        <h1 class="seller-name">${escapeHtml(snapshot.seller.name)}</h1>
        ${snapshot.seller.address ? `<p class="muted-line">${escapeHtml(snapshot.seller.address)}</p>` : ''}
        ${snapshot.seller.email ? `<p class="muted-line">${escapeHtml(snapshot.seller.email)}</p>` : ''}
        ${snapshot.seller.phone ? `<p class="muted-line">${escapeHtml(snapshot.seller.phone)}</p>` : ''}
        ${snapshot.seller.taxId ? `<p class="muted-line">Tax ID: ${escapeHtml(snapshot.seller.taxId)}</p>` : ''}
      </div>
      <div class="hero-meta">
        <p class="doc-title">Invoice</p>
        <p class="inv-number">${escapeHtml(snapshot.invoiceNumber)}</p>
        <p class="amount-due-label">Amount due</p>
        <p class="amount-due-value">${escapeHtml(totalStr)}</p>
        <span class="status-pill">${escapeHtml(statusText)}</span>
      </div>
    </header>

    <section class="parties" aria-label="Invoice parties">
      <div dir="auto">
        <p class="section-label">Billed to</p>
        <p class="party-name">${escapeHtml(snapshot.buyer.name)}</p>
        ${snapshot.buyer.company ? `<p class="muted-line">${escapeHtml(snapshot.buyer.company)}</p>` : ''}
        ${snapshot.buyer.address ? `<p class="muted-line">${escapeHtml(snapshot.buyer.address)}</p>` : ''}
        ${snapshot.buyer.email ? `<p class="muted-line">${escapeHtml(snapshot.buyer.email)}</p>` : ''}
        ${snapshot.buyer.taxId ? `<p class="muted-line">Tax ID: ${escapeHtml(snapshot.buyer.taxId)}</p>` : ''}
      </div>
      <div dir="auto">
        <p class="section-label">Payment details</p>
        ${snapshot.payment.terms ? `<p class="muted-line">Terms: ${escapeHtml(snapshot.payment.terms)}</p>` : ''}
        ${brand.showPaymentInstructions && snapshot.payment.instructions ? `<p class="muted-line">${escapeHtml(snapshot.payment.instructions)}</p>` : ''}
        ${safePayUrl ? `<p class="muted-line">Pay online: ${escapeHtml(safePayUrl)}</p>` : ''}
      </div>
    </section>

    <section class="meta-grid" aria-label="Invoice dates">
      <div>
        <p class="section-label">Issued</p>
        <p class="meta-val">${escapeHtml(issuedDisplay)}</p>
      </div>
      <div>
        <p class="section-label">Due date</p>
        <p class="meta-val">${escapeHtml(dueDisplay)}</p>
      </div>
      <div>
        <p class="section-label">Currency</p>
        <p class="meta-val">${escapeHtml(snapshot.currency)}</p>
      </div>
    </section>

    <table class="items">
      <thead>
        <tr>
          <th scope="col">Description</th>
          <th scope="col" class="col-num">Qty</th>
          <th scope="col" class="col-num">Unit price</th>
          <th scope="col" class="col-num">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml}
      </tbody>
    </table>

    <section class="totals-wrap" aria-label="Totals">
      <div class="totals-block">
        <div class="total-row">
          <span style="color:${t.muted}">Subtotal</span>
          <span>${escapeHtml(subtotalStr)}</span>
        </div>
        ${snapshot.totals.discountMinor > 0 ? `<div class="total-row">
          <span style="color:${t.muted}">Discount</span>
          <span>-${escapeHtml(discountStr)}</span>
        </div>` : ''}
        ${snapshot.totals.taxMinor !== 0 ? `<div class="total-row">
          <span style="color:${t.muted}">Tax</span>
          <span>${escapeHtml(taxStr)}</span>
        </div>` : ''}
        <div class="total-row grand">
          <span>Amount due</span>
          <span>${escapeHtml(totalStr)}</span>
        </div>
      </div>
    </section>

    ${brand.showNotes && snapshot.notes ? `<section class="bottom-notes" aria-label="Notes">
      <div dir="auto">
        <p class="section-label">Notes</p>
        <p class="muted-line">${escapeHtml(snapshot.notes)}</p>
      </div>
    </section>` : ''}

    ${brand.footerText ? `<p class="footer-note" dir="auto">${escapeHtml(brand.footerText)}</p>` : ''}
  </main>
</body>
</html>`;
}
