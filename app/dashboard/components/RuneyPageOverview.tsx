'use client';

import {useEffect,useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import {CalendarDays,CheckCheck,CircleDollarSign,FileText,Users} from 'lucide-react';
import {ResponsiveContainer,BarChart,Bar,XAxis,Tooltip,LineChart,Line} from 'recharts';
import {documentCurrency,documentMoney} from '@/lib/document-currency';
import {workspaceOverview,type OverviewRow} from '@/lib/workspace-overview';

type Kind='customers'|'invoices'|'expenses'|'quotes'|'proposals';
export default function RuneyPageOverview({kind,records}:{kind:Kind;records:unknown[]}) {
  const [days,setDays]=useState(30),[chart,setChart]=useState<'bar'|'line'>('bar'),[currency,setCurrency]=useState('USD');
  const [host,setHost]=useState<HTMLElement|null>(null);
  useEffect(()=>setHost(document.getElementById(`overview-controls-${kind}`)),[kind]);
  const rows=records as OverviewRow[];
  const currencies=Array.from(new Set(rows.map(row=>documentCurrency(row.currency||row.clientCurrency)))).sort();
  const selected=currencies.includes(currency)?currency:currencies[0]||'USD';
  const data=useMemo(()=>workspaceOverview(rows,kind,days,selected),[rows,kind,days,selected]);
  const money=(value:number)=>documentMoney(value,selected);
  const now=new Date();
  const metrics=kind==='customers'?[
    ['New this week',rows.filter(r=>{const d=new Date(r.createdAt||'');return d<=now&&d>=new Date(now.getTime()-7*86400000);}).length,'Last 7 days'],
    ['New this month',rows.filter(r=>{const d=new Date(r.createdAt||'');return d<=now&&d.getMonth()===now.getMonth()&&d.getFullYear()===now.getFullYear();}).length,'Month to date'],
    ['New this year',rows.filter(r=>{const d=new Date(r.createdAt||'');return d<=now&&d.getFullYear()===now.getFullYear();}).length,'Year to date'],['All customers',rows.length,'Total'],
  ]:kind==='expenses'?[
    ['Expenses',data.issued.length,'expenses'],['Total Spent',money(data.sum(data.issued)),`${data.issued.length} expenses`],['Avg. Daily',money(data.sum(data.issued)/days),'per day'],['Categories',new Set(data.issued.map(r=>r.category).filter(Boolean)).size,'active'],
  ]:kind==='invoices'?[
    ['Total Invoiced',money(data.sum(data.issued)),`${data.issued.length} issued invoices`],['Collected',money(data.sum(data.paid)),`${data.paid.length} invoices`],['Outstanding',money(data.sum(data.pending)),`${data.pending.length} pending`],['Paid Invoices',`${data.paid.length} / ${data.period.length}`,`${data.period.length?Math.round(data.paid.length/data.period.length*100):0}%`],
  ]:[
    [kind==='quotes'?'Total Quoted':'Total Proposed',money(data.sum(data.issued)),`${data.issued.length} ${kind}`],['Accepted',money(data.sum(data.paid)),`${data.paid.length} accepted`],['Pending',money(data.sum(data.pending)),`${data.pending.length} awaiting`],['Rejected',money(data.sum(data.lost)),`${data.lost.length} lost`],
  ];
  const primary=kind==='expenses'?'Spent':kind==='invoices'?'Invoiced':kind==='quotes'?'Quoted':'Proposed';
  const title=kind==='invoices'?'Revenue overview':kind==='expenses'?'Spending overview':`${kind[0].toUpperCase()+kind.slice(1)} overview`;
  const secondary=kind==='invoices'?'Paid':'Accepted';
  const filters=<div className="reference-overview-filters">{currencies.length>1&&<select aria-label="Summary currency" value={selected} onChange={e=>setCurrency(e.target.value)}>{currencies.map(code=><option key={code}>{code}</option>)}</select>}<select aria-label="Date range" value={days} onChange={e=>setDays(Number(e.target.value))}>{[[7,'Last 7 Days'],[30,'Last 30 Days'],[90,'Last 90 Days'],[365,'Last 12 Months']].map(([n,label])=><option key={n} value={n}>{label}</option>)}</select></div>;
  const tooltip={contentStyle:{background:'#202020',border:'1px solid #333',borderRadius:12,fontSize:12},formatter:(value:number)=>money(value)};
  return <div className="runey-overview space-y-4">
    {kind!=='customers'&&(host?createPortal(filters,host):filters)}
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">{metrics.map(([label,value,description],index)=>{const Icon=kind==='customers'?(index===3?Users:CalendarDays):index===1?CheckCheck:index===2?CircleDollarSign:FileText;return <div key={label} className="rounded-[26px] bg-[#262626] p-5"><div className="flex items-center justify-between gap-2"><span title={String(label)} className="text-xs text-zinc-400">{label}</span><span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[.035]"><Icon className="h-3.5 w-3.5 text-zinc-400"/></span></div><p className="mt-2 text-[30px] font-semibold leading-tight tracking-tight">{value}</p><p className="mt-2 text-xs text-zinc-400">{description}</p></div>;})}</div>
    {kind!=='customers'&&<section className="reference-panel"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-base font-semibold tracking-tight">{title}</h2><p className="mt-1 text-xs text-zinc-400">{kind==='invoices'?'Paid and invoiced':kind==='expenses'?'Expenses':`${primary}, accepted and rejected amounts`} over the selected range.</p></div><div className="flex flex-wrap items-center gap-4"><div className="reference-legend">{kind!=='expenses'&&<span><i style={{background:'#88d532'}}/>{secondary}</span>}<span><i style={{background:kind==='expenses'?'#ff5252':'#d4d4d4'}}/>{primary}</span>{['quotes','proposals'].includes(kind)&&<span><i style={{background:'#ff5252'}}/>Rejected</span>}</div><div className="reference-view-switch">{(['bar','line'] as const).map(v=><button key={v} aria-label={`${v} chart`} aria-pressed={chart===v} onClick={()=>setChart(v)} style={{width:'auto',padding:'0 10px',fontSize:11}}>{v==='bar'?'Bar':'Line'}</button>)}</div></div></div><div className="reference-chart" role="img" aria-label={`${title} for ${selected}`}><ResponsiveContainer width="100%" height="100%">{chart==='bar'?<BarChart data={data.buckets}><XAxis dataKey="name" axisLine={false} tickLine={false} minTickGap={35} tick={{fill:'#a1a1a1',fontSize:10}}/><Tooltip {...tooltip}/><Bar dataKey="total" name={primary} fill={kind==='expenses'?'#ff5252':'#d4d4d4'} radius={[4,4,0,0]}/>{kind!=='expenses'&&<Bar dataKey="paid" name={secondary} fill="#88d532" radius={[4,4,0,0]}/>}<Bar dataKey="lost" name="Rejected" fill="#ff5252" radius={[4,4,0,0]}/></BarChart>:<LineChart data={data.buckets}><XAxis dataKey="name" axisLine={false} tickLine={false} minTickGap={35} tick={{fill:'#a1a1a1',fontSize:10}}/><Tooltip {...tooltip}/><Line dataKey="total" name={primary} stroke={kind==='expenses'?'#ff5252':'#d4d4d4'} dot={false} strokeWidth={2}/>{kind!=='expenses'&&<Line dataKey="paid" name={secondary} stroke="#88d532" dot={false}/>}<Line dataKey="lost" name="Rejected" stroke="#ff5252" dot={false}/></LineChart>}</ResponsiveContainer></div></section>}
  </div>;
}
