'use client';
import { InvoiceTotalsEditor, InvoiceSignature } from './InvoiceTotalsEditor';

import { useRef, useState } from 'react';
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { InvoiceBusinessLogo } from './InvoiceBusinessLogo';
import { InvoiceDateField } from './InvoicePartyFields';
import { InvoicePaymentMenu } from './InvoicePaymentMenu';

import { COMPANY_DESIGNS } from './invoice-designs';
export { MODERN_DESIGNS, INVOICE_DESIGN_NAMES } from './invoice-designs';

export function DesignedInvoiceCanvas({ design, data, set, user, clientSearch, onClientSearch, clients, totals, addItem, updateItem, removeItem, onTotals }: {
  design:string; data:any; set:(key:string,value:any)=>void; user:any; clientSearch:string; onClientSearch:(value:string)=>void; clients:any[];
  totals:{subtotal:number;discountAmount:number;taxAmount:number;total:number}; addItem:()=>void;
  updateItem:(id:string,field:any,value:any)=>void;removeItem:(id:string)=>void;onTotals:()=>void;
}) {
  const fileInput=useRef<HTMLInputElement>(null);
  const [error,setError]=useState('');
  const dark=design==='midnight', editorial=design==='editorial';
  const company=COMPANY_DESIGNS.find(preset=>preset.id===design);
  const coverKey=dark?'midnightCover':design==='floral'?'floralCover':design==='meadow'?'meadowCover':'landscapeCover';
  const decimals=[0,2,3].includes(Number(data.amountDecimals))?Number(data.amountDecimals):2;
  const money=(amount:number)=>`${data.clientCurrency||'$'}${Number(amount||0).toLocaleString('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals})}`;
  const field=(key:string,label:string,placeholder:string,fallback='')=><input aria-label={label} value={data[key]??fallback} placeholder={placeholder} onChange={e=>set(key,e.target.value)}/>;
  async function uploadCover(file?:File) {
    if(!file)return;
    setError('');
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>2*1024*1024){setError('Choose a PNG, JPG or WebP cover under 2 MB.');return;}
    try {
      const image=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error());reader.readAsDataURL(file);});
      const decoded=new Image();decoded.src=image;await decoded.decode();set(coverKey,image);
    } catch {setError('This image could not be opened. Choose another image.');}
  }
  const client=<section className="design-contact"><p className="design-label">{editorial?'Invoice to':'Bill to'}</p><input aria-label="Client name" list="design-invoice-clients" value={clientSearch} onChange={e=>onClientSearch(e.target.value)} placeholder="Customer name" className="design-contact-name"/>
    <datalist id="design-invoice-clients">{clients.map(client=><option key={client.id} value={client.name}>{client.company || client.email}</option>)}</datalist>
    {field('clientEmail','Client email','client@email.com')}{data.clientCompany&&field('clientCompany','Client company','Company')}
    <textarea aria-label="Client address" rows={2} placeholder={'Street address\nCity, State, ZIP'} value={data.clientAddress||''} onChange={e=>set('clientAddress',e.target.value)}/>
    {field('clientGST','Client tax ID','Tax ID / VAT')}
    {(data.clientExtraFields||[]).map((extra:any)=><p key={extra.id}>{extra.label}: {extra.value}</p>)}
  </section>;
  const dates=<section className="design-dates"><InvoiceDateField label="Issued" value={data.date||''} onChange={value=>set('date',value)}/><InvoiceDateField label="Due" value={data.dueDate||''} onChange={value=>set('dueDate',value)}/></section>;
  const business=<section className="design-contact"><p className="design-label">From</p><input aria-label="Business name" value={data.companyName||user?.company||user?.name||''} onChange={e=>set('companyName',e.target.value)} placeholder="Your business" className="design-contact-name"/>
    <input aria-label="Business email" value={data.companyEmail||user?.email||''} onChange={e=>set('companyEmail',e.target.value)} placeholder="email@company.com"/>
    <textarea aria-label="Business address" rows={3} value={data.companyAddress||''} onChange={e=>set('companyAddress',e.target.value)} placeholder={'Street address\nCity, State, ZIP\nCountry'}/>
    {field('companyPhone','Business phone','Phone')}{field('companyWebsite','Business website','Website')}{field('companyGST','Business tax ID','Tax ID / VAT')}
    {(data.companyExtraFields||[]).map((extra:any)=><p key={extra.id}>{extra.label}: {extra.value}</p>)}
  </section>;
  return <div className={`designed-invoice design-${design}${company ? ' company-invoice' : ''}`}>
    {!editorial&&!company&&<div className="design-cover"><img src={data[coverKey]||(design==='floral'?'/landing/backgrounds/hero-floral.webp':design==='meadow'?'/invoice-covers/meadow.webp':`/invoice-covers/${dark?'midnight-ribbon':'landscape'}.svg`)} alt={dark?'Flowing blue and ember ribbon':design==='floral'?'Painterly flowers beneath a blue sky':design==='meadow'?'A solitary tree above a meadow at sunset':'Rolling hills beneath a pink sky'}/><button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={14}/>Change cover</button><input ref={fileInput} aria-label="Upload invoice cover" className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{void uploadCover(e.target.files?.[0]);e.target.value='';}}/></div>}
    {error&&<p role="alert" className="design-upload-error">{error}</p>}
    <div className="design-document-body">
      {editorial&&<div className="editorial-recipient">{client}<div className="editorial-meta"><label>No. Invoice:{field('invoiceNumber','Invoice number','INV-0001')}</label>{dates}</div></div>}
      <header className="design-heading"><InvoiceBusinessLogo value={data.companyLogo||''} onChange={logo=>set('companyLogo',logo)} userId={user?.id} accountLogo={user?.businessLogo}/>{!editorial&&field('invoiceNumber','Invoice number','INV-0001')}</header>
      <input aria-label="Document title" value={data.invoiceTitle||'INVOICE'} onChange={e=>set('invoiceTitle',e.target.value)} className="design-title"/>
      {company&&['stripe','google','shopify'].includes(design)&&<section className="company-invoice-summary"><span className="design-label">Invoice total</span><strong>{money(totals.total)}</strong><span className="company-summary-reference">{data.invoiceNumber||'Draft invoice'}</span></section>}
      {editorial?<div className="editorial-info"><section><input aria-label="Invoice tagline" value={data.invoiceTagline||''} onChange={e=>set('invoiceTagline',e.target.value)} placeholder="Thoughtful work. Clear details."/><h3 className="design-label">Terms &amp; conditions</h3><textarea aria-label="Terms and conditions" rows={5} value={data.terms||''} onChange={e=>set('terms',e.target.value)} placeholder="Add payment terms and conditions"/></section><aside><h3 className="design-label">Find us for more information</h3>{business}</aside></div>:<div className="design-parties">{business}{client}{dates}</div>}
    </div>
    <div className="design-financials"><div className="design-item-scroll"><table className="design-items"><thead><tr><th>{editorial?'ITEM DESCRIPTION':'DESCRIPTION'}</th><th>QTY</th><th>{editorial?'UNIT PRICE':'RATE'}</th><th>AMOUNT</th></tr></thead><tbody>{data.items.map((item:any,index:number)=><tr key={item.id}><td><textarea aria-label={`Item ${index+1} description`} rows={1} value={item.description||''} onChange={e=>updateItem(item.id,'description',e.target.value)} placeholder="Describe your service"/></td><td><input aria-label={`Item ${index+1} quantity`} type="number" min="0" step="0.01" value={item.quantity} onChange={e=>updateItem(item.id,'quantity',Number(e.target.value))}/></td><td><input aria-label={`Item ${index+1} price`} type="number" min="0" step="0.01" value={item.rate||''} placeholder="0.00" onChange={e=>updateItem(item.id,'rate',Number(e.target.value))}/></td><td><span>{money(item.amount)}</span>{data.items.length>1&&<button aria-label={`Remove line item ${index+1}`} onClick={()=>removeItem(item.id)}><Trash2 size={12}/></button>}</td></tr>)}</tbody></table></div>
      <button className="design-add-line" onClick={addItem}><Plus size={12}/>Add line item</button>
      <div className="design-totals"><InvoiceTotalsEditor data={data} set={set} totals={totals}/></div>
    </div>
    <div className="design-signature"><InvoiceSignature data={data} set={set}/></div>
    <footer className="design-document-footer">{data.showPaymentDetails!==false&&<section><h3 className="design-label">Payment details</h3><InvoicePaymentMenu value={data.paymentMethod||'Bank Transfer'} onChange={value=>set('paymentMethod',value)}/><textarea aria-label="Payment notes" rows={3} value={data.paymentNotes||''} onChange={e=>set('paymentNotes',e.target.value)} placeholder="Bank, account and transfer details"/></section>}<section><input aria-label="Notes heading" className="design-label" value={data.notesHeading||'NOTES'} onChange={e=>set('notesHeading',e.target.value)}/><textarea aria-label="Invoice notes" rows={2} value={data.notes||''} onChange={e=>set('notes',e.target.value)} placeholder="Thank you for your business!"/></section></footer>
  </div>;
}
