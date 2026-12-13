'use client';

import Link from 'next/link';
import { ArrowUpRight, Check, ChevronDown, FileText, LayoutDashboard, MoreHorizontal, Plus, Send, Settings2, Users } from 'lucide-react';
import { demoInvoices, demoMoney, invoiceTotal, type DemoInvoice } from './landing-data';

export function SampleLabel({children='Sample data'}:{children?:React.ReactNode}) {return <span className="sl-sample-label">{children}</span>;}

export function InvoicePreview({invoice,client,accent=true}:{invoice:DemoInvoice;client?:string;accent?:boolean}) {
 return <article className={`sl-invoice-preview${accent?' is-accent':''}`} aria-label={`Sample ${invoice.category.toLowerCase()} invoice`}>
  <header><div className="sl-demo-business-mark" aria-hidden="true">S</div><span>SI–0026</span></header>
  <h3>INVOICE</h3><p className="sl-invoice-project">{invoice.title}</p>
  <div className="sl-invoice-parties"><div><small>From</small><strong>Studio North</strong><span>hello@example.com</span></div><div><small>Bill to</small><strong>{client||invoice.client}</strong><span>client@example.com</span></div></div>
  <div className="sl-invoice-dates"><span>Issued <b>Dec 12, 2026</b></span><span>Due <b>Jan 12, 2027</b></span></div>
  <table><thead><tr><th>Description</th><th>Qty</th><th>Amount</th></tr></thead><tbody>{invoice.items.map(item=><tr key={item.name}><td>{item.name}</td><td>{item.quantity}</td><td>{demoMoney(item.quantity*item.rate)}</td></tr>)}</tbody></table>
  <div className="sl-invoice-sum"><span>Total</span><strong>{demoMoney(invoiceTotal(invoice))}</strong></div>
  <footer><small>Payment details</small><span>Bank transfer · Due within 30 days</span><small>Notes</small><span>Thank you for your business.</span></footer>
 </article>;
}

export function EditorMockup({invoice,client,onClientChange,onInvoiceChange}:{invoice:DemoInvoice;client:string;onClientChange:(value:string)=>void;onInvoiceChange:(id:string)=>void}) {
 return <div className="sl-editor-window">
  <aside className="sl-editor-sidebar" aria-label="Sample workspace navigation"><div className="sl-mini-brand"><span>S</span>SmartInvoice</div><small>Workspace</small><span><LayoutDashboard/>Overview</span><span className="is-current"><FileText/>Invoices</span><span><Users/>Clients</span><span><Settings2/>Settings</span><div className="sl-sidebar-bottom"><span className="sl-avatar">SN</span>Studio North<small>Sample workspace</small></div></aside>
  <div className="sl-editor-main"><div className="sl-window-bar"><div className="sl-window-dots" aria-hidden="true"><i/><i/><i/></div><span>New invoice</span><SampleLabel/><Link href="/dashboard/create">Open editor<ArrowUpRight/></Link></div>
   <div className="sl-editor-content"><div className="sl-editor-form"><div className="sl-demo-breadcrumb">Invoices <span>/</span> New invoice</div><h3>Create something worth sending.</h3><p>Keep the details clear. Let the design do the rest.</p>
    <label>Project type<select value={invoice.id} onChange={event=>onInvoiceChange(event.target.value)}>{demoInvoices.map(item=><option key={item.id} value={item.id}>{item.category}</option>)}</select></label>
    <label>Client name<input value={client} onChange={event=>onClientChange(event.target.value)} maxLength={60}/></label>
    <div className="sl-form-pair"><div><small>Invoice number</small><span>SI–0026</span></div><div><small>Due date</small><span>Jan 12, 2027</span></div></div>
    <div className="sl-form-item-heading"><strong>Line items</strong><span>{invoice.items.length} items</span></div>
    {invoice.items.map(item=><div className="sl-form-item" key={item.name}><FileText/><div><strong>{item.name}</strong><small>{item.quantity} × {demoMoney(item.rate)}</small></div><span>{demoMoney(item.quantity*item.rate)}</span></div>)}
    <div className="sl-form-total"><span>Invoice total</span><strong>{demoMoney(invoiceTotal(invoice))}</strong></div><p className="sl-demo-hint">Interactive sample. Changes here aren’t saved.</p>
   </div><div className="sl-editor-paper"><div className="sl-preview-toolbar"><span>Live preview</span><span>100% <ChevronDown/></span></div><InvoicePreview invoice={invoice} client={client}/></div></div>
  </div>
 </div>;
}

