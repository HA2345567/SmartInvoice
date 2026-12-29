'use client';
import {isInvoiceDesign} from '@/lib/invoice-appearance';
import {getCurrencyDecimals} from '@/lib/money';
import { InvoiceTotalsEditor, InvoiceSignature } from './InvoiceTotalsEditor';
import './invoice-workspace.css';
import { DesignedInvoiceCanvas, MODERN_DESIGNS } from './DesignedInvoiceCanvas';
import { ClassicInvoiceCanvas } from './ClassicInvoiceCanvas';
import { InvoicePartyFields, InvoiceDateField } from './InvoicePartyFields';
import { InvoiceBusinessLogo } from './InvoiceBusinessLogo';
import { InvoiceHeaderCover } from './InvoiceHeaderCover';
import {invoiceHeaderCover} from '@/lib/invoice-header-cover';
import './invoice-reference-page.css';
import {InvoiceWorkspaceBackground} from './InvoiceWorkspaceBackground';
import {invoiceFontFamily} from '@/lib/invoice-customize-config';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { ArrowLeft, ChevronDown, Download, Eye, LayoutTemplate, MoreHorizontal, Palette, Plus, Send, Settings2, Trash2, Type, Quote } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { InvoiceEditorPanel, InvoicePaymentMenu, type InvoicePanel } from './InvoiceEditorPanel';
import { Button } from '@/components/ui/button';
import { InvoiceSidebarCards } from './InvoiceSidebarCards';
import { AdditionalInfoCard } from './AdditionalInfoCard';
import { SpecializedFields } from './SpecializedFields';
import { LogoMarkOnly } from '@/components/Logo';
import type { InvoiceItem } from '@/types/invoice';
import { documentCurrency } from '@/lib/document-currency';
import {INVOICE_DESIGN_NAMES} from './invoice-designs';
import {EDITOR_DOCUMENT_KINDS, editorDocumentTitle, editorDocumentWorkspace, type EditorDocumentKind} from '@/lib/invoice-document-kind';

const fieldClass = 'w-full rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[13px] text-zinc-900 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background transition placeholder:text-zinc-400 hover:border-zinc-200 focus:border-zinc-300 focus:bg-white';
const smallFieldClass = `${fieldClass} text-[12px]`;
const documentLabels: Record<string, string> = {
  sales: 'Invoice', proforma: 'Proforma invoice', interim: 'Interim invoice', final: 'Final invoice',
  recurring: 'Recurring invoice', 'credit-note': 'Credit note', 'past-due': 'Past due invoice',
  commercial: 'Commercial invoice', tax: 'Tax invoice', timesheet: 'Timesheet invoice',
  retainer: 'Retainer invoice', expense: 'Expense report',
};

