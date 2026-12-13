'use client';

import { useMemo, useState } from 'react';
import { CalendarDays, CheckCheck, CircleDollarSign, FileText, Users } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip, LineChart, Line } from 'recharts';

type Kind = 'customers' | 'invoices' | 'expenses' | 'quotes' | 'proposals';
type Row = { amount?: number | string; status?: string; date?: string; createdAt?: string; category?: string; currency?: string };
export default function RuneyPageOverview({ kind, records }: { kind: Kind; records: unknown[] }) {
  const [days, setDays] = useState(30);
  const [chart, setChart] = useState<'bar' | 'line'>('bar');
  const rows = records as Row[];
  const data = useMemo(() => {
    const now = new Date();
    const start = new Date(now); start.setDate(start.getDate() - days + 1); start.setHours(0,0,0,0);
    const period = rows.filter((row) => { const date = new Date(row.date || row.createdAt || ''); return date >= start && date <= now; });
    const sum = (items: Row[]) => items.reduce((total, item) => total + (Number(item.amount) || 0), 0);
    const paid = period.filter((r) => ['paid', 'accepted'].includes(r.status || ''));
    const lost = period.filter((r) => ['declined', 'rejected', 'expired'].includes(r.status || ''));
    const pending = period.filter((r) => !['paid','accepted','declined','rejected','expired'].includes(r.status || ''));
    const buckets = Array.from({length: Math.min(days, 30)}, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + Math.floor(i * days / Math.min(days,30))); return {date:d, name:d.toLocaleDateString('en-US',{month:'short',day:'numeric'}), total:0, paid:0, lost:0}; });
    period.forEach((r) => { const d = new Date(r.date || r.createdAt || ''); const index = Math.min(buckets.length - 1, Math.floor((d.getTime() - start.getTime()) / 86400000 * buckets.length / days)); if(index < 0) return; const amount=Number(r.amount)||0; buckets[index].total += amount; if(['paid','accepted'].includes(r.status||'')) buckets[index].paid+=amount; if(['declined','rejected','expired'].includes(r.status||'')) buckets[index].lost+=amount; });
    return {period, sum, paid, lost, pending, buckets};
  }, [rows, days]);
  const money = (value:number) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(value);
  const metric = kind === 'customers' ? [
    ['New this week', rows.filter(r => new Date(r.createdAt || '') >= new Date(Date.now()-7*86400000)).length, 'Last 7 days'],
    ['New this month', rows.filter(r => {const d=new Date(r.createdAt || ''); const n=new Date(); return d.getMonth()===n.getMonth() && d.getFullYear()===n.getFullYear();}).length,'Month to date'],
    ['New this year', rows.filter(r => new Date(r.createdAt || '').getFullYear()===new Date().getFullYear()).length,'Year to date'],
    ['All customers', rows.length,'Total'],
  ] : kind === 'expenses' ? [
    ['Expenses',data.period.length,'expenses'],['Total Spent',money(data.sum(data.period)),`${data.period.length} expenses`],['Avg. Daily',money(data.sum(data.period)/days),'per day'],['Categories',new Set(data.period.map(r=>r.category).filter(Boolean)).size,'active'],
  ] : kind === 'invoices' ? [
    ['Total Invoiced',money(data.sum(data.period)),`${data.period.length} invoices`],['Collected',money(data.sum(data.paid)),`${data.paid.length} invoices`],['Outstanding',money(data.sum(data.pending)),`${data.pending.length} pending`],['Paid Invoices',`${data.paid.length} / ${data.period.length}`,`${data.period.length ? Math.round(data.paid.length/data.period.length*100) : 0}%`],
  ] : [
    [kind==='quotes'?'Total Quoted':'Total Proposed',money(data.sum(data.period)),`${data.period.length} ${kind}`],['Accepted',money(data.sum(data.paid)),`${data.paid.length} accepted`],['Pending',money(data.sum(data.pending)),`${data.pending.length} awaiting`],['Rejected',money(data.sum(data.lost)),`${data.lost.length} lost`],
  ];
  const title = kind === 'invoices' ? 'Revenue overview' : kind === 'expenses' ? 'Spending overview' : `${kind[0].toUpperCase()+kind.slice(1)} overview`;
  const primary = kind === 'expenses' ? 'Spent' : kind === 'invoices' ? 'Invoiced' : kind === 'quotes' ? 'Quoted' : 'Proposed';
  return <div className="runey-overview space-y-4">
    {kind !== 'customers' && <div className="flex justify-end"><label className="sr-only" htmlFor={`range-${kind}`}>Date range</label><select id={`range-${kind}`} value={days} onChange={e=>setDays(Number(e.target.value))} className="h-9 rounded-full border border-white/[.07] bg-[#151515] px-3 text-xs text-zinc-300"><option value={7}>Last 7 Days</option><option value={30}>Last 30 Days</option><option value={90}>Last 90 Days</option><option value={365}>Last 12 Months</option></select></div>}
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{metric.map(([label,value,description],index)=>{const Icon=kind==='customers'?(index===3?Users:CalendarDays):index===1?CheckCheck:index===2?CircleDollarSign:FileText;return <div key={label} className="rounded-[26px] bg-[#161616] p-5"><div className="flex items-center justify-between gap-2"><span className="text-xs text-zinc-500">{label}</span><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[.025]"><Icon className="h-3.5 w-3.5 text-zinc-600"/></span></div><p className="mt-2 text-[30px] font-semibold leading-tight tracking-tight text-zinc-100">{value}</p><p className="mt-2 text-xs text-zinc-500">{description}</p></div>})}</div>
    {kind !== 'customers' && <section className="rounded-[26px] bg-[#161616] p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-base font-semibold text-zinc-100">{title}</h2><p className="mt-1 text-xs text-zinc-500">{kind==='invoices'?'Paid and invoiced':kind==='expenses'?'Expenses':`${primary}, accepted and rejected amounts`} over the selected range.</p></div><div className="flex items-center gap-4"><span className="text-[11px] text-zinc-500">● {primary}</span><div className="flex rounded-full bg-[#1d1d1d] p-1">{(['bar','line'] as const).map(v=><button key={v} onClick={()=>setChart(v)} aria-pressed={chart===v} className={`rounded-full px-3 py-1 text-[10px] capitalize ${chart===v?'bg-[#303030] text-white':'text-zinc-500'}`}>{v}</button>)}</div></div></div><div className="mt-7 h-[300px] w-full min-w-0"><ResponsiveContainer width="100%" height="100%">{chart==='bar'?<BarChart data={data.buckets}><XAxis dataKey="name" axisLine={false} tickLine={false} minTickGap={35} tick={{fill:'#666',fontSize:10}}/><Tooltip cursor={{fill:'#ffffff05'}} contentStyle={{background:'#202020',border:'1px solid #333',borderRadius:12,fontSize:12}}/><Bar dataKey="total" name={primary} fill="#777" radius={[4,4,0,0]}/>{kind!=='expenses'&&<Bar dataKey="paid" name={kind==='invoices'?'Paid':'Accepted'} fill="#b4b4b4" radius={[4,4,0,0]}/>}</BarChart>:<LineChart data={data.buckets}><XAxis dataKey="name" axisLine={false} tickLine={false} minTickGap={35} tick={{fill:'#666',fontSize:10}}/><Tooltip contentStyle={{background:'#202020',border:'1px solid #333',borderRadius:12,fontSize:12}}/><Line dataKey="total" name={primary} stroke="#aaa" dot={false} strokeWidth={2}/>{kind!=='expenses'&&<Line dataKey="paid" name={kind==='invoices'?'Paid':'Accepted'} stroke="#eee" dot={false}/>}</LineChart>}</ResponsiveContainer></div></section>}
  </div>;
}
