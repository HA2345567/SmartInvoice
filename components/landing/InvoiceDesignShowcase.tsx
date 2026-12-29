'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { INVOICE_DESIGNS } from '@/app/dashboard/create/components/invoice-designs';
import samples from '@/public/landing/invoice-samples/manifest.json';
import { invoiceAppearancePreset } from '@/lib/invoice-appearance';
import { invoiceHeaderCover } from '@/lib/invoice-header-cover';

const featured=['floral','midnight','meadow','classic','editorial'].map(id=>INVOICE_DESIGNS.find(design=>design.id===id)!);
export default function InvoiceDesignShowcase(){
 const [selected,setSelected]=useState<typeof featured[number]|null>(null);
 return <section id="templates" className="sl-section sl-shell sl-five-designs">
  <div className="sl-section-title"><h2>Choose your invoice style.</h2><p>Fresh PDF samples from the actual invoice editor. Preview a design or download its PDF.</p></div>
  <ul className="sl-invoice-gallery" aria-label="Featured invoice designs">{featured.map(design=>{const appearance=invoiceAppearancePreset(design.id);const cover=invoiceHeaderCover(appearance);return <li key={design.id}><div className={`sl-invoice-choice sl-invoice-choice-${design.id} sl-pdf-sample-choice`}><div className="sl-invoice-thumbnail" aria-hidden="true" style={{backgroundImage:cover?`url(${cover})`:undefined,backgroundPosition:`center ${appearance.headerCoverPosition}%`}}><img src={samples[design.id as keyof typeof samples].image} alt="" loading="lazy" width={893} height={1263}/></div><button type="button" className="sl-invoice-preview-trigger" onClick={()=>setSelected(design)} aria-label={`Preview ${design.name} invoice PDF`}><span className="sl-invoice-choice-name">{design.name}<ArrowUpRight aria-hidden="true"/></span></button></div></li>;})}</ul>
  <Link href="/dashboard/create" className="sl-section-link">Create your invoice<ArrowUpRight/></Link>
  <Dialog open={Boolean(selected)} onOpenChange={open=>{if(!open)setSelected(null);}}><DialogContent className="sl-invoice-dialog sl-invoice-pdf-dialog"><DialogHeader><DialogTitle>{selected?.name}</DialogTitle><DialogDescription>{selected?.description} Sample details are for illustration.</DialogDescription></DialogHeader><div className="sl-invoice-dialog-paper">{selected&&<img src={samples[selected.id as keyof typeof samples].image} alt={`${selected.name} sample invoice, total $550 USD including $50 tax`} width={893} height={1263}/>}</div>{selected&&<div className="sl-pdf-sample-actions"><a href={samples[selected.id as keyof typeof samples].pdf} target="_blank" rel="noopener noreferrer">Open PDF<span className="sr-only"> in a new tab</span><ArrowUpRight aria-hidden="true"/></a><a href={samples[selected.id as keyof typeof samples].pdf} download={`SmartInvoice-${selected.id}-sample.pdf`}>Download PDF</a><Link href={`/dashboard/create?design=${selected.id}`} className="sl-use-invoice-design">Use this design<ArrowUpRight aria-hidden="true"/></Link></div>}</DialogContent></Dialog>
 </section>;
}
