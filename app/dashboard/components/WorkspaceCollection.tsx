'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { FileText, Globe2, Package, Plus, Search, Pencil, Copy, Archive, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import RuneyPageOverview from './RuneyPageOverview';
import { WorkspacePageHeader } from './WorkspacePageHeader';

type RecordItem = { id: string; name: string; description: string; amount: number; currency: string; status: string; client: string; date: string };
const definitions = {
  products: { title: 'Product Catalog', singular: 'product', description: 'Manage reusable line items for invoices, quotes and proposals.', icon: Package, statuses: ['Active', 'Archived'], fields: ['Name', 'Description', 'Rate'] },
  pages: { title: 'Pages', singular: 'page', description: 'A space for project briefs, client notes, and shared knowledge.', icon: Globe2, statuses: ['Draft', 'Published', 'Archived'], fields: ['Page title', 'Page content', ''] },
  quotes: { title: 'Quotes', singular: 'quote', description: 'Track quoted value, acceptance and pipeline.', icon: FileText, statuses: ['Draft', 'Sent', 'Accepted', 'Declined', 'Archived'], fields: ['Quote title', 'Scope of work', 'Amount'] },
};
const blank: Omit<RecordItem, 'id'> = { name: '', description: '', amount: 0, currency: 'USD', status: 'Draft', client: '', date: '' };

