'use client';
import {useEffect,useRef,useState} from 'react';
import {DesignedInvoiceCanvas} from '@/app/dashboard/create/components/DesignedInvoiceCanvas';
import {ClassicInvoiceCanvas} from '@/app/dashboard/create/components/ClassicInvoiceCanvas';
import '@/app/dashboard/create/components/invoice-workspace.css';

const noop=()=>{};
const totals={subtotal:3950,discountAmount:250,taxAmount:0,total:3700};
const sample={invoiceTitle:'INVOICE',invoiceNumber:'SI-2026-042',date:'2026-05-15',dueDate:'2026-05-30',companyName:'SmartInvoice',companyEmail:'hello@smartinvoice.dev',companyAddress:'123 Tech Boulevard, Suite 400\nSan Francisco, CA 94105',companyPhone:'+1 415 555 0120',companyWebsite:'smartinvoice.dev',companyGST:'',clientName:'Horizon Retail Group',clientEmail:'billing@example.com',clientAddress:'456 Commerce Avenue\nAustin, TX 78701',clientCurrency:'$',amountDecimals:2,taxRate:0,notes:'Thank you for your continued partnership. Please make payments by bank transfer using the details above.',invoiceTagline:'Good work. Beautifully invoiced.',terms:'Payment is due within 15 days of the invoice date. Please include the invoice number with your payment.',paymentMethod:'Bank Transfer',paymentNotes:'Bank: Example Bank\nAccount: 0000 1234 5678\nReference: SI-2026-042',items:[{id:'1',description:'Custom website development',quantity:1,rate:2500,amount:2500},{id:'2',description:'Database architecture',quantity:1,rate:1200,amount:1200},{id:'3',description:'Monthly maintenance',quantity:1,rate:250,amount:250}]};

/** The real editor canvases, disabled and scaled for a read-only marketing example. */
export default function InvoiceSample({design,thumbnail=false}:{design:string;thumbnail?:boolean}){
 const host=useRef<HTMLDivElement>(null),paper=useRef<HTMLElement>(null),[frame,setFrame]=useState({scale:.2,height:215,left:0,top:0});
 useEffect(()=>{const el=host.current,document=paper.current;if(!el||!document)return;document.querySelectorAll<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement|HTMLButtonElement>('input,textarea,select,button').forEach(control=>{control.disabled=true;});const measure=()=>{const height=Math.max(1075,document.scrollHeight);const scale=thumbnail?Math.min(el.clientWidth/760,el.clientHeight/height):el.clientWidth/760;const next={scale,height:height*scale,left:thumbnail?(el.clientWidth-760*scale)/2:0,top:thumbnail?(el.clientHeight-height*scale)/2:0};setFrame(previous=>Object.keys(next).every(key=>previous[key as keyof typeof next]===next[key as keyof typeof next])?previous:next);};const observer=new ResizeObserver(measure);observer.observe(el);observer.observe(document);measure();return()=>observer.disconnect();},[design,thumbnail]);
 const data={...sample,companyLogo:design==='midnight'?'/brand/pixel-s.svg':'/brand/pixel-s-ink.svg'};
 const props={data,set:noop,user:null,clientSearch:sample.clientName,onClientSearch:noop,totals,addItem:noop,updateItem:noop,removeItem:noop,onTotals:noop};
 return <div ref={host} className={`sl-live-invoice${thumbnail?' is-thumbnail':''}`} style={thumbnail?undefined:{height:frame.height}}><fieldset disabled aria-hidden="true" {...{inert:''}} className="dashboard-dark sl-sample-paper" style={{transform:`scale(${frame.scale})`,left:frame.left,top:frame.top}}><article ref={paper} data-invoice-paper data-template={design}>{design==='classic'?<ClassicInvoiceCanvas {...props}/>:<DesignedInvoiceCanvas {...props} design={design} clients={[]}/>}</article></fieldset></div>;
}