export function DraftCard(){return <div className="sl-draft-demo"><div className="sl-phone-top"><span>9:41</span><span aria-hidden="true">•••</span></div><h4>Your next invoice</h4><p>A starting point for the way you work.</p><div className="sl-draft-template"><FileText/><span>Freelance work<small>Ready to make yours</small></span><Check/></div><small>Include the essentials</small><div className="sl-invoice-checks">{['Your details','Client','Line items','Terms'].map(item=><span key={item}><Check/>{item}</span>)}</div><div className="sl-draft-paper" aria-hidden="true"><i/><i/><i/><i/></div></div>;}

export function ClientStatusCard(){return <div className="sl-client-status-demo"><div className="sl-demo-card-top"><strong>Client activity</strong><MoreHorizontal/></div>{[['PG','Pine & Goods','Paid'],['FS','Fieldwork Studio','Viewed'],['CG','Common Ground','Sent']].map(([initials,name,status])=><div className="sl-client-status-row" key={name}><span className="sl-avatar">{initials}</span><span>{name}</span><span className={`sl-status sl-status-${status.toLowerCase()}`}>{status}</span></div>)}<div className="sl-client-note"><Send/><div><strong>One clear document</strong><p>Keep your client and payment details together.</p></div></div></div>;}

export function ActivityTimeline({active=3}:{active?:number}){return <div className="sl-timeline-card"><div className="sl-demo-card-top"><div><strong>Invoice activity</strong><p>Brand identity · Paper &amp; Pine</p></div><SampleLabel/></div><ol>{[['Draft created','You added the project details.','10:00'],['Invoice sent','Shared with your client.','10:12'],['Invoice viewed','Opened from the client link.','11:08'],['Payment recorded','The invoice is marked as paid.','14:32']].map(([title,detail,time],index)=><li key={title} className={index<=active?'is-complete':''}><span className="sl-timeline-dot">{index<=active?<Check/>:<span/>}</span><div><strong>{title}</strong><p>{detail}</p></div><time>{time}</time></li>)}</ol><div className="sl-timeline-progress"><span style={{width:`${(active+1)*25}%`}}/></div></div>;}

export function DashboardMockup({theme}:{theme:'light'|'dark'}){return <div className={`sl-dashboard-window sl-dashboard-${theme}`}><div className="sl-window-bar"><div className="sl-window-dots" aria-hidden="true"><i/><i/><i/></div><span>SmartInvoice / Overview</span><SampleLabel/></div><div className="sl-dashboard-content"><aside><div className="sl-mini-brand"><span>S</span>Studio North</div><span className="is-current"><LayoutDashboard/>Overview</span><span><FileText/>Invoices</span><span><Users/>Clients</span><span><Settings2/>Settings</span></aside><div className="sl-dashboard-main"><div className="sl-dashboard-greeting"><div><small>Your workspace, at a glance</small><h3>A little more clarity. A lot less chasing.</h3></div><Link href="/dashboard"><ArrowUpRight/><span className="sl-sr-only">Open your dashboard</span></Link></div><div className="sl-dashboard-metrics">{[['Invoiced','$8,400'],['Collected','$5,200'],['Outstanding','$3,200']].map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><div className="sl-recent-heading"><strong>Recent invoices</strong><span>Sample workspace</span></div><div className="sl-recent-invoices">{[['SI–0026','Paper & Pine','Brand identity','$1,800','Paid'],['SI–0025','Fieldwork Studio','Website design','$5,000','Sent'],['SI–0024','Common Ground','Advisory session','$1,600','Draft']].map(([id,client,project,total,status])=><div key={id}><FileText/><span><strong>{client}</strong><small>{id} · {project}</small></span><span className={`sl-status sl-status-${status.toLowerCase()}`}>{status}</span><b>{total}</b></div>)}</div></div></div></div>;}
