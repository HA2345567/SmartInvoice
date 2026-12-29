'use client';
import {documentCurrency} from '@/lib/document-currency';
import {getCurrencyDecimals} from '@/lib/money';
import {InvoiceTextarea} from './InvoiceTextarea';
import { InvoiceTotalsEditor, InvoiceSignature } from './InvoiceTotalsEditor';

import { useEffect,useRef, useState } from 'react';
import { ImagePlus, LayoutTemplate, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { InvoiceBusinessLogo } from './InvoiceBusinessLogo';
import { InvoiceDateField, InvoicePartyFields } from './InvoicePartyFields';
import { InvoicePaymentMenu } from './InvoicePaymentMenu';
import { InvoiceCurrencyMenu } from './InvoiceCurrencyMenu';
import { invoiceHeaderCover,invoiceCoverPosition } from '@/lib/invoice-header-cover';
import {RepositionableInvoiceCover} from './RepositionableInvoiceCover';
import {invoiceAppearancePreset} from '@/lib/invoice-appearance';

import { COMPANY_DESIGNS } from './invoice-designs';
export { MODERN_DESIGNS, INVOICE_DESIGN_NAMES } from './invoice-designs';

export interface ExtraField {
  id: string;
  label: string;
  value: string;
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface InvoiceData {
  invoiceNumber?: string;
  invoiceTitle?: string;
  invoiceTagline?: string;
  date?: string;
  dueDate?: string;
  companyName?: string;
  companyEmail?: string;
  companyAddress?: string;
  companyPhone?: string;
  companyWebsite?: string;
  companyGST?: string;
  companyLogo?: string;
  companyExtraFields?: ExtraField[];
  clientName?: string;
  clientEmail?: string;
  clientCompany?: string;
  clientAddress?: string;
  clientGST?: string;
  clientCurrency?: string;
  clientExtraFields?: ExtraField[];
  amountDecimals?: number;
  items?: InvoiceLineItem[];
  terms?: string;
  notes?: string;
  notesHeading?: string;
  paymentMethod?: string;
  paymentNotes?: string;
  showPaymentDetails?: boolean;
  midnightCover?: string;
  floralCover?: string;
  meadowCover?: string;
  landscapeCover?: string;
  taxRate?: number;
  discountRate?: number;
  shippingAmount?: number;
  withholdingRate?: number;
  showSignature?: boolean;
  signatureName?: string;
  [key: string]: unknown;
}

export interface UserProfile {
  id?: string;
  name?: string;
  email?: string;
  company?: string;
  businessLogo?: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  email?: string;
  company?: string;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  total: number;
}

const SYMBOL_TO_ISO: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₹': 'INR',
  '¥': 'JPY',
  'C$': 'CAD',
  'A$': 'AUD',
};

function formatCurrencyValue(amount: number, currencyInput: string, decimals: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const trimmed = (currencyInput || '$').trim();
  const iso = /^[A-Z]{3}$/.test(trimmed) ? trimmed : SYMBOL_TO_ISO[trimmed];
  const locale = iso === 'INR' ? 'en-IN' : 'en-US';
  if (iso) {
    try {
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: iso,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(safeAmount);
    } catch {
      // Fall through to symbol formatting
    }
  }
  const absFormatted = Math.abs(safeAmount).toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return safeAmount < 0 ? `-${trimmed}${absFormatted}` : `${trimmed}${absFormatted}`;
}

async function resizeCoverDataUrl(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Read failed'));
    reader.readAsDataURL(file);
  });
  const img = new Image();
  img.src = raw;
  await img.decode();
  const maxWidth = 2400;
  if (!img.naturalWidth || img.naturalWidth <= maxWidth) return raw;
  const scale = maxWidth / img.naturalWidth;
  const canvas = document.createElement('canvas');
  canvas.width = maxWidth;
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) return raw;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/webp', 0.95);
}

