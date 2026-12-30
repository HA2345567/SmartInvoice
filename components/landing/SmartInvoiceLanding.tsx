'use client';

import { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUp, ArrowUpRight, ChevronRight, Menu, MessageCircle, Plus, X } from 'lucide-react';
import WorkspacePricing from './WorkspacePricing';
import { faqItems } from './landing-data';
import FeatureShowcases from './FeatureShowcases';
import { LandingOverview } from './LandingOverview';
import InvoiceDesignShowcase from './InvoiceDesignShowcase';
import './smartinvoice-landing.css';
import './landing-refinements.css';
import './landing-structure.css';
import './landing-bento.css';

const creatorHref='/dashboard/create';
const supportHref='mailto:supply@smartinvoice.dev';

function Brand(){return <Link href="/" className="sl-brand" aria-label="SmartInvoice home"><span><img src="/brand/pixel-s.svg" alt="" width={21} height={21}/></span>SmartInvoice</Link>;}
function SectionTitle({title,description,center=false}:{title:React.ReactNode;description?:string;center?:boolean}){return <div className={`sl-section-title${center?' is-centered':''}`}><h2>{title}</h2>{description&&<p>{description}</p>}</div>;}

export default function SmartInvoiceLanding(){
 const [menuOpen,setMenuOpen]=useState(false);
 const [openFaq,setOpenFaq]=useState<number|null>(null);
 const menuToggle=useRef<HTMLButtonElement>(null);

 useEffect(()=>{if(!menuOpen)return;const close=(event:globalThis.KeyboardEvent)=>{if(event.key==='Escape'){setMenuOpen(false);menuToggle.current?.focus();}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[menuOpen]);
 return <div className="si-site" data-theme="dark" id="top">
  <a href="#main-content" className="sl-skip-link">Skip to content</a>
  <header className="sl-navigation"><div className="sl-shell sl-navigation-inner"><Brand/><nav className="sl-nav-links" aria-label="Main navigation">{[['Invoice builder',creatorHref],['Features','#features'],['Templates','#templates'],['Pricing','#pricing'],['Contact','#contact']].map(([name,href])=><a key={name} href={href}>{name}</a>)}</nav><div className="sl-navigation-actions"><Link href="/auth/signup" className="sl-sign-up">Sign up</Link><Link href={creatorHref} className="sl-button sl-primary sl-nav-start">Get started<ArrowUpRight/></Link><button ref={menuToggle} type="button" className="sl-icon-button sl-mobile-toggle" aria-label={menuOpen?'Close navigation':'Open navigation'} aria-expanded={menuOpen} aria-controls="sl-mobile-menu" onClick={()=>setMenuOpen(open=>!open)}>{menuOpen?<X/>:<Menu/>}</button></div>
   <nav id="sl-mobile-menu" className="sl-mobile-menu" aria-label="Mobile navigation" hidden={!menuOpen}>{[['Invoice builder',creatorHref],['Features','#features'],['Templates','#templates'],['Pricing','#pricing'],['Contact','#contact']].map(([name,href])=><a key={name} href={href} onClick={()=>setMenuOpen(false)}>{name}<ArrowUpRight/></a>)}<Link href="/auth/signup" onClick={()=>setMenuOpen(false)}>Sign up<ArrowUpRight/></Link><Link href={creatorHref} className="sl-button sl-primary" onClick={()=>setMenuOpen(false)}>Get started<ArrowUpRight/></Link></nav>
  </div></header>

  <main id="main-content">
   <section className="sl-hero sl-shell" aria-labelledby="sl-hero-heading"><a href="#templates" className="sl-announcement"><span>New</span>Explore SmartInvoice V2 — view invoice designs<ArrowUpRight/></a><h1 id="sl-hero-heading">Invoice smarter.<br/>Get paid faster.</h1><p>Make every invoice feel like your business.<br className="sl-desktop-break"/> Create a free PDF, then keep your customers and work together.</p><div className="sl-hero-actions"><a href="#pricing" className="sl-button sl-secondary">See pricing<ChevronRight/></a><Link href={creatorHref} className="sl-button sl-primary">Create free invoice<ArrowUpRight/></Link></div><span className="sl-hero-footnote">Start with a free invoice. No account needed for your first PDF.</span></section>
   <figure className="sl-shell sl-hero-stage sl-dashboard-showcase"><Link href="/dashboard" aria-label="Explore the SmartInvoice dashboard"><img src="/landing/dashboard-hero.webp?v=hero-studio-north" alt="SmartInvoice dashboard with example revenue, invoices, projects and tasks" width={1024} height={569} decoding="async" fetchPriority="high"/></Link></figure>

   <LandingOverview/>
   <FeatureShowcases/>

   <InvoiceDesignShowcase/>

   <WorkspacePricing/>



   <section id="faq" className="sl-section sl-shell"><SectionTitle title="Good questions. Clear answers." description="A few things to know before your first invoice."/><div className="sl-faq-grid">{faqItems.map(([question,answer],index)=><article key={question}><h3><button type="button" aria-expanded={openFaq===index} aria-controls={`faq-answer-${index}`} onClick={()=>setOpenFaq(openFaq===index?null:index)}>{question}<Plus className={openFaq===index?'is-open':''}/></button></h3><div id={`faq-answer-${index}`} hidden={openFaq!==index}><p>{answer}</p></div></article>)}</div><div id="contact" className="sl-contact-row"><MessageCircle/><div><strong>Still have a question?</strong><p>Tell us what you’re trying to do. We’ll help you find the next step.</p></div><a href={supportHref} className="sl-button sl-primary">Contact us<ArrowUpRight/></a></div><p id="tax-note" className="sl-tax-note">SmartInvoice is not tax, accounting or legal advice. You are responsible for checking invoice accuracy and local requirements.</p></section>



  </main>

  <footer className="sl-footer sl-shell sl-footer-redesign">
   <div className="sl-footer-invitation"><div><span className="sl-footer-kicker">Your next invoice starts here</span><h2>Good work.<br/>Beautifully invoiced.</h2></div><div><p>Your details, your style.<br/>Ready to send in a few simple steps.</p><Link href={creatorHref} className="sl-button sl-primary">Create a free invoice<ArrowUpRight/></Link></div></div>
   <div className="sl-footer-directory"><div className="sl-footer-identity"><Brand/><p>Invoicing and everyday business,<br/>in one thoughtful workspace.</p><a href={supportHref}>Let’s talk<ArrowUpRight aria-hidden="true"/></a></div><nav className="sl-footer-links" aria-label="Footer navigation">{[{title:'Product',links:[['Invoice builder',creatorHref],['Templates','#templates'],['Pricing','#pricing'],['Dashboard','/dashboard']]},{title:'Resources',links:[['Common questions','#faq'],['Workspace help','#faq'],['Contact',supportHref]]},{title:'Your workspace',links:[['Sign in','/auth/login'],['Create an account','/auth/signup'],['Customers','/dashboard/clients'],['Projects','/dashboard/projects']]}].map(column=><div key={column.title}><h3>{column.title}</h3>{column.links.map(([name,href])=>href.startsWith('/')?<Link key={name} href={href}>{name}</Link>:<a key={name} href={href}>{name}</a>)}</div>)}</nav></div>
   <div className="sl-footer-meta"><span>© {new Date().getFullYear()} SmartInvoice</span><nav aria-label="Legal"><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link><a href="#tax-note">Tax disclaimer</a></nav><a href="#top">Back to top<ArrowUp aria-hidden="true"/></a></div>
  </footer>

 </div>;
}
