'use client';
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { invoiceAdjustments, adjustmentCurrency } from '@/lib/invoice-adjustments';
type Props = {data:any;set:(key:string,value:any)=>void;totals:{subtotal:number;discountAmount:number;taxAmount:number;total:number}};
export function InvoiceTotalsEditor({data,set,totals}:Props) {
 const [expanded,expand]=useState<string[]>([]);
 const currency=data.clientCurrency||'$', decimals=[0,2,3].includes(Number(data.amountDecimals))?Number(data.amountDecimals):2;
 const money=(n:number)=>`${currency}${/^[A-Z]{3}$/.test(currency)?' ':''}${Number(n||0).toLocaleString('en-US',{minimumFractionDigits:decimals,maximumFractionDigits:decimals})}`;
 const adjusted=invoiceAdjustments(totals.subtotal,totals.discountAmount,totals.taxAmount,adjustmentCurrency(currency),Number(data.shippingAmount||0),Number(data.withholdingRate||0));
 const fields=[{key:'discountRate',label:'Discount',unit:'%',max:100},{key:'shippingAmount',label:'Shipping',unit:currency,max:1e9},{key:'withholdingRate',label:'Withholding',unit:'%',max:100},{key:'taxRate',label:'Tax',unit:'%',max:100}];
 return <section className="invoice-totals-editor" aria-label="Invoice totals">
  <div className="invoice-total-row"><span>Subtotal</span><strong>{money(totals.subtotal)}</strong></div>
  <div className="invoice-adjustment-buttons" data-pdf-hide>{fields.filter(f=>!expanded.includes(f.key)&&!Number(data[f.key])).map(f=><button type="button" key={f.key} onClick={()=>expand(v=>[...v,f.key])}><Plus size={12}/>{f.label}</button>)}</div>
  {fields.filter(f=>expanded.includes(f.key)||Number(data[f.key])).map(f=><div className="invoice-adjustment-field" key={f.key} data-pdf-hide><label><span>{f.label}</span><span className="invoice-adjustment-input"><input aria-label={f.label==='Shipping'?'Shipping amount':`${f.label} percentage`} type="number" min="0" max={f.max} step="0.01" value={data[f.key]||''} placeholder="0" onChange={e=>set(f.key,Math.min(f.max,Math.max(0,Number(e.target.value)||0)))}/><span>{f.unit}</span></span></label><button type="button" aria-label={`Remove ${f.label.toLowerCase()}`} onClick={()=>{set(f.key,0);expand(v=>v.filter(k=>k!==f.key));}}><X size={12}/></button>{f.key==='withholdingRate'&&<small>Deducted from subtotal after discount.</small>}</div>)}
  {totals.discountAmount>0&&<div className="invoice-total-row"><span>Discount ({data.discountRate}%)</span><span>−{money(totals.discountAmount)}</span></div>}
  {adjusted.shippingAmount>0&&<div className="invoice-total-row"><span>Shipping</span><span>{money(adjusted.shippingAmount)}</span></div>}
  {totals.taxAmount>0&&<div className="invoice-total-row"><span>Tax ({data.taxRate}%)</span><span>{money(totals.taxAmount)}</span></div>}
  {adjusted.withholdingAmount>0&&<div className="invoice-total-row"><span>Withholding ({data.withholdingRate}%)</span><span>−{money(adjusted.withholdingAmount)}</span></div>}
  <div className="invoice-total-row invoice-total-due"><strong>Total</strong><strong>{money(totals.total)}</strong></div>
 </section>;
}
export function InvoiceSignature({data,set}:Pick<Props,'data'|'set'>) {
 return <section className="invoice-signature-section" aria-label="Invoice signature">{!data.showSignature?<button type="button" className="invoice-signature-add" data-pdf-hide onClick={()=>set('showSignature',true)}><Plus size={12}/>Signature</button>:<><div className="invoice-signature-heading"><span>Authorized signature</span><button type="button" aria-label="Remove signature" data-pdf-hide onClick={()=>{set('showSignature',false);set('signatureName','');}}><X size={14}/></button></div><label className="invoice-signature-label" data-pdf-hide><span className="sr-only">Signatory name</span><input aria-label="Signatory name" maxLength={100} value={data.signatureName||''} placeholder="Type your full name" onChange={e=>set('signatureName',e.target.value)}/></label>{data.signatureName&&<><div className="invoice-signature-ink" aria-label={`Signature of ${data.signatureName}`}>{data.signatureName}</div><p className="invoice-signature-caption">{data.signatureName}</p></>}</>}</section>;
}
