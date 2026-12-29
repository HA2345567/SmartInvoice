'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const groups = ['Invoicing', 'Client work', 'Business tools', 'Workspace'] as const;
type Group = typeof groups[number];
type Feature = { id: string; title: string; copy: string; group: Group; background: string };
const features: Feature[] = [
  { id:'create', title:'Your invoice, down to the last detail.', copy:'Add your business, customer and line items. Choose a design, adjust taxes and download a PDF.', group:'Invoicing', background:'blue-glass' },
  { id:'invoices', title:'Every invoice has its place.', copy:'Review drafts, sent invoices and recorded payments, with collections and outstanding balances in view.', group:'Invoicing', background:'viridian-rays' },
  { id:'proposals', title:'Give the next project a clear beginning.', copy:'Put the scope, line items and terms into a proposal, then follow its status from draft to decision.', group:'Invoicing', background:'sunrise-rays' },
  { id:'quotes', title:'Make the estimate easy to understand.', copy:'Build an itemized quote and keep quoted value, acceptance and your pipeline together.', group:'Invoicing', background:'amber-dunes' },
  { id:'products', title:'Keep your regular work ready to reuse.', copy:'Save products and services in your browser, with descriptions, quantities and prices for the next document.', group:'Invoicing', background:'ember-dunes' },
  { id:'projects', title:'A home for the work behind the invoice.', copy:'Organize projects by customer, track delivery status and keep budgets and tasks close at hand.', group:'Client work', background:'redwood-forest' },
  { id:'tasks', title:'Know what needs your attention next.', copy:'Move tasks from to do to done, with project context, priorities and due dates alongside them.', group:'Client work', background:'alpine-pattern' },
  { id:'time', title:'Let the hours stay connected to the work.', copy:'Track time against a project and optional task, with an hourly rate and a record of billable entries.', group:'Client work', background:'blue-glass' },
  { id:'clients', title:'Remember the details that matter.', copy:'Keep customer contact details and billing information together, ready for your next invoice or project.', group:'Client work', background:'viridian-rays' },
  { id:'pages', title:'Room for the thinking, too.', copy:'Write project briefs, meeting notes and specifications in rich documents saved in your browser.', group:'Client work', background:'cloud-trails' },
  { id:'expenses', title:'Keep spending in the picture.', copy:'Record expenses, vendors and categories, then review spending over the period you choose.', group:'Business tools', background:'amber-dunes' },
  { id:'reports', title:'Step back and see the whole business.', copy:'Review revenue, expenses, profit and customer activity, with accounting reports one step away.', group:'Business tools', background:'viridian-rays' },
  { id:'tax', title:'Bring the tax details into view.', copy:'Review taxable amounts and collected tax by period. Export a summary to support your own checks.', group:'Business tools', background:'sunrise-rays' },
  { id:'reminders', title:'Follow up with the right context.', copy:'Review overdue invoices, reminder activity and the accounts that may need your attention.', group:'Business tools', background:'ember-dunes' },
  { id:'analytics', title:'Understand the patterns in your work.', copy:'Explore invoice performance, customer value and cash flow indicators from your workspace records.', group:'Business tools', background:'blue-glass' },
  { id:'agent', title:'Review the next payment action.', copy:'Open the AI payment workspace to inspect overdue items and suggested follow-up actions.', group:'Workspace', background:'cloud-trails' },
  { id:'settings', title:'Make the workspace feel like yours.', copy:'Find business details, branding, invoicing preferences and the settings for your everyday workflow.', group:'Workspace', background:'alpine-pattern' },
  { id:'help', title:'Find your way, at your own pace.', copy:'Browse practical guides to customers, projects, documents and workspace settings.', group:'Workspace', background:'redwood-forest' },
];

const featureImage=(id:string)=>{
  const v:Record<string,string>={products:'products-retake',create:'create-retina',invoices:'invoices-retake',proposals:'proposals-retake',quotes:'quotes-retake'};
  return `/landing/features/${id}.webp${v[id]?`?v=${v[id]}`:''}`;
};

export default function FeatureShowcases() {
  const [group, setGroup] = useState<Group | 'All'>('Invoicing');
  const [preview, setPreview] = useState<Feature | null>(null);
  const visible = features.filter(feature => group === 'All' || feature.group === group);
  return <section className="sl-section sl-shell sl-restored-feature-tour" aria-labelledby="sl-tour-heading">
    <div className="sl-section-title"><h2 id="sl-tour-heading">Every invoice, from first draft<br/>to the final payment.</h2><p>Explore the tools that keep your everyday business moving.</p></div>
    <div className="sl-product-tour">
      <div className="sl-tour-filters" role="group" aria-label="Explore features by area">
        {(['All', ...groups] as const).map(value => <button key={value} type="button" aria-pressed={group === value} aria-controls="sl-tour-grid" onClick={() => setGroup(value)}>{value}<span>{value === 'All' ? features.length : features.filter(feature => feature.group === value).length}</span></button>)}
      </div>
      <p className="sl-tour-count" role="status">{visible.length} page previews · {group === 'All' ? 'The complete workspace' : group}</p>
      <div id="sl-tour-grid" className="sl-tour-grid">
        {visible.map((feature, index) => <article className="sl-tour-card" data-feature={feature.id} key={feature.id}>
          <button type="button" className="sl-tour-art" style={feature.id === 'create' ? undefined : {backgroundImage:`url('/landing/backgrounds/${feature.background}.webp')`}} onClick={() => setPreview(feature)} aria-label={`Enlarge ${feature.id === 'create' ? 'invoice creator' : feature.id} screenshot`}>
            <img src={featureImage(feature.id)} alt={`${feature.id === 'create' ? 'Invoice creator' : feature.id} page in SmartInvoice`} width={1272} height={900} loading="lazy" decoding="async"/>
          </button>
          <div className="sl-tour-caption"><div className="sl-tour-label"><span>{String(index + 1).padStart(2, '0')} / {feature.id === 'create' ? 'Invoice creator' : feature.id === 'clients' ? 'Customers' : feature.id === 'agent' ? 'AI workspace' : feature.id}</span></div><h3>{feature.title}</h3><p>{feature.copy}</p><Link href={`/dashboard/${feature.id}`}>Explore {feature.id === 'create' ? 'the invoice creator' : feature.id === 'clients' ? 'customers' : feature.id}<ArrowUpRight aria-hidden="true"/></Link></div>
        </article>)}
      </div>
    </div>
    <Dialog open={Boolean(preview)} onOpenChange={open => { if (!open) setPreview(null); }}><DialogContent className="sl-tour-dialog"><DialogHeader><DialogTitle>{preview?.title}</DialogTitle><DialogDescription>{preview?.copy}</DialogDescription></DialogHeader>{preview && <img src={featureImage(preview.id)} alt={`Expanded ${preview.id} page`}/>}</DialogContent></Dialog>
  </section>;
}
