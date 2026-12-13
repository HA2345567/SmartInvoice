'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { INVOICE_DESIGNS } from '@/app/dashboard/create/components/invoice-designs';
import InvoiceSample from './InvoiceSample';

const featured=['floral','midnight','meadow','classic','editorial'].map(id=>INVOICE_DESIGNS.find(design=>design.id===id)!);
export default function InvoiceDesignShowcase(){
 const [selected,setSelected]=useState<typeof featured[number]|null>(null);
 return <section id="templates" className="sl-section sl-shell sl-five-designs">
  <div className="sl-section-title"><h2>Choose your invoice style.</h2><p>Five designs from the actual invoice editor.</p></div>
  <ul className="sl-invoice-gallery" aria-label="Featured invoice designs">{featured.map(design=><li key={design.id}><div className={`sl-invoice-choice sl-invoice-choice-${design.id}`}><div className="sl-invoice-thumbnail" aria-hidden="true"><InvoiceSample design={design.id} thumbnail/></div><button type="button" className="sl-invoice-preview-trigger" onClick={()=>setSelected(design)} aria-label={`Preview ${design.name} invoice`}><span className="sl-invoice-choice-name">{design.name}<ArrowUpRight aria-hidden="true"/></span></button></div></li>)}</ul>
  <Link href="/dashboard/create" className="sl-section-link">Create your invoice<ArrowUpRight/></Link>
  <Dialog open={Boolean(selected)} onOpenChange={open=>{if(!open)setSelected(null);}}><DialogContent className="sl-invoice-dialog"><DialogHeader><DialogTitle>{selected?.name}</DialogTitle><DialogDescription>{selected?.description}</DialogDescription></DialogHeader><div className="sl-invoice-dialog-paper">{selected&&<InvoiceSample design={selected.id} thumbnail/>}</div></DialogContent></Dialog>
 </section>;
}
