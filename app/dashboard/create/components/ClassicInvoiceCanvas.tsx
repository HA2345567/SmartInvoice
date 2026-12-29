'use client';
import { InvoiceTotalsEditor, InvoiceSignature } from './InvoiceTotalsEditor';

import { LayoutTemplate, Plus, Trash2 } from 'lucide-react';
import { InvoiceBusinessLogo } from './InvoiceBusinessLogo';
import { InvoiceHeaderCover } from './InvoiceHeaderCover';

export function ClassicInvoiceCanvas({ data, set, user, clientSearch, onClientSearch, totals, addItem, updateItem, removeItem, onTotals, onCatalog }: {
  data: any; set: (key: string, value: any) => void; user: any; clientSearch: string; onClientSearch: (value: string) => void;
  totals: { subtotal: number; discountAmount: number; taxAmount: number; total: number };
  addItem: () => void; updateItem: (id: string, field: any, value: any) => void; removeItem: (id: string) => void; onTotals: () => void;
  onCatalog?: () => void;
}) {
  const decimals = [0, 2, 3].includes(Number(data.amountDecimals)) ? Number(data.amountDecimals) : 2;
  const money = (value: number) => `${data.clientCurrency || '$'}${Number(value || 0).toLocaleString('en-US', {minimumFractionDigits:decimals,maximumFractionDigits:decimals})}`;
  const field = (key: string, label: string, placeholder: string, fallback = '') => <input aria-label={label} value={data[key] || fallback} onChange={e => set(key, e.target.value)} placeholder={placeholder}/>;
  return <div className="classic-invoice-frame">
    <InvoiceHeaderCover data={data} className="invoice-classic-cover" />
    <header className="classic-invoice-heading">
      <div><input aria-label="Document title" className="classic-invoice-title" value={data.invoiceTitle || 'INVOICE'} onChange={e => set('invoiceTitle',e.target.value)}/>
        {field('companyName','Business name','Your business',user?.company || user?.name || '')}
        <textarea aria-label="Business address" value={data.companyAddress || ''} placeholder={'Street address, suite\nCity, State, ZIP'} onChange={e => set('companyAddress',e.target.value)} rows={2}/>
        {data.companyEmail && field('companyEmail','Business email','Email')}
      </div>
      <InvoiceBusinessLogo value={data.companyLogo || ''} onChange={value => set('companyLogo',value)} userId={user?.id} accountLogo={user?.businessLogo}/>
    </header>
    <div className="classic-invoice-parties">
      <section><p>BILL TO</p><input aria-label="Client name" value={clientSearch} onChange={e => onClientSearch(e.target.value)} placeholder="Customer name"/>
        {data.clientCompany && field('clientCompany','Client company','Company')}
        <textarea aria-label="Client address" value={data.clientAddress || ''} placeholder={'Street address\nCity, State, ZIP'} onChange={e => set('clientAddress',e.target.value)} rows={2}/>
        {data.clientEmail && field('clientEmail','Client email','Email')}
      </section>
      <section className="classic-invoice-meta"><label><strong>Invoice #:</strong>{field('invoiceNumber','Invoice number','INV-0001')}</label>
        <label><strong>Date:</strong><input aria-label="Issue date" type="date" value={data.date || ''} onChange={e => set('date',e.target.value)}/></label>
        <label><strong>Due Date:</strong><input aria-label="Due date" type="date" value={data.dueDate || ''} onChange={e => set('dueDate',e.target.value)}/></label>
      </section>
    </div>
    <div className="classic-items-scroll"><table className="classic-items"><thead><tr><th>ITEM</th><th>QTY</th><th>PRICE</th><th>TOTAL</th></tr></thead><tbody>
      {data.items.map((item: any,index: number) => <tr key={item.id}><td><textarea aria-label={`Item ${index+1} description`} rows={2} value={item.description || ''} placeholder="Describe your service" onChange={e => updateItem(item.id,'description',e.target.value)}/></td>
        <td><input aria-label={`Item ${index+1} quantity`} type="number" min="0" step="0.01" value={item.quantity} onChange={e => updateItem(item.id,'quantity',Number(e.target.value))}/></td>
        <td><input aria-label={`Item ${index+1} price`} type="number" min="0" step="0.01" value={item.rate || ''} placeholder="0.00" onChange={e => updateItem(item.id,'rate',Number(e.target.value))}/></td>
        <td><span>{money(item.amount)}</span>{data.items.length > 1 && <button aria-label={`Remove line item ${index+1}`} onClick={() => removeItem(item.id)}><Trash2 size={12}/></button>}</td></tr>)}
    </tbody></table></div>
    <div className="invoice-line-actions" data-pdf-hide><button type="button" className="classic-add-item" onClick={addItem}><Plus size={12}/>Add line item</button>{onCatalog&&<button type="button" className="classic-add-item" onClick={onCatalog}><LayoutTemplate size={12}/>From catalog</button>}</div>
    <div className="classic-invoice-totals"><InvoiceTotalsEditor data={data} set={set} totals={totals}/></div>
    <InvoiceSignature data={data} set={set}/>
    {data.showPaymentDetails !== false && data.paymentNotes && <section className="classic-invoice-notes"><h3>PAYMENT DETAILS</h3><textarea aria-label="Payment notes" rows={3} value={data.paymentNotes} onChange={e => set('paymentNotes',e.target.value)}/></section>}
    <section className="classic-invoice-notes"><input aria-label="Notes heading" value={data.notesHeading || 'NOTES'} onChange={e => set('notesHeading',e.target.value)}/><textarea aria-label="Invoice notes" value={data.notes || ''} placeholder="Add a note for your client" rows={3} onChange={e => set('notes',e.target.value)}/></section>
  </div>;
}