export function DesignedInvoiceCanvas({
  design,
  structure,
  data,
  set,
  user,
  clientSearch,
  onClientSearch,
  clients,
  totals,
  addItem,
  updateItem,
  removeItem,
  onCatalog,
}: {
  design: string;
  structure?: 'shared';
  data: InvoiceData;
  set: (key: string, value: unknown) => void;
  user: UserProfile | null;
  clientSearch: string;
  onClientSearch: (value: string) => void;
  clients: ClientRecord[];
  totals: InvoiceTotals;
  addItem: () => void;
  updateItem: (id: string, field: keyof InvoiceLineItem, value: string | number) => void;
  removeItem: (id: string) => void;
  onCatalog?: () => void;
  onTotals?: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const coverUploadRevision=useRef(0);
  useEffect(()=>{coverUploadRevision.current++;return()=>{coverUploadRevision.current++;};},[data.headerCover,data.headerCoverImage,data.documentTemplate]);
  const [error, setError] = useState('');
  const unified = structure === 'shared';
  const dark = unified || design === 'midnight';
  const editorial = !unified && design === 'editorial';
  const company = unified ? undefined : COMPANY_DESIGNS.find((preset) => preset.id === design);
  const coverKey = design === 'midnight' ? 'midnightCover' : design === 'floral' ? 'floralCover' : design === 'meadow' ? 'meadowCover' : 'landscapeCover';
  const decimals = [0, 2, 3].includes(Number(data.amountDecimals)) ? Number(data.amountDecimals) : getCurrencyDecimals(documentCurrency(data.clientCurrency));
  const money = (amount: number) => formatCurrencyValue(amount, data.clientCurrency ?? '$', decimals);
  const items = data.items || [];

  const field = (key: keyof InvoiceData, label: string, placeholder: string, fallback = '') => (
    <input
      aria-label={label}
      value={String(data[key] ?? fallback)}
      placeholder={placeholder}
      onChange={(e) => set(String(key), e.target.value)}
    />
  );

  async function uploadCover(file?: File) {
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Choose a PNG, JPG or WebP cover under 2 MB.');
      return;
    }
    const request=++coverUploadRevision.current;
    try {
      const resized = await resizeCoverDataUrl(file);
      if(request!==coverUploadRevision.current)return;
      set(coverKey, resized);
      set('headerCoverImage', resized);
      set('headerCover', 'custom');
      set('headerCoverPosition',50);
      set('pageBackground',`url(${resized})`);
    } catch {
      if(request===coverUploadRevision.current)setError('This image could not be opened. Choose another image.');
    }
  }

  const clientNameField = <input
    aria-label="Client name"
    list="design-invoice-clients"
    value={clientSearch}
    onChange={(event) => onClientSearch(event.target.value)}
    placeholder="Search or type customer name"
    className="design-contact-name"
  />;
  const clientBlock = dark ? (
    <InvoicePartyFields side="client" data={data} set={set} name={<>
      {clientNameField}
      <datalist id="design-invoice-clients">
        {(clients || []).map(client => <option key={client.id} value={client.name}>{client.company || client.email}</option>)}
      </datalist>
    </>} />
  ) : (
    <section className="design-contact">
      <p className="design-label">{editorial ? 'Invoice to' : 'Bill to'}</p>
      <input
        aria-label="Client name"
        list="design-invoice-clients"
        value={clientSearch}
        onChange={(e) => onClientSearch(e.target.value)}
        placeholder="Customer name"
        className="design-contact-name"
      />
      <datalist id="design-invoice-clients">
        {(clients || []).map((c) => (
          <option key={c.id} value={c.name}>
            {c.company || c.email}
          </option>
        ))}
      </datalist>
      {field('clientEmail', 'Client email', 'client@email.com')}
      {data.clientCompany !== undefined ? (
        field('clientCompany', 'Client company', 'Company')
      ) : (
        <button
          type="button"
          data-pdf-hide
          onClick={() => set('clientCompany', '')}
          className="mt-1 inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-zinc-700"
        >
          <Plus size={11} /> Add company
        </button>
      )}
      <InvoiceTextarea
        aria-label="Client address"
        rows={2}
        placeholder={'Street address\nCity, State, ZIP'}
        value={data.clientAddress ?? ''}
        onChange={(e) => set('clientAddress', e.target.value)}
      />
      {field('clientGST', 'Client tax ID', 'Tax ID / VAT')}
      {(data.clientExtraFields || []).map((extra) => (
        <p key={extra.id}>
          {extra.label}: {extra.value}
        </p>
      ))}
    </section>
  );

  const datesBlock = (
    <section className="design-dates">
      <InvoiceDateField label={dark ? 'Issue date' : 'Issued'} value={data.date ?? ''} onChange={(value) => set('date', value)} />
      <InvoiceDateField label={dark ? 'Due date' : 'Due'} value={data.dueDate ?? ''} onChange={(value) => set('dueDate', value)} />
      {dark && (data.supplyDate ? <InvoiceDateField label="Supply date" value={String(data.supplyDate)} onChange={value => set('supplyDate', value)} />
        : <button type="button" data-pdf-hide className="invoice-add-field" onClick={() => set('supplyDate', data.date || new Date().toLocaleDateString('en-CA'))}><Plus size={12} />Supply date</button>)}
    </section>
  );

  const businessBlock = dark ? (
    <InvoicePartyFields side="company" data={data} set={set} defaultEmail={user?.email ?? ''}
      name={<input aria-label="Business name" value={data.companyName ?? user?.company ?? user?.name ?? ''}
        onChange={event => set('companyName', event.target.value)} placeholder="Your business name" className="design-contact-name" />} />
  ) : (
    <section className="design-contact">
      <p className="design-label">From</p>
      <input
        aria-label="Business name"
        value={data.companyName ?? user?.company ?? user?.name ?? ''}
        onChange={(e) => set('companyName', e.target.value)}
        placeholder="Your business"
        className="design-contact-name"
      />
      <input
        aria-label="Business email"
        value={data.companyEmail ?? user?.email ?? ''}
        onChange={(e) => set('companyEmail', e.target.value)}
        placeholder="email@company.com"
      />
      <InvoiceTextarea
        aria-label="Business address"
        rows={3}
        value={data.companyAddress ?? ''}
        onChange={(e) => set('companyAddress', e.target.value)}
        placeholder={'Street address\nCity, State, ZIP\nCountry'}
      />
      {field('companyPhone', 'Business phone', 'Phone')}
      {field('companyWebsite', 'Business website', 'Website')}
      {field('companyGST', 'Business tax ID', 'Tax ID / VAT')}
      {(data.companyExtraFields || []).map((extra) => (
        <p key={extra.id}>
          {extra.label}: {extra.value}
        </p>
      ))}
    </section>
  );

  const coverValue = String(data.headerCover === 'custom' ? data.headerCoverImage||'' : data[coverKey]||'');
  const customCover = coverValue.startsWith('data:') ? coverValue : undefined;

  const paymentSection = data.showPaymentDetails !== false && (
    <section className="design-payment-section">
      <h3 className="design-label">Payment details</h3>
      <div className="flex flex-wrap items-center gap-3">
        <InvoicePaymentMenu value={data.paymentMethod ?? 'Bank Transfer'} onChange={(value) => set('paymentMethod', value)} />
        <span className="h-3.5 w-px bg-zinc-200" aria-hidden="true" data-pdf-hide />
        <InvoiceCurrencyMenu value={documentCurrency(data.clientCurrency) || 'USD'} onChange={(code) => set('clientCurrency', code)} />
      </div>
      <InvoiceTextarea
        aria-label="Payment notes"
        rows={3}
        value={data.paymentNotes ?? ''}
        onChange={(e) => set('paymentNotes', e.target.value)}
        placeholder="Bank, account and transfer details"
      />
    </section>
  );

  const notesSection = (
    <section className="design-notes-section">
      <input
        aria-label="Notes heading"
        className="design-label"
        value={data.notesHeading ?? 'NOTES'}
        onChange={(e) => set('notesHeading', e.target.value)}
      />
      <InvoiceTextarea
        aria-label="Invoice notes"
        rows={2}
        value={data.notes ?? ''}
        onChange={(e) => set('notes', e.target.value)}
        placeholder="Thank you for your business!"
      />
    </section>
  );

  const isShopify = !unified && design === 'shopify';

  const resolvedCover = invoiceHeaderCover({ ...data, documentTemplate: design });

  return (
    <div className={`designed-invoice design-${unified?'midnight':design} design-theme-${design}${company ? ' company-invoice' : ''}`}>
      {resolvedCover && (
        <RepositionableInvoiceCover source={resolvedCover} position={invoiceCoverPosition(data)} onChange={value=>set('headerCoverPosition',value)}>
          <button type="button" data-pdf-hide onClick={() => fileInput.current?.click()}>
            <ImagePlus size={14} />
            Change cover
          </button>
          {customCover && (
            <button
              type="button"
              data-pdf-hide
              onClick={() => { const preset=invoiceAppearancePreset(design);set(coverKey, '');set('headerCoverImage',preset.headerCoverImage);set('headerCover',preset.headerCover);set('headerCoverPosition',preset.headerCoverPosition);const source=invoiceHeaderCover(preset);if(source)set('pageBackground',`url(${source})`); }}
              style={{ right: '116px' }}
              aria-label="Reset cover"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          )}
          <input
            ref={fileInput}
            aria-label="Upload invoice cover"
            className="sr-only"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              void uploadCover(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </RepositionableInvoiceCover>
      )}
      {error && (
        <p role="alert" data-pdf-hide className="design-upload-error">
          {error}
        </p>
      )}
      <div className="design-document-body">
        {editorial && (
          <div className="editorial-recipient">
            {clientBlock}
            <div className="editorial-meta">
              <label>
                Invoice No.{field('invoiceNumber', 'Invoice number', 'INV-0001')}
              </label>
              {datesBlock}
            </div>
          </div>
        )}
        <div className="design-header-group"><header className="design-heading">
          <InvoiceBusinessLogo
            value={data.companyLogo ?? ''}
            onChange={(logo) => set('companyLogo', logo)}
            userId={user?.id}
            accountLogo={user?.businessLogo}
            initial={(data.companyName || user?.company || user?.name || 'S').charAt(0)}
            showInitial={dark}
          />
          {!editorial && field('invoiceNumber', 'Invoice number', 'INV-0001')}
        </header>
        <InvoiceTextarea
          aria-label="Document title"
          rows={1}
          value={data.invoiceTitle ?? 'INVOICE'}
          onChange={(e) => set('invoiceTitle', e.target.value)}
          className="design-title"
        />
        {unified && data.invoiceTagline && <InvoiceTextarea aria-label="Invoice tagline" rows={1} value={data.invoiceTagline} onChange={event=>set('invoiceTagline',event.target.value)} />}
        </div>
        {company && ['stripe', 'google', 'shopify'].includes(design) && (
          <section className="company-invoice-summary">
            <span className="design-label">Invoice total</span>
            <strong>{money(totals.total)}</strong>
            <span className="company-summary-reference">{data.invoiceNumber || 'Draft invoice'}</span>
          </section>
        )}
        {editorial ? (
          <div className="editorial-info">
            <section>
              <input
                aria-label="Invoice tagline"
                value={data.invoiceTagline ?? ''}
                onChange={(e) => set('invoiceTagline', e.target.value)}
                placeholder="Thoughtful work. Clear details."
              />
              <h3 className="design-label">Terms &amp; conditions</h3>
              <InvoiceTextarea
                aria-label="Terms and conditions"
                rows={5}
                value={data.terms ?? ''}
                onChange={(e) => set('terms', e.target.value)}
                placeholder="Add payment terms and conditions"
              />
            </section>
            <aside>
              <h3 className="design-label">Find us for more information</h3>
              {businessBlock}
            </aside>
          </div>
        ) : (
          <div className="design-parties">
            {businessBlock}
            {clientBlock}
            {datesBlock}
          </div>
        )}
      </div>
      <div className="design-financials">
        <div className="design-item-scroll">
          <table className="design-items">
            <thead>
              <tr>
                <th>{editorial ? 'ITEM DESCRIPTION' : 'DESCRIPTION'}</th>
                <th>QTY</th>
                <th>{editorial ? 'UNIT PRICE' : dark ? 'PRICE' : 'RATE'}</th>
                <th>AMOUNT</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => {
                const qty = Math.max(0, Number(item.quantity || 0));
                const rate = Math.max(0, Number(item.rate || 0));
                  const rowAmount = item.amount;
                return (
                  <tr key={item.id}>
                    <td>
                      <InvoiceTextarea
                        aria-label={`Item ${index + 1} description`}
                        rows={1}
                        value={item.description ?? ''}
                        onChange={(e) => updateItem(item.id, 'description', e.target.value)}
                        placeholder="Describe your service"
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`Item ${index + 1} quantity`}
                        type="number"
                        min="0"
                        step="0.01"
                        value={qty}
                        onChange={(e) => updateItem(item.id, 'quantity', Math.max(0, Number(e.target.value) || 0))}
                      />
                    </td>
                    <td>
                      <input
                        aria-label={`Item ${index + 1} price`}
                        type="number"
                        min="0"
                        step="0.01"
                        value={rate || ''}
                        placeholder="0.00"
                        onChange={(e) => updateItem(item.id, 'rate', Math.max(0, Number(e.target.value) || 0))}
                      />
                    </td>
                    <td>
                      <span>{money(rowAmount)}</span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          data-pdf-hide
                          aria-label={`Remove line item ${index + 1}`}
                          onClick={() => removeItem(item.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="invoice-line-actions" data-pdf-hide><button type="button" className="design-add-line" onClick={addItem}>
          <Plus size={12} />
          Add line item
        </button>{onCatalog&&<button type="button" className="design-add-line" onClick={onCatalog}><LayoutTemplate size={12}/>From catalog</button>}</div>
        {isShopify && (
          <div className="design-totals">
            <InvoiceTotalsEditor data={data} set={set} totals={totals} />
          </div>
        )}
      </div>
      {!isShopify ? (
        <div className="design-modern-bottom">
          <footer className="design-document-footer">
            {paymentSection}
          </footer>
          <div className="design-summary-right">
            <div className="design-totals">
              <InvoiceTotalsEditor data={data} set={set} totals={totals} />
            </div>
            <div className="design-signature">
              <InvoiceSignature data={data} set={set} />
            </div>
          </div>
          <div className="design-modern-notes">
            {notesSection}
            {unified && <section className="design-terms-section"><h3 className="design-label">Terms &amp; conditions</h3><InvoiceTextarea aria-label="Terms and conditions" rows={2} value={data.terms??''} onChange={event=>set('terms',event.target.value)} placeholder="Add payment terms and conditions" /></section>}
          </div>
        </div>
      ) : (
        <>
          <div className="design-signature">
            <InvoiceSignature data={data} set={set} />
          </div>
          <footer className="design-document-footer">
            {paymentSection}
            {notesSection}
          </footer>
        </>
      )}
    </div>
  );
}