type Props = {
  documentKind: EditorDocumentKind;
  onDocumentKindChange: (kind: EditorDocumentKind) => void;
  saveDocumentDraft: () => void;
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
    documentKind, onDocumentKindChange, saveDocumentDraft,
    invoiceData, setInvoiceData, clients, selectClient, clientSearch, handleClientSearch,
    addItem, updateItem, removeItem, totals, themeSchemes, user, readOnly, loading, previewLoading,
    handleSave, handleSimplePDF, handlePreview, handlePreviewInModal, openTemplates,
  } = props;
  const [toolbarHost, setToolbarHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const syncHost = () => {
      const next = document.getElementById('invoice-toolbar-host');
      setToolbarHost(current => current === next ? current : next);
    };
    syncHost();
    const observer = new MutationObserver(syncHost);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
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
  const [editingTitle, setEditingTitle] = useState(false);
  const [clientSuggestionsOpen, setClientSuggestionsOpen] = useState(false);
  const currency = documentCurrency(invoiceData.clientCurrency);
  const title = documentLabels[invoiceData.invoiceType] || String(invoiceData.invoiceType || 'sales').replace(/-/g, ' ');
  const decimals = [0, 2, 3].includes(Number(invoiceData.amountDecimals)) ? Number(invoiceData.amountDecimals) : getCurrencyDecimals(currency);
  const money = (value:number) => new Intl.NumberFormat('en-US',{style:'currency',currency,minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(Number(value||0));
  const set = (key: string, value: any) => setInvoiceData((current: any) => ({ ...current, [key]: value }));

  return <div data-panel-open={Boolean(panel)} className="invoice-workspace min-h-[calc(100vh-3.5rem)] pb-24 text-zinc-100">
    <InvoiceWorkspaceBackground data={invoiceData}/>
    {toolbarHost ? createPortal(<header className="invoice-editor-toolbar">
      <div className="mx-auto flex min-h-[62px] max-w-[1480px] flex-wrap items-center justify-between gap-2 px-3 py-2 sm:px-5">
        <div className="flex min-w-0 items-center gap-2">
          <Link href={user ? '/dashboard' : '/'} aria-label={user ? 'Back to dashboard' : 'Back to home'} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:bg-zinc-800"><ArrowLeft className="h-4 w-4" /></Link>
          <div className="hidden h-8 w-px bg-zinc-800 sm:block" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild><button type="button" aria-label="Document type and title" className="flex items-center gap-1.5 rounded-full border border-zinc-800 px-3 py-2 text-[13px] font-medium text-zinc-200 hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2">
              {editorDocumentTitle(documentKind)} <ChevronDown size={13}/>
            </button></DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="border-zinc-800 bg-[#181b1f] text-zinc-200">
              {EDITOR_DOCUMENT_KINDS.map(kind=><DropdownMenuItem key={kind} onSelect={()=>{onDocumentKindChange(kind);setEditingTitle(false);}}>
                {editorDocumentTitle(kind)} {documentKind===kind&&<span className="ml-auto pl-4" aria-label="Selected">✓</span>}
              </DropdownMenuItem>)}
              <DropdownMenuItem onSelect={()=>setEditingTitle(true)}>Edit document title</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <button type="button" onClick={() => setPanel(panel === 'templates' ? null : 'templates')} aria-pressed={panel === 'templates'} aria-label="Invoice templates" title="Choose invoice design" className="invoice-design-trigger"><LayoutTemplate size={14}/><span>Design</span><small>{INVOICE_DESIGN_NAMES[invoiceData.documentTemplate]||'Custom'}</small><ChevronDown size={13}/></button>
        </div>
        <div className="flex items-center gap-1.5">
          <button onClick={() => setPanel(panel === 'appearance' ? null : 'appearance')} aria-pressed={panel === 'appearance'} aria-label="Customize invoice" title="Customize" className="invoice-toolbar-icon"><Palette className="h-3.5 w-3.5" /></button>
          <button onClick={() => setPanel(panel === 'settings' ? null : 'settings')} aria-pressed={panel === 'settings'} aria-label="Invoice settings" title="Settings" className="invoice-toolbar-icon"><Settings2 className="h-3.5 w-3.5" /></button>
          <button onClick={handlePreview} disabled={previewLoading} aria-label="Preview invoice PDF" title="Preview and print" className="invoice-toolbar-icon"><Eye className="h-3.5 w-3.5"/></button><div className="mx-0.5 h-5 w-px bg-zinc-800" />
          {documentKind !== 'invoice' ? <>
            {user&&documentKind!=='receipt'&&<Button onClick={saveDocumentDraft} disabled={loading||readOnly} size="sm" className="h-8 rounded-full bg-zinc-800 px-4 text-xs text-white">Save draft</Button>}
            <Button onClick={handleSimplePDF} disabled={previewLoading} size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 hover:bg-white"><Download size={14}/>Download PDF</Button>
          </> : user ? <>
            <div className="flex h-9 items-center rounded-full border border-zinc-800"><button onClick={() => handleSave('draft')} disabled={loading||readOnly} className="px-4 text-xs font-semibold text-zinc-200 disabled:opacity-50">Save</button><DropdownMenu><DropdownMenuTrigger asChild><button disabled={loading||readOnly} aria-label="Save options" className="h-9 border-l border-zinc-800 px-2 text-zinc-400"><ChevronDown className="h-3.5 w-3.5" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" className="border-zinc-800 bg-[#181b1f] text-zinc-200"><DropdownMenuItem onSelect={() => setPanel('save-template')}>Save as template</DropdownMenuItem><DropdownMenuItem disabled={previewLoading} onSelect={handlePreview}>Preview invoice</DropdownMenuItem><DropdownMenuItem disabled={previewLoading} onSelect={handleSimplePDF}>Download PDF</DropdownMenuItem></DropdownMenuContent></DropdownMenu></div>
            <Button onClick={() => handleSave('sent')} disabled={loading||readOnly} size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 hover:bg-white"><span>{loading ? 'Please wait…' : 'Send invoice'}</span><Send className="h-3.5 w-3.5" /></Button>
          </> : <Button onClick={handleSimplePDF} disabled={loading || previewLoading} size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 hover:bg-white"><Download className="h-3.5 w-3.5" />Download PDF</Button>}
        </div>
      </div>
    </header>, toolbarHost) : <div className="h-14"/>}


    <section aria-label="Invoice editor" className="mx-auto mt-4 w-full max-w-[760px] px-0 sm:mt-7 relative">
      {editingTitle&&<div className="mb-3 flex flex-wrap items-end gap-2 rounded-xl border border-zinc-800 bg-zinc-900 p-3">
        <label className="min-w-0 flex-1 text-xs text-zinc-300">Document title<input autoFocus maxLength={100} value={invoiceData.invoiceTitle ?? title.toUpperCase()} onChange={e=>set('invoiceTitle',e.target.value)} className="mt-1 block w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"/></label>
        <button type="button" onClick={()=>setEditingTitle(false)} className="rounded-md px-3 py-2 text-sm text-zinc-200 hover:bg-zinc-800">Done</button>
      </div>}
      {documentKind!=='invoice'&&<p className="mb-3 text-xs text-zinc-300">Printable {documentKind}. {editorDocumentWorkspace(documentKind)&&<Link className="underline underline-offset-2" href={editorDocumentWorkspace(documentKind)!}>Open {documentKind==='receipt'?'expense receipts':`${documentKind} workspace`} to manage records</Link>}</p>}
      <h1 className="sr-only">Create New Invoice</h1>
      <article data-has-cover={Boolean(invoiceHeaderCover(invoiceData))} data-invoice-structure={isInvoiceDesign(invoiceData.documentTemplate)?'shared':undefined} data-template={invoiceData.documentTemplate || 'modern'} data-currency={currency} data-invoice-paper data-layout={invoiceData.documentLayout || 'Left Aligned'} style={{ colorScheme: 'light', backgroundColor: invoiceData.paperColor || (invoiceData.documentTemplate === 'midnight' ? '#0c0d0f' : '#ffffff'), fontFamily: invoiceFontFamily(invoiceData.documentFont || 'Poppins'), '--invoice-ink': invoiceData.inkColor || (invoiceData.documentTemplate === 'midnight' ? '#ededf0' : '#111827'), '--invoice-custom-ink': invoiceData.inkColor || (invoiceData.documentTemplate === 'midnight' ? '#ededf0' : '#111827'), '--invoice-paper': invoiceData.paperColor || (invoiceData.documentTemplate === 'midnight' ? '#0c0d0f' : '#ffffff'), '--invoice-logo-size': `${Number(invoiceData.logoSize) || 56}px` } as React.CSSProperties} className="min-h-[900px] overflow-hidden rounded-xl bg-white text-zinc-900 shadow-[0_12px_40px_rgba(0,0,0,.12)] sm:rounded-2xl">
        {isInvoiceDesign(invoiceData.documentTemplate)||MODERN_DESIGNS.includes(invoiceData.documentTemplate) ? <DesignedInvoiceCanvas structure={isInvoiceDesign(invoiceData.documentTemplate)?'shared':undefined} design={invoiceData.documentTemplate} data={invoiceData} set={set} user={user} clientSearch={clientSearch} clients={clients} onClientSearch={value=>{handleClientSearch(value);const client=clients.find(item=>item.name===value);if(client)selectClient(client);}} totals={totals} addItem={addItem} updateItem={updateItem} removeItem={removeItem} onCatalog={()=>setPanel('catalog')} onTotals={()=>setPanel('totals')}/> : invoiceData.documentTemplate === 'classic' ? <ClassicInvoiceCanvas data={invoiceData} set={set} user={user} clientSearch={clientSearch} onClientSearch={handleClientSearch} totals={totals} addItem={addItem} updateItem={updateItem} removeItem={removeItem} onCatalog={()=>setPanel('catalog')} onTotals={() => setPanel('totals')} /> : <div className="invoice-paper-content">
          <InvoiceHeaderCover data={invoiceData} className="invoice-modern-cover" />
          <div data-invoice-heading className="invoice-document-heading">
            <div className="invoice-document-brand">
              <InvoiceBusinessLogo value={invoiceData.companyLogo || ''} onChange={logo => set('companyLogo', logo)} userId={user?.id} accountLogo={user?.businessLogo} initial={(invoiceData.companyName || user?.name || 'B').charAt(0)} />
              <label className="invoice-document-reference"><span aria-hidden="true">#</span><input aria-label="Invoice number" value={invoiceData.invoiceNumber || ''} onChange={(e) => set('invoiceNumber', e.target.value)} placeholder="INV-0001" /></label>
            </div>
            <input value={invoiceData.invoiceTitle || title.toUpperCase()} onChange={e => set('invoiceTitle', e.target.value)} aria-label="Document title" className="invoice-document-title" />
          </div>

          <div className="invoice-parties">
            <InvoicePartyFields side="company" data={invoiceData} set={set} defaultEmail={user?.email || ''} name={<input aria-label="Business name" value={invoiceData.companyName || user?.company || user?.name || ''} onChange={e => set('companyName', e.target.value)} placeholder="Your business name" className="invoice-party-name" />} />
            <InvoicePartyFields side="client" data={invoiceData} set={set} name={<div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setClientSuggestionsOpen(false); }}><input onFocus={() => setClientSuggestionsOpen(true)} onKeyDown={e => { if (e.key === 'Escape') setClientSuggestionsOpen(false); }} aria-label="Client name" value={clientSearch} onChange={(e) => handleClientSearch(e.target.value)} placeholder="Search or type customer name" className={`${fieldClass} text-sm font-semibold`} />{clientSuggestionsOpen && clientSearch && clients.some((client) => `${client.name} ${client.company || ''} ${client.email || ''}`.toLowerCase().includes(clientSearch.toLowerCase())) && <div data-invoice-ui className="absolute left-0 right-0 top-full z-20 max-h-40 overflow-y-auto rounded-b-lg border border-zinc-200 bg-white shadow-lg">{clients.filter((client) => `${client.name} ${client.company || ''} ${client.email || ''}`.toLowerCase().includes(clientSearch.toLowerCase())).slice(0, 5).map((client) => <button key={client.id} type="button" onClick={() => { selectClient(client); setClientSuggestionsOpen(false); }} className="flex w-full flex-col items-start px-3 py-2 text-left hover:bg-zinc-50"><span className="text-xs font-medium text-zinc-800">{client.company || client.name}</span><span className="text-[10px] text-zinc-500">{client.email}</span></button>)}</div>}</div>} />
            <section className="invoice-dates">
              <InvoiceDateField label="Issue date" value={invoiceData.date || ''} onChange={value => set('date', value)} />
              <InvoiceDateField label="Due date" value={invoiceData.dueDate || ''} onChange={value => set('dueDate', value)} />
              {invoiceData.supplyDate ? <InvoiceDateField label="Supply date" value={invoiceData.supplyDate} onChange={value => set('supplyDate', value)} /> : <button type="button" onClick={() => { const today = new Date(); set('supplyDate', [today.getFullYear(), String(today.getMonth()+1).padStart(2,'0'), String(today.getDate()).padStart(2,'0')].join('-')); }} className="invoice-add-field"><Plus size={12} />Supply Date</button>}
            </section>
          </div>

          <div className="mt-8 border-t border-zinc-300 sm:mt-10" />
          <section className="invoice-line-items mt-5" aria-label="Invoice line items" tabIndex={0}>
            <div className="grid grid-cols-[minmax(0,1fr)_54px_84px_88px] gap-2 border-b border-zinc-800 bg-zinc-100 px-2 py-2 text-[9px] font-semibold uppercase tracking-wide text-zinc-600 sm:grid-cols-[minmax(0,1fr)_74px_115px_125px] sm:px-3"><span>Description</span><span className="text-right">Qty</span><span className="text-right">Price</span><span className="text-right">Amount</span></div>
            <div>{invoiceData.items.map((item: any, index: number) => <div key={item.id} className="group grid grid-cols-[minmax(0,1fr)_54px_84px_88px] gap-2 border-b border-zinc-200 px-2 py-3 sm:grid-cols-[minmax(0,1fr)_74px_115px_125px] sm:px-3"><div className="min-w-0"><textarea aria-label={`Item ${index + 1} description`} value={item.description || ''} onChange={(e) => updateItem(item.id, 'description', e.target.value)} placeholder="Describe the work or product" rows={1} className="w-full resize-none bg-transparent text-[12px] text-zinc-800 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-zinc-400 focus:placeholder:text-zinc-300" /><button type="button" onClick={() => setPanel('details')} className="mt-1 hidden text-[10px] text-zinc-400 hover:text-zinc-700 group-focus-within:block">Add item details</button></div><input aria-label={`Item ${index + 1} quantity`} type="number" min="0" step="0.01" value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', Number(e.target.value))} className="h-7 w-full bg-transparent text-right text-xs text-zinc-700 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background" /><input aria-label={`Item ${index + 1} price`} type="number" min="0" step="0.01" value={item.rate || ''} onChange={(e) => updateItem(item.id, 'rate', Number(e.target.value))} placeholder="0.00" className="h-7 w-full bg-transparent text-right text-xs text-zinc-700 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-zinc-400" /><div className="flex items-center justify-end gap-1 text-right text-xs font-medium tabular-nums text-zinc-800"><span className="truncate">{money(Number(item.amount || 0))}</span>{invoiceData.items.length > 1 && <button type="button" aria-label={`Remove line item ${index + 1}`} onClick={() => removeItem(item.id)} className="invoice-remove-line text-zinc-400 hover:text-red-600"><Trash2 className="h-3 w-3" /></button>}</div></div>)}</div>
            <div className="mt-2 flex flex-wrap gap-2"><button type="button" onClick={addItem} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"><Plus className="h-3.5 w-3.5" /> Add line item</button><button type="button" onClick={() => setPanel('catalog')} className="inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[11px] font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"><LayoutTemplate className="h-3.5 w-3.5" /> From catalog</button></div>
          </section>

          <div className="mt-6 grid gap-8 sm:grid-cols-[1fr_260px] sm:gap-12">
            <section className={invoiceData.showPaymentDetails === false ? "invisible" : ""}><p className="text-[9px] font-semibold uppercase tracking-[.16em] text-zinc-400">Payment details</p><div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-zinc-500"><span>Payment method</span><InvoicePaymentMenu value={invoiceData.paymentMethod || 'Bank Transfer'} onChange={value => set('paymentMethod', value)} /></div><label className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500"><span>Currency</span><select aria-label="Invoice currency" value={currency} onChange={(e) => set('clientCurrency', e.target.value)} className="max-w-[180px] bg-transparent text-[11px] font-medium text-zinc-700 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"><option value="USD">USD ($)</option><option value="EUR">EUR (€)</option><option value="GBP">GBP (£)</option><option value="INR">INR (₹)</option><option value="JPY">JPY (¥)</option><option value="CAD">CAD (C$)</option><option value="AUD">AUD (A$)</option></select></label><input aria-label="Payment link" value={invoiceData.paymentLink || ''} onChange={(e) => set('paymentLink', e.target.value)} placeholder="Add a payment link" className={`${smallFieldClass} mt-1 max-w-[280px]`} /><textarea aria-label="Payment notes" value={invoiceData.paymentNotes || ''} onChange={(e) => set('paymentNotes', e.target.value)} placeholder="Bank or transfer details" rows={3} className={`${smallFieldClass} mt-1 max-w-[330px] resize-none`} /></section>
            <InvoiceTotalsEditor data={invoiceData} set={set} totals={totals}/>
          </div>

          <InvoiceSignature data={invoiceData} set={set}/>
          <section className="mt-10 max-w-xl"><input aria-label="Notes heading" value={invoiceData.notesHeading || 'Notes'} onChange={(e) => set('notesHeading', e.target.value)} className="mb-1.5 w-full bg-transparent text-[9px] font-semibold uppercase tracking-[.16em] text-zinc-400 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background" /><textarea aria-label="Invoice notes" value={invoiceData.notes || ''} onChange={(e) => set('notes', e.target.value)} placeholder="Add a note for your client" rows={3} className="w-full resize-y bg-transparent text-[11px] leading-5 text-zinc-500 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-zinc-400" /></section>
        </div>}
      </article>
      <p className="invoice-document-credit">Made with SmartInvoice</p>
    </section>

    <nav className="invoice-action-dock invoice-editing-dock" aria-label="Invoice editing tools">
      <button type="button" aria-label="Edit invoice title" title="Edit title" onClick={()=>document.querySelector<HTMLTextAreaElement>('[aria-label="Document title"]')?.focus()}><Type size={18}/></button>
      <button type="button" aria-label="Edit invoice notes" title="Edit notes" onClick={()=>document.querySelector<HTMLTextAreaElement>('[aria-label="Invoice notes"]')?.focus()}><Quote size={18}/></button>
      <button type="button" aria-label="Customize invoice" title="Customize" onClick={()=>setPanel('appearance')}><Palette size={18}/></button>
      <button type="button" aria-label="Choose invoice template" title="Templates" onClick={()=>setPanel('templates')}><LayoutTemplate size={18}/></button>
      <button type="button" aria-label="Open invoice settings" title="Settings" onClick={()=>setPanel('settings')}><Settings2 size={18}/></button>
      <button type="button" aria-label="More invoice details" title="More details" onClick={()=>setPanel('details')}><MoreHorizontal size={18}/></button>
    </nav>

    <InvoiceEditorPanel panel={panel} onClose={() => setPanel(null)} onPanelChange={setPanel} data={invoiceData} set={set} update={values => setInvoiceData((current: any) => ({ ...current, ...values }))} userId={user?.id}
      totals={<InvoiceSidebarCards invoiceData={invoiceData} setInvoiceData={setInvoiceData} totals={totals} handlePreviewInModal={handlePreviewInModal} handlePreview={handlePreview} loading={loading} previewLoading={previewLoading} />}
      details={<div className="space-y-4"><SpecializedFields invoiceType={invoiceData.invoiceType} invoiceData={invoiceData} setInvoiceData={setInvoiceData} /><AdditionalInfoCard invoiceData={invoiceData} setInvoiceData={setInvoiceData} /></div>} />
  </div>;
}
