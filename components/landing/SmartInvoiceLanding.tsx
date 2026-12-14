'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight, Check, ChevronRight, Menu, MessageCircle, Plus, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { faqItems } from './landing-data';
import FeatureShowcases from './FeatureShowcases';
import { LandingOverview } from './LandingOverview';
import InvoiceDesignShowcase from './InvoiceDesignShowcase';
import './smartinvoice-landing.css';
import './landing-refinements.css';
import './landing-structure.css';
import './landing-bento.css';

const creatorHref='/dashboard/create';
const supportHref='mailto:support@smartinvoice.dev';

function Brand(){return <Link href="/" className="sl-brand" aria-label="SmartInvoice home"><span><img src="/brand/pixel-s.svg" alt="" width={21} height={21}/></span>SmartInvoice</Link>;}
function SectionTitle({title,description,center=false}:{title:React.ReactNode;description?:string;center?:boolean}){return <div className={`sl-section-title${center?' is-centered':''}`}><h2>{title}</h2>{description&&<p>{description}</p>}</div>;}

export default function SmartInvoiceLanding(){
 const [menuOpen,setMenuOpen]=useState(false);
 const [openFaq,setOpenFaq]=useState<number|null>(null);
 const [plan,setPlan]=useState<string|null>(null);
 const menuToggle=useRef<HTMLButtonElement>(null);

 useEffect(()=>{if(!menuOpen)return;const close=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'){setMenuOpen(false);menuToggle.current?.focus();}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[menuOpen]);
 return <div className="si-site" data-theme="dark" id="top">
  <a href="#main-content" className="sl-skip-link">Skip to content</a>
  <header className="sl-navigation"><div className="sl-shell sl-navigation-inner"><Brand/><nav className="sl-nav-links" aria-label="Main navigation">{[['Invoice builder',creatorHref],['Features','#features'],['Templates','#templates'],['Pricing','#pricing'],['Contact','#contact']].map(([name,href])=><a key={name} href={href}>{name}</a>)}</nav><div className="sl-navigation-actions"><Link href="/auth/signup" className="sl-sign-up">Sign up</Link><Link href={creatorHref} className="sl-button sl-primary sl-nav-start">Get started<ArrowUpRight/></Link><button ref={menuToggle} type="button" className="sl-icon-button sl-mobile-toggle" aria-label={menuOpen?'Close navigation':'Open navigation'} aria-expanded={menuOpen} aria-controls="sl-mobile-menu" onClick={()=>setMenuOpen(open=>!open)}>{menuOpen?<X/>:<Menu/>}</button></div>
   <nav id="sl-mobile-menu" className="sl-mobile-menu" aria-label="Mobile navigation" hidden={!menuOpen}>{[['Invoice builder',creatorHref],['Features','#features'],['Templates','#templates'],['Pricing','#pricing'],['Contact','#contact']].map(([name,href])=><a key={name} href={href} onClick={()=>setMenuOpen(false)}>{name}<ArrowUpRight/></a>)}<Link href="/auth/signup" onClick={()=>setMenuOpen(false)}>Sign up<ArrowUpRight/></Link><Link href={creatorHref} className="sl-button sl-primary" onClick={()=>setMenuOpen(false)}>Get started<ArrowUpRight/></Link></nav>
  </div></header>

  <main id="main-content">
   <section className="sl-hero sl-shell" aria-labelledby="sl-hero-heading"><a href="#templates" className="sl-announcement"><span>New</span>SmartInvoice V2 is coming — view new invoices<ArrowUpRight/></a><h1 id="sl-hero-heading">Invoice smarter.<br/>Get paid faster.</h1><p>Make every invoice feel like your business.<br className="sl-desktop-break"/> Create a free PDF, then keep your customers and work together.</p><div className="sl-hero-actions"><a href="#pricing" className="sl-button sl-secondary">See pricing<ChevronRight/></a><Link href={creatorHref} className="sl-button sl-primary">Create free invoice<ArrowUpRight/></Link></div><span className="sl-hero-footnote">Start with a free invoice. No account needed for your first PDF.</span></section>
   <figure className="sl-shell sl-hero-stage sl-dashboard-showcase"><Link href="/dashboard" aria-label="Explore the SmartInvoice dashboard"><img src="/landing/dashboard-hero.webp" alt="SmartInvoice dashboard with example revenue, invoices, projects and tasks" width={1440} height={667} decoding="async" fetchPriority="high"/></Link></figure>

   <LandingOverview/>
   <FeatureShowcases/>

   <InvoiceDesignShowcase/>

   <section id="pricing" className="sl-section sl-shell"><SectionTitle center title="Choose your next step." description="Create your first invoice for free. Grow into a workspace when it makes sense."/><div className="sl-pricing-grid"><article className="sl-price-card"><div className="sl-plan-label">Free<span>Available now</span></div><div className="sl-plan-body"><p className="sl-plan-price">$0<small>to start</small></p><p>For a clear invoice and a PDF you can send yourself.</p><ul>{['Guest invoice creation','Editable designs and business logo','Tax, discounts and currency settings','PDF download'].map(item=><li key={item}><Check/>{item}</li>)}</ul><Link href={creatorHref} className="sl-button sl-secondary">Start creating<ArrowUpRight/></Link></div></article><article className="sl-price-card is-featured"><div className="sl-plan-label">Pro<span>Planned</span></div><div className="sl-plan-body"><p className="sl-plan-price sl-price-coming">In development</p><p>For independent businesses that want a more tailored workflow.</p><ul>{['Planned branding refinements','Planned reusable workflow tools','Paid limits to be announced','No paid checkout available yet'].map(item=><li key={item}><Check/>{item}</li>)}</ul><button type="button" onClick={()=>setPlan('Pro')} className="sl-button sl-primary">Explore planned Pro<ArrowUpRight/></button></div></article></div><div className="sl-pricing-team"><p>Thinking about a shared workspace?</p><button type="button" onClick={()=>setPlan('Team')}>Explore planned Team<ArrowUpRight aria-hidden="true"/></button></div><p className="sl-pricing-note">Pro and Team are previews, not active subscriptions. Prices and availability will be announced before checkout opens.</p></section>



   <section id="faq" className="sl-section sl-shell"><SectionTitle title="Good questions. Clear answers." description="A few things to know before your first invoice."/><div className="sl-faq-grid">{faqItems.map(([question,answer],index)=><article key={question}><h3><button type="button" aria-expanded={openFaq===index} aria-controls={`faq-answer-${index}`} onClick={()=>setOpenFaq(openFaq===index?null:index)}>{question}<Plus className={openFaq===index?'is-open':''}/></button></h3><div id={`faq-answer-${index}`} hidden={openFaq!==index}><p>{answer}</p></div></article>)}</div><div id="contact" className="sl-contact-row"><MessageCircle/><div><strong>Still have a question?</strong><p>Tell us what you’re trying to do. We’ll help you find the next step.</p></div><a href={supportHref} className="sl-button sl-primary">Contact us<ArrowUpRight/></a></div><p id="tax-note" className="sl-tax-note">SmartInvoice is not tax, accounting or legal advice. You are responsible for checking invoice accuracy and local requirements.</p></section>



  </main>

  <footer className="sl-footer sl-shell sl-footer-redesign">
   <div className="sl-footer-invitation"><div><span className="sl-footer-kicker">Your next invoice starts here</span><h2>Good work.<br/>Beautifully invoiced.</h2></div><div><p>Your details, your style.<br/>Ready to send in a few simple steps.</p><Link href={creatorHref} className="sl-button sl-primary">Create a free invoice<ArrowUpRight/></Link></div></div>
   <div className="sl-footer-directory"><div className="sl-footer-identity"><Brand/><p>Invoicing and everyday business,<br/>in one thoughtful workspace.</p><a href={supportHref}>Let’s talk<ArrowUpRight aria-hidden="true"/></a></div><nav className="sl-footer-links" aria-label="Footer navigation">{[{title:'Product',links:[['Invoice builder',creatorHref],['Templates','#templates'],['Pricing','#pricing'],['Dashboard','/dashboard']]},{title:'Resources',links:[['Common questions','#faq'],['Workspace help','/dashboard/help'],['Contact',supportHref]]},{title:'Your workspace',links:[['Sign in','/auth/login'],['Create an account','/auth/signup'],['Customers','/dashboard/clients'],['Projects','/dashboard/projects']]}].map(column=><div key={column.title}><h3>{column.title}</h3>{column.links.map(([name,href])=>href.startsWith('/')?<Link key={name} href={href}>{name}</Link>:<a key={name} href={href}>{name}</a>)}</div>)}</nav></div>
   <div className="sl-footer-meta"><span>© {new Date().getFullYear()} SmartInvoice</span><nav aria-label="Legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><a href="#tax-note">Tax disclaimer</a></nav><a href="#top">Back to top<ArrowUp aria-hidden="true"/></a></div>
  </footer>

  <Dialog open={Boolean(plan)} onOpenChange={open=>{if(!open)setPlan(null);}}><DialogContent className="sl-plan-dialog" data-theme="dark"><DialogHeader><DialogTitle>{plan} is taking shape.</DialogTitle><DialogDescription>This is a preview of a planned offering. Pricing, limits and availability have not been announced, and this does not start a paid subscription.</DialogDescription></DialogHeader><p>Tell us about your workflow so we can understand what would be useful for you.</p><a href={`${supportHref}?subject=${encodeURIComponent(`SmartInvoice ${plan} enquiry`)}`} className="sl-button sl-primary">Ask about {plan}<ArrowUpRight/></a><button type="button" className="sl-button sl-secondary" onClick={()=>setPlan(null)}>Keep exploring</button></DialogContent></Dialog>
 </div>;
}
