'use client';

import { useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, CircleHelp, Globe2, Package, Plus, Search, Sparkles, Quote } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { MacIcon } from '@/components/ui/mac-icon';

type HubItem = { name: string; detail: string; value: string; status: string };

const hubs = {
  '/dashboard/products': {
    icon: Package, eyebrow: 'CATALOG', title: 'Products & services', description: 'Keep your services and pricing ready to add to invoices, quotes, and proposals.', action: 'Add product', search: 'Search products and services', stats: [['Catalog items', '12'], ['Active', '10'], ['Recently used', '4']],
    items: [
      { name: 'Brand identity package', detail: 'Design · Fixed price', value: '$1,800.00', status: 'Active' },
      { name: 'Product design', detail: 'Design · Hourly', value: '$125.00 / hr', status: 'Active' },
      { name: 'Web development', detail: 'Development · Hourly', value: '$150.00 / hr', status: 'Active' },
      { name: 'Monthly maintenance', detail: 'Support · Recurring', value: '$350.00 / mo', status: 'Active' },
    ],
  },
  '/dashboard/pages': {
    icon: Globe2, eyebrow: 'CLIENT EXPERIENCE', title: 'Pages', description: 'Share polished client-facing pages for proposals, invoices, and project updates.', action: 'Create page', search: 'Search your pages', stats: [['Published pages', '3'], ['Views this month', '128'], ['Engagement', '68%']],
    items: [
      { name: 'Studio overview', detail: 'Public page · Updated 2 days ago', value: '84 views', status: 'Published' },
      { name: 'Project handoff', detail: 'Client portal · Updated 1 week ago', value: '32 views', status: 'Published' },
      { name: 'Creative services', detail: 'Service page · Updated May 18', value: '12 views', status: 'Draft' },
    ],
  },
  '/dashboard/quotes': {
    icon: Quote, eyebrow: 'SALES', title: 'Quotes', description: 'Prepare clear estimates, share them with clients, and turn approved work into invoices.', action: 'New quote', search: 'Search quotes', stats: [['Open quotes', '4'], ['Accepted', '8'], ['Conversion rate', '72%']],
    items: [
      { name: 'Website redesign estimate', detail: 'Horizon Retail Group · Sent Jun 8', value: '$4,800.00', status: 'Sent' },
      { name: 'Brand identity package', detail: 'Northstar Studio · Viewed Jun 6', value: '$2,400.00', status: 'Viewed' },
      { name: 'Monthly support plan', detail: 'Acme Creative · Draft', value: '$850.00', status: 'Draft' },
    ],
  },
} satisfies Record<string, { icon: typeof Package; eyebrow: string; title: string; description: string; action: string; search: string; stats: string[][]; items: HubItem[] }>;

const helpArticles = [
  ['Create and send your first invoice', 'Invoices · 4 min read'],
  ['Add a client to your workspace', 'Clients · 2 min read'],
  ['Set up taxes and payment terms', 'Settings · 5 min read'],
  ['Track project time and expenses', 'Projects · 3 min read'],
  ['Customize your invoice appearance', 'Invoices · 3 min read'],
  ['Export your business reports', 'Reports · 2 min read'],
];

