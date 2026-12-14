'use client';
import { InvoiceTotalsEditor, InvoiceSignature } from './InvoiceTotalsEditor';
import './invoice-workspace.css';
import { DesignedInvoiceCanvas, MODERN_DESIGNS, INVOICE_DESIGN_NAMES } from './DesignedInvoiceCanvas';
import { ClassicInvoiceCanvas } from './ClassicInvoiceCanvas';
import { InvoicePartyFields, InvoiceDateField } from './InvoicePartyFields';
import { InvoiceBusinessLogo } from './InvoiceBusinessLogo';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Download, Eye, LayoutTemplate, MoreHorizontal, Palette, Plus, Send, Settings2, Trash2 } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { InvoiceEditorPanel, InvoicePaymentMenu, type InvoicePanel } from './InvoiceEditorPanel';
import { Button } from '@/components/ui/button';
import { InvoiceSidebarCards } from './InvoiceSidebarCards';
import { AdditionalInfoCard } from './AdditionalInfoCard';
import { SpecializedFields } from './SpecializedFields';
import { LogoMarkOnly } from '@/components/Logo';
import type { InvoiceItem } from '@/types/invoice';

const fieldClass = 'w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[13px] text-zinc-900 outline-none transition placeholder:text-zinc-400 hover:border-zinc-200 focus:border-zinc-300 focus:bg-white';
const smallFieldClass = `${fieldClass} text-[12px]`;
const documentLabels: Record<string, string> = {
  sales: 'Invoice', proforma: 'Proforma invoice', interim: 'Interim invoice', final: 'Final invoice',
  recurring: 'Recurring invoice', 'credit-note': 'Credit note', 'past-due': 'Past due invoice',
  commercial: 'Commercial invoice', tax: 'Tax invoice', timesheet: 'Timesheet invoice',
  retainer: 'Retainer invoice', expense: 'Expense report',
};

type Props = {
  invoiceData: any;
  setInvoiceData: (update: any) => void;
  clients: any[];
  selectClient: (client: any) => void;
  clientSearch: string;
  handleClientSearch: (value: string) => void;
  addItem: () => void;
  updateItem: (id: string, field: keyof InvoiceItem, value: string | number) => void;
  removeItem: (id: string) => void;
  totals: { subtotal: number; discountAmount: number; taxAmount: number; total: number };
  themeSchemes: Record<string, any>;
  user: any;
  readOnly?: boolean;
  loading: boolean;
  previewLoading: boolean;
  handleSave: (status?: 'draft' | 'sent') => void;
  handleSimplePDF: () => void;
  handlePreview: () => void;
  handlePreviewInModal: () => void;
  openTemplates: () => void;
};

