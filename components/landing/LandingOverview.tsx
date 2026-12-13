import Link from 'next/link';
import { ArrowUpRight, FilePenLine, Users, Wallet } from 'lucide-react';

const pillars = [
  {icon:FilePenLine,title:'Make it your invoice.',copy:'Start with a design, add your details and bring your business into every document.',href:'/dashboard/create',action:'Open invoice builder'},
  {icon:Users,title:'Keep the work together.',copy:'Connect your customers, projects and tracked time with the work you’re billing for.',href:'/dashboard/projects',action:'Explore your workspace'},
  {icon:Wallet,title:'Know where things stand.',copy:'Review sent invoices, outstanding balances and recorded payments in one place.',href:'/dashboard/invoices',action:'Explore invoices'},
];

export function LandingOverview(){return <section id="features" className="sl-section sl-shell sl-overview">
  <div className="sl-section-title"><h2>Three ways SmartInvoice<br/>moves work forward.</h2></div>
  <div className="sl-overview-grid">{pillars.map(({icon:Icon,...item})=><article key={item.title}>
    <div className="sl-overview-copy"><Icon aria-hidden="true"/><h3>{item.title}</h3><p>{item.copy}</p></div>
    <Link href={item.href} className="sl-overview-action">{item.action}<ArrowUpRight aria-hidden="true"/></Link>
  </article>)}</div>
</section>;}