export default function RuneyFeatureHub() {
  const pathname = usePathname();
  const [query, setQuery] = useState('');
  const [items, setItems] = useState<HubItem[]>(hubs[pathname as keyof typeof hubs]?.items ?? []);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState('');
  const isHelp = pathname === '/dashboard/help';
  const hub = hubs[pathname as keyof typeof hubs];
  const matches = useMemo(() => items.filter((item) => `${item.name} ${item.detail}`.toLowerCase().includes(query.toLowerCase())), [items, query]);
  const filteredArticles = helpArticles.filter(([title, category]) => `${title} ${category}`.toLowerCase().includes(query.toLowerCase()));

  if (isHelp) return <div className="space-y-6 pb-10">
    <div className="flex flex-col gap-5 pt-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[10px] font-medium uppercase tracking-[.16em] text-zinc-500">SUPPORT</p><h1 className="text-[28px] font-semibold tracking-tight text-white">How can we help?</h1><p className="mt-2 text-sm text-zinc-400">Find answers, learn the workspace, and get back to work.</p></div><Button asChild variant="outline" className="h-9 rounded-full border-white/10 bg-[#151515] text-zinc-200"><Link href="/dashboard/feedback">Contact support <ArrowUpRight className="ml-2 h-4 w-4" /></Link></Button></div>
    <Card><CardContent className="p-5 sm:p-7"><div className="relative mx-auto max-w-2xl"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"/><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search help articles..." className="h-12 rounded-xl border-white/[.08] bg-[#101010] pl-10 text-sm" /></div><div className="mt-7 grid gap-3 sm:grid-cols-2">{filteredArticles.map(([title, category]) => { const destination = category.startsWith('Invoices') ? '/dashboard/invoices' : category.startsWith('Clients') ? '/dashboard/clients' : category.startsWith('Projects') ? '/dashboard/projects' : category.startsWith('Reports') ? '/dashboard/reports' : '/dashboard/settings'; return <Link key={title} href={destination} className="group flex items-center justify-between rounded-xl border border-white/[.06] bg-[#111] p-4 transition hover:border-white/15 hover:bg-[#181818]"><div><p className="text-sm font-medium text-zinc-200">{title}</p><p className="mt-1 text-xs text-zinc-500">{category}</p></div><ArrowUpRight className="h-4 w-4 text-zinc-600 transition group-hover:text-zinc-300"/></Link>; })}</div></CardContent></Card>
    <div className="grid gap-4 sm:grid-cols-3">{[['Getting started', 'Set up your workspace and preferences'], ['Invoices & payments', 'Create documents and manage payments'], ['Projects & clients', 'Keep your client work organized']].map(([title, detail]) => <Card key={title}><CardContent className="p-5"><MacIcon icon={CircleHelp} tint="slate" size="md"/><h2 className="mt-4 text-sm font-semibold text-zinc-100">{title}</h2><p className="mt-1 text-xs leading-5 text-zinc-500">{detail}</p></CardContent></Card>)}</div>
  </div>;

  if (!hub) return null;
  const HubIcon = hub.icon;
  return <div className="space-y-6 pb-10">
    <div className="flex flex-col gap-4 pt-3 sm:flex-row sm:items-end sm:justify-between"><div><p className="mb-2 text-[10px] font-medium uppercase tracking-[.16em] text-zinc-500">{hub.eyebrow}</p><h1 className="text-[28px] font-semibold tracking-tight text-white">{hub.title}</h1><p className="mt-2 text-sm text-zinc-400">{hub.description}</p></div><Button onClick={() => setCreating((open) => !open)} className="h-9 rounded-full bg-zinc-100 px-4 text-xs font-medium text-zinc-950 hover:bg-white"><Plus className="mr-1.5 h-4 w-4"/>{hub.action}</Button></div>
    {creating && <Card><CardContent className="flex flex-col gap-3 p-4 sm:flex-row"><Input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) { setItems((current) => [{ name: draft.trim(), detail: 'New item · Just now', value: '—', status: 'Draft' }, ...current]); setDraft(''); setCreating(false); } }} placeholder={hub.title === 'Pages' ? 'Page name' : 'Product or service name'} className="h-10 bg-[#101010]"/><Button disabled={!draft.trim()} onClick={() => { setItems((current) => [{ name: draft.trim(), detail: 'New item · Just now', value: '—', status: 'Draft' }, ...current]); setDraft(''); setCreating(false); }} className="h-10 bg-zinc-100 text-zinc-950 hover:bg-white">Save</Button></CardContent></Card>}
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">{hub.stats.map(([label, value]) => <Card key={label}><CardContent className="p-4"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-100">{value}</p></CardContent></Card>)}</div>
    <Card><CardContent className="p-0"><div className="flex flex-col gap-3 border-b border-white/[.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex items-center gap-2"><MacIcon icon={HubIcon} tint="slate" size="sm"/><h2 className="text-sm font-semibold text-zinc-100">All {hub.title.toLowerCase()}</h2></div><div className="relative w-full sm:w-64"><Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"/><Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={hub.search} className="h-9 border-white/[.07] bg-[#101010] pl-9 text-xs"/></div></div><div className="divide-y divide-white/[.05]">{matches.map((item) => <div key={item.name} className="flex items-center gap-3 px-4 py-4 sm:px-5"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[.07] bg-[#1c1c1c]"><MacIcon icon={HubIcon} tint="slate" size="sm"/></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-zinc-200">{item.name}</p><p className="mt-1 truncate text-xs text-zinc-500">{item.detail}</p></div><span className="hidden rounded-full border border-white/[.07] bg-white/[.03] px-2.5 py-1 text-[10px] text-zinc-400 sm:inline-flex">{item.status}</span><span className="whitespace-nowrap text-xs font-medium text-zinc-300">{item.value}</span></div>)}{!matches.length && <div className="p-10 text-center"><Sparkles className="mx-auto h-5 w-5 text-zinc-600"/><p className="mt-3 text-sm text-zinc-400">No matching items</p></div>}</div></CardContent></Card>
  </div>;
}