export function RuneyInvoiceWorkspace(props: Props) {
  const {
    invoiceData, setInvoiceData, clients, selectClient, clientSearch, handleClientSearch,
    addItem, updateItem, removeItem, totals, themeSchemes, user, readOnly, loading, previewLoading,
    handleSave, handleSimplePDF, handlePreview, handlePreviewInModal, openTemplates,
  } = props;
  const [toolbarHost, setToolbarHost] = useState<HTMLElement | null>(null);
  useEffect(() => { setToolbarHost(document.getElementById('invoice-toolbar-host')); }, []);
  useEffect(() => {
    const paper = document.querySelector<HTMLElement>('[data-invoice-paper]');
    if (!paper) return;
    const resize = () => paper.querySelectorAll<HTMLTextAreaElement>('textarea').forEach(field => {
      field.style.height = 'auto';
      field.style.height = field.scrollHeight + 'px';
      field.style.overflowY = 'hidden';
    });
    resize();
    let lastWidth = paper.clientWidth;
    const observer = new ResizeObserver(() => { if (paper.clientWidth !== lastWidth) { lastWidth = paper.clientWidth; resize(); } });
    observer.observe(paper);
    return () => observer.disconnect();
  }, [invoiceData]);
  const [panel, setPanel] = useState<InvoicePanel>(null);
  const [showWelcome, setShowWelcome] = useState(false);
  const currency = invoiceData.clientCurrency || '$';
  const title = documentLabels[invoiceData.invoiceType] || String(invoiceData.invoiceType || 'sales').replace(/-/g, ' ');
  const decimals = [0, 2, 3].includes(Number(invoiceData.amountDecimals)) ? Number(invoiceData.amountDecimals) : 2;
  const money = (value: number) => `${currency}${/^[A-Z]{3}$/.test(currency) ? ' ' : ''}${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  const set = (key: string, value: any) => setInvoiceData((current: any) => ({ ...current, [key]: value }));

  return <div className="invoice-workspace min-h-[calc(100vh-3.5rem)] bg-[#08090a] pb-24 text-zinc-100">
    {toolbarHost ? createPortal(<header className="invoice-editor-toolbar">
      <div className="mx-auto flex min-h-[62px] max-w-[1480px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Link href={user ? '/dashboard' : '/'} aria-label={user ? 'Back to dashboard' : 'Back to home'} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:bg-zinc-800"><ArrowLeft className="h-4 w-4" /></Link>
          <div className="hidden h-8 w-px bg-zinc-800 sm:block" />
          <label className="flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 hover:bg-zinc-900"><select aria-label="Document type" value={invoiceData.invoiceType} onChange={(e) => { set('invoiceType', e.target.value); sessionStorage.setItem('invoiceType', e.target.value); }} className="max-w-[118px] cursor-pointer appearance-none bg-transparent text-[11px] font-semibold uppercase tracking-wide text-zinc-200 outline-none sm:max-w-none"><option value="sales">Invoice</option><option value="proforma">Proforma</option><option value="interim">Interim</option><option value="final">Final</option><option value="recurring">Recurring</option><option value="credit-note">Credit note</option><option value="past-due">Past due</option><option value="commercial">Commercial</option><option value="tax">Tax invoice</option><option value="timesheet">Timesheet</option><option value="retainer">Retainer</option><option value="expense">Expense report</option></select><ChevronDown className="h-3 w-3 shrink-0 text-zinc-500" /></label>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setPanel(panel === 'templates' ? null : 'templates')} aria-pressed={panel === 'templates'} aria-label="Invoice templates" title="Templates" className="invoice-toolbar-icon"><LayoutTemplate className="h-3.5 w-3.5" /></button>
          <button onClick={() => setPanel(panel === 'appearance' ? null : 'appearance')} aria-pressed={panel === 'appearance'} aria-label="Customize invoice" title="Customize" className="invoice-toolbar-icon"><Palette className="h-3.5 w-3.5" /></button>
          <button onClick={() => setPanel(panel === 'settings' ? null : 'settings')} aria-pressed={panel === 'settings'} aria-label="Invoice settings" title="Settings" className="invoice-toolbar-icon"><Settings2 className="h-3.5 w-3.5" /></button>
          <div className="mx-0.5 h-5 w-px bg-zinc-800" />
          {user ? <>
            <div className="flex h-9 items-center rounded-full border border-zinc-800"><button onClick={() => handleSave('draft')} disabled={loading||readOnly} className="px-4 text-xs font-semibold text-zinc-200 disabled:opacity-50">Save</button><DropdownMenu><DropdownMenuTrigger asChild><button disabled={loading||readOnly} aria-label="Save options" className="h-9 border-l border-zinc-800 px-2 text-zinc-400"><ChevronDown className="h-3.5 w-3.5" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="border-zinc-800 bg-[#181b1f] text-zinc-200"><DropdownMenuItem onSelect={() => setPanel('save-template')}>Save as template</DropdownMenuItem><DropdownMenuItem disabled={previewLoading} onSelect={handlePreview}>Preview invoice</DropdownMenuItem><DropdownMenuItem disabled={previewLoading} onSelect={handleSimplePDF}>Download PDF</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
            <Button onClick={() => handleSave('sent')} disabled={loading||readOnly} size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 hover:bg-white"><span>{loading ? 'Sending…' : 'Send invoice'}</span><Send className="h-3.5 w-3.5" /></Button>
          </> : <Button onClick={handleSimplePDF} disabled={loading || previewLoading} size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 hover:bg-white"><Download className="h-3.5 w-3.5" />Download PDF</Button>}
        </div>
      </div>
    </header>, toolbarHost) : <div className="h-14"/>}

    {showWelcome && <div className="mx-auto mt-3 flex max-w-[860px] items-center justify-between gap-4 rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-4 py-2.5 text-xs text-zinc-400 sm:mt-4"><p>Make it yours — choose a design, adjust your items, then send your client a link to view and pay.</p><button onClick={() => setShowWelcome(false)} aria-label="Dismiss invoice guide" className="shrink-0 text-zinc-500 hover:text-zinc-200"><span aria-hidden="true">×</span></button></div>}

    <main className="mx-auto mt-4 w-full max-w-[760px] px-0 sm:mt-7 relative">
      <div className="invoice-template-toolbar">
        <button type="button" onClick={() => setPanel('templates')} className="invoice-template-switcher" aria-label={`Change invoice template, current template ${INVOICE_DESIGN_NAMES[invoiceData.documentTemplate || 'modern'] || 'Modern'}`}>
          <LayoutTemplate size={14} aria-hidden="true" />
          <span className="invoice-template-name">{INVOICE_DESIGN_NAMES[invoiceData.documentTemplate || 'modern'] || 'Modern'}</span>
          <span className="invoice-template-change">Change template</span>
          <ChevronDown size={13} aria-hidden="true" />
        </button>
      </div>
      <article data-template={invoiceData.documentTemplate || 'modern'} data-invoice-paper data-layout={invoiceData.documentLayout || 'Left Aligned'} style={{ colorScheme: 'light', backgroundColor: invoiceData.documentTemplate === 'classic' ? '#ffffff' : invoiceData.paperColor || '#ffffff', fontFamily: invoiceData.documentTemplate === 'classic' ? 'Arial, sans-serif' : invoiceData.documentFont || 'Poppins', '--invoice-ink': invoiceData.inkColor || '#111827' } as React.CSSProperties} className="min-h-[900px] overflow-hidden rounded-xl bg-white text-zinc-900 shadow-[0_12px_40px_rgba(0,0,0,.12)] sm:rounded-2xl">
        {MODERN_DESIGNS.includes(invoiceData.documentTemplate) ? <DesignedInvoiceCanvas design={invoiceData.documentTemplate} data={invoiceData} set={set} user={user} clientSearch={clientSearch} clients={clients} onClientSearch={value=>{handleClientSearch(value);const client=clients.find(item=>item.name===value);if(client)selectClient(client);}} totals={totals} addItem={addItem} updateItem={updateItem} removeItem={removeItem} onTotals={()=>setPanel('totals')}/> : invoiceData.documentTemplate === 'classic' ? <ClassicInvoiceCanvas data={invoiceData} set={set} user={user} clientSearch={clientSearch} onClientSearch={handleClientSearch} totals={totals} addItem={addItem} updateItem={updateItem} removeItem={removeItem} onTotals={() => setPanel('totals')} /> : <div className="invoice-paper-content">
          <div data-invoice-heading className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <input value={invoiceData.invoiceTitle || title.toUpperCase()} onChange={(e) => set('invoiceTitle', e.target.value)} aria-label="Document title" className="w-full bg-transparent text-2xl font-semibold uppercase leading-none tracking-[-.045em] text-zinc-950 outline-none placeholder:text-zinc-300 sm:text-2xl" />
              <div className="mt-2 flex items-center gap-1.5 text-xs text-zinc-500"><span>#</span><input aria-label="Invoice number" value={invoiceData.invoiceNumber || ''} onChange={(e) => set('invoiceNumber', e.target.value)} placeholder="INV-0001" className="max-w-[180px] bg-transparent font-semibold tracking-wide text-zinc-700 outline-none placeholder:text-zinc-400" /></div>
            </div>
            <InvoiceBusinessLogo value={invoiceData.companyLogo || ''} onChange={logo => set('companyLogo', logo)} userId={user?.id} accountLogo={user?.businessLogo} initial={(invoiceData.companyName || user?.name || 'B').charAt(0)} />
          </div>

          <div className="invoice-parties">
            <InvoicePartyFields side="company" data={invoiceData} set={set} defaultEmail={user?.email || ''} name={<input aria-label="Business name" value={invoiceData.companyName || user?.company || user?.name || ''} onChange={e => set('companyName', e.target.value)} placeholder="Your business name" className="invoice-party-name" />} />
            <InvoicePartyFields side="client" data={invoiceData} set={set} name={<div className="relative"><input aria-label="Client name" value={clientSearch} onChange={(e) => handleClientSearch(e.target.value)} placeholder="Search or type customer name" className={`${fieldClass} text-sm font-semibold`} />{clientSearch && clients.some((client) => `${client.name} ${client.company || ''} ${client.email || ''}`.toLowerCase().includes(clientSearch.toLowerCase())) && <div data-invoice-ui className="absolute left-0 right-0 top-full z-20 max-h-40 overflow-y-auto rounded-b-lg border border-zinc-200 bg-white shadow-lg">{clients.filter((client) => `${client.name} ${client.company || ''} ${client.email || ''}`.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 5).map((client) => <button key={client.id} type="button" onClick={() => { selectClient(client); handleClientSearch(client.name); }} className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-zinc-50"><span className="text-xs font-medium text-zinc-800">{client.company || client.name}</span><span className="text-[10px] text-zinc-500">{client.email}</span></button>)}</div>}</div>} />
            <section className="invoice-dates">
              <InvoiceDateField label="Issue date" value={invoiceData.date || ''} onChange={value => set('date', value)} />
              <InvoiceDateField label="Due date" value={invoiceData.dueDate || ''} onChange={value => set('dueDate', value)} />
              {invoiceData.supplyDate ? <InvoiceDateField label="Supply date" value={invoiceData.supplyDate} onChange={value => set('supplyDate', value)} /> : <button type="button" onClick={() => { const today = new Date(); set('supplyDate', [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-')); }} className="invoice-add-field"><Plus size={12} />Supply Date</button>}
            </section>
          </div>

          <div className="mt-8 border-t border-zinc-300 sm:mt-10" />
          <section className="mt-5">
            <div className="grid grid-cols-[minmax(0,1fr)_54px_84px_88px] gap-2 border-b border-zinc-800 bg-zinc-100 px-2 py-2 text-[9px] font-semibold uppercase tracking-wide text-zinc-600 sm:grid-cols-[minmax(0,1fr)_74px_115px_125px] sm:px-3"><span>Description</span><span className="text-right">Qty</span><span className="text-right">Price</span><span className="text-right">Amount</span></div>
            <div>{invoiceData.items.map((item: any, index: number) => <div key={item.id} className="group grid grid-cols-[minmax(0,1fr)_54px_84px_88px] gap-2 border-b border-zinc-200 px-2 py-3 sm:grid-cols-[minmax(0,1fr)_74px_115px_125px] sm:px-3"><div className="min-w-0"><textarea aria-label={`Item ${index + 1} description`} value={item.description || ''} onChange={(e) => updateItem(item.id, 'description', e.target.value)} placeholder="Describe the work or product" rows={1} className="w-full resize-none bg-transparent text-[12px] text-zinc-800 outline-none placeholder:text-zinc-400 focus:placeholder:text-zinc-300" /><button type="button" onClick={() => setPanel('details')} className="mt-1 hidden text-[10px] text-zinc-400 hover:text-zinc-700 group-focus-within:block">Add item details</button></div><input aria-label={`Item ${index + 1} quantity`} type="number" min="0" step="0.01" value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))} className="h-7 w-full bg-transparent text-right text-xs text-zinc-700 outline-none" /><input aria-label={`Item ${index + 1} price`} type="number" min="0" step="0.01" value={item.rate || ''} onChange={(e) => updateItem(item.id, 'rate', Number(e.target.value))} placeholder="0.00" className="h-7 w-full bg-transparent text-right text-xs text-zinc-700 outline-none placeholder:text-zinc-400" /><div className="flex items-center justify-end gap-1 text-right text-xs font-medium tabular-nums text-zinc-800"><span className="truncate">{money(Number(item.amount || 0))}</span>{invoiceData.items.length > 1 && <button type="button" aria-label={`Remove line item ${index + 1}`} onClick={() => removeItem(item.id)} className="hidden text-zinc-400 hover:text-red-600 group-hover:inline-flex"><Trash2 className="h-3 w-3" /></button>}</div></div>)}</div>
            <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={addItem} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"><Plus className="h-3.5 w-3.5" /> Add line item</button><button type="button" onClick={() => setPanel('settings')} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"><LayoutTemplate className="h-3.5 w-3.5" /> From catalog</button></div>
          </section>

          <div className="mt-6 grid gap-8 sm:grid-cols-[1fr_260px] sm:gap-12">
            <section className={invoiceData.showPaymentDetails === false ? "invisible" : ""}><p className="text-[9px] font-semibold uppercase tracking-[.16em] text-zinc-400">Payment details</p><div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500"><span>Payment method</span><InvoicePaymentMenu value={invoiceData.paymentMethod || 'Bank Transfer'} onChange={value => set('paymentMethod', value)} /></div><label className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500"><span>Currency</span><select aria-label="Invoice currency" value={currency} onChange={(e) => set('clientCurrency', e.target.value)} className="max-w-[180px] bg-transparent text-[11px] font-medium text-zinc-700 outline-none"><option value="$">USD ($)</option><option value="€">EUR (€)</option><option value="£">GBP (£)</option><option value="₹">INR (₹)</option><option value="¥">JPY (¥)</option><option value="C$">CAD (C$)</option><option value="A$">AUD (A$)</option></select></label><input aria-label="Payment link" value={invoiceData.paymentLink || ''} onChange={(e) => set('paymentLink', e.target.value)} placeholder="Add a payment link" className={`${smallFieldClass} mt-1 max-w-[280px]`} /><textarea aria-label="Payment notes" value={invoiceData.paymentNotes || ''} onChange={(e) => set('paymentNotes', e.target.value)} placeholder="Bank or transfer details" rows={3} className={`${smallFieldClass} mt-1 max-w-[330px] resize-none`} /></section>
            <InvoiceTotalsEditor data={invoiceData} set={set} totals={totals}/>
          </div>

          <InvoiceSignature data={invoiceData} set={set}/>
          <section className="mt-10 max-w-xl"><input aria-label="Notes heading" value={invoiceData.notesHeading || 'Notes'} onChange={(e) => set('notesHeading', e.target.value)} className="mb-1.5 w-full bg-transparent text-[9px] font-semibold uppercase tracking-[.16em] text-zinc-400 outline-none" /><textarea aria-label="Invoice notes" value={invoiceData.notes || ''} onChange={(e) => set('notes', e.target.value)} placeholder="Add a note for your client" rows={3} className="w-full resize-y bg-transparent text-[11px] leading-5 text-zinc-500 outline-none placeholder:text-zinc-400" /></section>
        </div>}
      </article>
      <p className="py-4 text-center text-[10px] text-zinc-600">SmartInvoice · {invoiceData.invoiceNumber || 'New document'} · Secure client sharing</p>
    </main>

    <div className="invoice-action-dock" role="region" aria-label="Invoice actions">
      <div className="invoice-action-summary">
        <span className="invoice-action-brand" aria-hidden="true"><LogoMarkOnly size={17} tone="dark" /></span>
        <div className="invoice-action-document">
          <span className="invoice-action-title">{invoiceData.clientName || 'New invoice'}</span>
          <span className="invoice-action-reference"><span className="invoice-action-status" />{invoiceData.invoiceNumber || 'Draft'} · {loading ? 'Saving…' : 'Draft'}</span>
        </div>
      </div>
      <div className="invoice-action-total"><span>Invoice total</span><strong>{money(totals.total)}</strong></div>
      <div className="invoice-action-buttons">
        {user && <button type="button" onClick={handleSimplePDF} disabled={previewLoading} aria-label={previewLoading ? 'Preparing PDF' : 'Download invoice PDF'} title={previewLoading ? 'Preparing PDF…' : 'Download PDF'} className="invoice-action-secondary"><Download aria-hidden="true" /><span>{previewLoading ? 'Preparing…' : 'Download PDF'}</span></button>}
        <button type="button" onClick={() => setPanel('settings')} aria-label="Customize invoice" title="Customize invoice" className="invoice-action-secondary invoice-action-customize"><MoreHorizontal aria-hidden="true" /><span>More</span></button>
        {user ? <button type="button" onClick={() => handleSave('sent')} disabled={loading || readOnly} aria-label={loading ? 'Sending invoice' : 'Send invoice'} className="invoice-action-primary"><Send aria-hidden="true" /><span>{loading ? 'Sending…' : 'Send'}</span></button> : <button type="button" onClick={handleSimplePDF} disabled={previewLoading} aria-label={previewLoading ? 'Preparing PDF' : 'Download invoice PDF'} className="invoice-action-primary"><Download aria-hidden="true" /><span>{previewLoading ? 'Preparing…' : 'Download PDF'}</span></button>}
      </div>
    </div>

    <InvoiceEditorPanel panel={panel} onClose={() => setPanel(null)} onPanelChange={setPanel} data={invoiceData} set={set} userId={user?.id}
      totals={<InvoiceSidebarCards invoiceData={invoiceData} setInvoiceData={setInvoiceData} totals={totals} handlePreviewInModal={handlePreviewInModal} handlePreview={handlePreview} loading={loading} previewLoading={previewLoading} />}
      details={<div className="space-y-4"><SpecializedFields invoiceType={invoiceData.invoiceType} invoiceData={invoiceData} setInvoiceData={setInvoiceData} /><AdditionalInfoCard invoiceData={invoiceData} setInvoiceData={setInvoiceData} /></div>} />
  </div>;
}
