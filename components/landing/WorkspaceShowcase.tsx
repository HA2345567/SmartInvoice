'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChartNoAxesCombined, FolderKanban, Users } from 'lucide-react';
const views = [
  { id:'overview', title:'See where the month stands.', label:'Cash flow', icon:ChartNoAxesCombined, image:'/landing/dashboard-workspace.webp', href:'/dashboard', copy:'Revenue, open invoices and recent activity. A clear starting point for the decisions ahead.' },
  { id:'work', title:'Keep the next delivery moving.', label:'Projects & tasks', icon:FolderKanban, image:'/landing/features/projects.webp', href:'/dashboard/projects', copy:'Customer projects, budgets and delivery status stay together, with tasks ready for the next step.' },
  { id:'customers', title:'Keep the relationship in view.', label:'Customers', icon:Users, image:'/landing/features/clients.webp', href:'/dashboard/clients', copy:'Find contact and billing details when you need them, and bring them straight into your next document.' },
];
export default function WorkspaceShowcase() {
  const [selected,setSelected]=useState(0);
  const current=views[selected];
  return <section id="workspace" className="sl-section sl-shell sl-workspace-showcase">
    <div className="sl-section-title is-centered"><span className="sl-eyebrow">A little more perspective</span><h2>Your business, at a glance.<br/>Your next step, in focus.</h2><p>Less searching between pages. More clarity about what comes next.</p></div>
    <div className="sl-workspace-view-switch" role="group" aria-label="Explore your workspace">{views.map((view,index)=><button type="button" key={view.id} aria-pressed={selected===index} aria-controls="sl-workspace-view" onClick={()=>setSelected(index)}><view.icon aria-hidden="true"/>{view.label}</button>)}</div>
    <div id="sl-workspace-view" className="sl-workspace-view"><div className="sl-workspace-art"><img key={current.image} src={current.image} alt={`${current.label} in the current SmartInvoice workspace, with example records`} width={1440} height={1050} loading="lazy" decoding="async"/></div><div className="sl-workspace-detail"><span className="sl-eyebrow">{current.label}</span><h3>{current.title}</h3><p>{current.copy}</p><Link href={current.href} className="sl-button sl-primary">Open {current.label.toLowerCase()}<ArrowUpRight aria-hidden="true"/></Link></div></div>
    <div className="sl-workspace-footnotes"><span>Documents and payments in context.</span><span>Work organized around your customers.</span><span>A place for the next step.</span></div>
  </section>;
}