export default function WorkspaceCollection() {
  const pathname = usePathname();
  const kind = pathname.split('/').pop() as keyof typeof definitions;
  const definition = definitions[kind];
  const [records, setRecords] = useState<RecordItem[]>([]);
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [editor, setEditor] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState(blank);
  const [storageError, setStorageError] = useState('');
  const key = `smartinvoice-frontend-${kind}-v1`;
  useEffect(() => {
    setReady(false);
    try { const saved = JSON.parse(localStorage.getItem(key) || '[]'); setRecords(Array.isArray(saved) ? saved : []); } catch { setRecords([]); }
    setReady(true);
  }, [key]);
  const persist = (next: RecordItem[]) => {
    setRecords(next);
    try { localStorage.setItem(key, JSON.stringify(next)); setStorageError(''); } catch { setStorageError('Browser storage is unavailable. Keep this page open to retain your changes.'); }
  };
  const visible = useMemo(() => records.filter((item) => (filter === 'All' ? item.status !== 'Archived' : item.status === filter) && `${item.name} ${item.client} ${item.description}`.toLowerCase().includes(query.toLowerCase())), [records, query, filter]);
  if (!definition) return null;
  const Icon = definition.icon;
  const detail = records.find((item) => item.id === selected);
  function open(item?: RecordItem) { setEditing(item?.id ?? null); setDraft(item ? { ...item } : { ...blank, status: definition.statuses[0] }); setEditor(true); }
  function save() {
    if (!draft.name.trim()) return;
    const entry: RecordItem = { ...draft, name: draft.name.trim(), id: editing || crypto.randomUUID() };
    persist(editing ? records.map((item) => item.id === editing ? entry : item) : [entry, ...records]);
    setEditor(false);
  }
  const money = (amount: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);
  return <div className="workspace-page space-y-6">
    <WorkspacePageHeader title={definition.title} description={definition.description} actions={<Button onClick={() => open()} className="h-9 rounded-full bg-zinc-100 px-4 text-xs font-medium text-zinc-950 hover:bg-white"><Plus className="mr-1.5 h-4 w-4"/>New {definition.singular}</Button>}/>

    {storageError && <p role="alert" className="text-xs text-amber-300">{storageError}</p>}
    {detail ? <section className="p-5 sm:p-7"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><button onClick={() => setSelected(null)} className="flex items-center gap-2 text-xs text-zinc-400 hover:text-white"><ArrowLeft className="h-3.5 w-3.5"/>All {definition.title.toLowerCase()}</button><Button onClick={() => open(detail)} variant="outline" className="h-8 rounded-full border-white/10 text-xs"><Pencil className="mr-2 h-3 w-3"/>Edit</Button></div><div className="flex items-start gap-4"><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#242424]"><Icon className="h-5 w-5 text-zinc-400"/></span><div><h2 className="text-2xl font-semibold tracking-tight">{detail.name}</h2><p className="mt-2 text-xs text-zinc-500">{detail.status}{detail.client && ` · ${detail.client}`}{detail.date && ` · ${detail.date}`}</p></div></div><div className="mt-8 whitespace-pre-wrap text-sm leading-7 text-zinc-300">{detail.description || 'No description added.'}</div>{kind !== 'pages' && <div className="mt-8 border-t border-white/[.06] pt-5"><p className="text-xs text-zinc-500">{kind === 'quotes' ? 'Estimated total' : 'Unit price'}</p><p className="mt-2 text-3xl font-semibold">{money(detail.amount, detail.currency)}</p></div>}</section> : <>
      {kind === 'quotes' && <RuneyPageOverview kind="quotes" records={records} />}
      <section className="overflow-hidden"><div className="flex flex-col gap-4 border-b border-white/[.06] p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"><div className="flex flex-wrap gap-1">{['All', ...definition.statuses].map((status) => <button key={status} onClick={() => setFilter(status)} aria-pressed={filter === status} className={`rounded-full px-3 py-1.5 text-xs ${filter === status ? 'bg-[#2b2b2b] text-white' : 'text-zinc-500 hover:text-zinc-200'}`}>{status}</button>)}</div><label className="flex h-9 items-center gap-2 rounded-full border border-white/[.07] bg-[#101010] px-3"><Search className="h-3.5 w-3.5 text-zinc-500"/><input aria-label={`Search ${definition.title}`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${definition.singular}s...`} className="min-h-0 !border-0 !bg-transparent text-xs outline-none"/></label></div>
      {!ready ? <p className="p-12 text-center text-xs text-zinc-500">Loading your workspace…</p> : visible.length ? <div className="divide-y divide-white/[.05]">{visible.map((item) => <article key={item.id} className="flex flex-wrap items-center gap-3 p-4 transition hover:bg-white/[.02] sm:px-5"><button onClick={() => setSelected(item.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[.06] bg-[#202020]"><Icon className="h-4 w-4 text-zinc-400"/></span><span className="min-w-0"><span className="block truncate text-sm font-medium">{item.name}</span><span className="mt-1 block max-w-xs truncate text-xs text-zinc-500">{item.client || item.description || 'No description'}</span></span></button><span className="rounded-full bg-white/[.04] px-2.5 py-1 text-[10px] text-zinc-400">{item.status}</span>{kind !== 'pages' && <span className="min-w-20 text-right text-xs text-zinc-300">{money(item.amount, item.currency)}</span>}<div className="flex gap-1"><button title="Edit" aria-label={`Edit ${item.name}`} onClick={() => open(item)} className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"><Pencil className="h-3.5 w-3.5"/></button><button title="Duplicate" aria-label={`Duplicate ${item.name}`} onClick={() => persist([{ ...item, id: crypto.randomUUID(), name: `${item.name} (copy)` }, ...records])} className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"><Copy className="h-3.5 w-3.5"/></button><button title={item.status === 'Archived' ? 'Restore' : 'Archive'} aria-label={`Archive or restore ${item.name}`} onClick={() => persist(records.map((r) => r.id === item.id ? { ...r, status: item.status === 'Archived' ? definition.statuses[0] : 'Archived' } : r))} className="rounded-lg p-2 text-zinc-500 hover:bg-white/5 hover:text-zinc-200"><Archive className="h-3.5 w-3.5"/></button></div></article>)}</div> : <div className="flex min-h-72 flex-col items-center justify-center p-8 text-center"><span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/[.06] bg-[#1d1d1d]"><Icon className="h-6 w-6 text-zinc-500"/></span><h2 className="mt-5 text-sm font-medium">{query ? 'No results found' : `Your ${definition.singular}s start here`}</h2><p className="mt-2 max-w-xs text-xs leading-5 text-zinc-500">{query ? 'Try a different search or status filter.' : definition.description}</p><Button onClick={() => open()} variant="outline" className="mt-5 h-8 rounded-full border-white/10 bg-[#222] text-xs"><Plus className="mr-1.5 h-3 w-3"/>Create {definition.singular}</Button></div>}</section>
    </>}
    <Dialog open={editor} onOpenChange={setEditor}><DialogContent className="max-h-[90vh] overflow-y-auto rounded-3xl border-white/10 bg-[#171717] p-6 text-zinc-100"><DialogHeader><DialogTitle className="text-xl font-semibold">{editing ? 'Edit' : 'New'} {definition.singular}</DialogTitle><DialogDescription className="text-xs text-zinc-500">{definition.description}</DialogDescription></DialogHeader><form onSubmit={(e) => { e.preventDefault(); save(); }} className="mt-3 space-y-4"><label className="block text-xs text-zinc-400">{definition.fields[0]}<input autoFocus required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#101010] px-3 text-sm text-white outline-none focus:border-zinc-500"/></label>{kind === 'quotes' && <label className="block text-xs text-zinc-400">Customer<input value={draft.client} onChange={(e) => setDraft({ ...draft, client: e.target.value })} className="mt-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#101010] px-3 text-sm text-white"/></label>}<label className="block text-xs text-zinc-400">{definition.fields[1]}<textarea rows={kind === 'pages' ? 10 : 4} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-2 w-full rounded-xl border border-zinc-700 bg-[#101010] p-3 text-sm leading-6 text-white outline-none focus:border-zinc-500"/></label>{kind !== 'pages' && <div className="grid grid-cols-2 gap-4"><label className="text-xs text-zinc-400">{definition.fields[2]}<input type="number" min="0" step="0.01" value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value) })} className="mt-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#101010] px-3 text-sm text-white"/></label><label className="text-xs text-zinc-400">Currency<select value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value })} className="mt-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#101010] px-3 text-sm text-white">{['USD','EUR','GBP','INR','CAD','AUD'].map((currency) => <option key={currency}>{currency}</option>)}</select></label></div>}<div className="grid grid-cols-2 gap-4"><label className="text-xs text-zinc-400">Status<select value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })} className="mt-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#101010] px-3 text-sm text-white">{definition.statuses.map((status) => <option key={status}>{status}</option>)}</select></label>{kind === 'quotes' && <label className="text-xs text-zinc-400">Valid until<input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} className="mt-2 h-10 w-full rounded-xl border border-zinc-700 bg-[#101010] px-3 text-sm text-white"/></label>}</div><div className="flex justify-end gap-2 border-t border-white/[.06] pt-5"><Button type="button" variant="ghost" onClick={() => setEditor(false)} className="rounded-full text-xs text-zinc-400">Cancel</Button><Button disabled={!draft.name.trim()} className="rounded-full bg-zinc-100 text-xs text-zinc-950 hover:bg-white">Save {definition.singular}</Button></div></form></DialogContent></Dialog>
  </div>;
}
