import Link from 'next/link';
import {FileText} from 'lucide-react';
import {documentMoney} from '@/lib/document-currency';

export type ActivityDocument = {id:string;kind:string;title:string;status:string;amount:number;currency:string;date?:string;href:string};
export function RecentDocumentActivity({documents}:{documents:ActivityDocument[]}) {
  const latest=[...documents].sort((a,b)=>new Date(b.date||0).getTime()-new Date(a.date||0).getTime());
  return <section className="reference-panel reference-latest-activity"><h2 className="text-base font-semibold">Latest Activity</h2><p className="mt-1 text-xs text-zinc-400">All {latest.length} invoices, quotes, proposals and expenses in chronological order</p><div className="reference-activity-cards">{latest.map(item=><Link key={`${item.kind}-${item.id}`} href={item.href} className="reference-activity-card"><div className="flex items-center justify-between gap-4"><span className="reference-document-kind">{item.kind}</span><span className={`reference-document-status status-${item.status.toLowerCase()}`}>{item.status}</span></div><span className="reference-avatar mt-6"><FileText size={16}/></span><h3 className="mt-3 truncate text-xs font-semibold">{item.title}</h3><strong className="mt-1 block text-lg tracking-tight">{documentMoney(item.amount,item.currency)}</strong><span className="mt-1 block text-[11px] text-zinc-400">{item.date?new Date(item.date).toLocaleDateString('en-US',{month:'short',day:'numeric'}):'Date not set'}</span></Link>)}</div>{!latest.length&&<div className="flex min-h-32 items-center justify-center text-center text-xs text-zinc-400">Your saved documents and expenses will appear here.</div>}</section>;
}
