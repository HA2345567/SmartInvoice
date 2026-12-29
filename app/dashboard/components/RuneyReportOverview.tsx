'use client';
import {useCallback,useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {Folder,Loader2,PieChart,Users} from 'lucide-react';
import {ResponsiveContainer,ComposedChart,Bar,Line,XAxis,Tooltip} from 'recharts';
import {useAuth} from '@/contexts/AuthContext';
import {WorkspacePageHeader} from './WorkspacePageHeader';
import {reportRows,reportAmount,reportCurrencies,reportCurrency} from '@/lib/report-data';
import {documentMoney} from '@/lib/document-currency';

type RecordRow={amount:number;currency?:string;clientCurrency?:string;date?:string;paidDate?:string;createdAt?:string;status?:string;clientName?:string;category?:string};
type Project={id:string;name:string;status:string;tasks?:{status:string}[]};
export default function RuneyReportOverview({openAccounting}:{openAccounting:()=>void}){
 const {session}=useAuth();const [currency,setCurrency]=useState('USD');
 const [invoices,setInvoices]=useState<RecordRow[]>([]),[expenses,setExpenses]=useState<RecordRow[]>([]),[projects,setProjects]=useState<Project[]>([]);
 const [error,setError]=useState(''),[loading,setLoading]=useState(true),[revision,setRevision]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();let live=true;const timeout=setTimeout(()=>controller.abort(),15000);
  const headers:Record<string,string>={};if(session?.access_token)headers.Authorization=`Bearer ${session.access_token}`;
  setLoading(true);setError('');
  Promise.all(['invoices','expenses','projects'].map(async name=>{const r=await fetch('/api/'+name,{credentials:'include',headers,signal:controller.signal});if(!r.ok)throw Error('Report data could not be loaded.');return reportRows<any>(await r.json(),name);})).then(([i,e,p])=>{if(live){setInvoices(i);setExpenses(e);setProjects(p);}}).catch(()=>{if(live)setError('Report data is unavailable. Please retry.');}).finally(()=>{clearTimeout(timeout);if(live)setLoading(false);});
  return()=>{live=false;controller.abort();clearTimeout(timeout);};
 },[session?.access_token,revision]);
 const currencies=reportCurrencies([...invoices,...expenses]);const selectedCurrency=currencies.includes(currency)?currency:currencies[0]||'USD';
 const data=useMemo(()=>{
  const now=new Date();const months=Array.from({length:12},(_,i)=>{const date=new Date(now.getFullYear(),now.getMonth()-11+i,1);return {date,name:date.toLocaleDateString('en-US',{month:'short'}),revenue:0,expenses:0,cashflow:0};});
  const totals={revenue:0,expenses:0},customers:Record<string,number>={},categories:Record<string,number>={};
  for(const [rows,key] of [[invoices,'revenue'],[expenses,'expenses']] as const){for(const row of rows){
   if(reportCurrency(row)!==selectedCurrency||key==='revenue'&&row.status!=='paid')continue;
   const date=new Date((key==='revenue'?row.paidDate:undefined)||row.date||row.createdAt||'');if(date>now)continue;
   const bucket=months.find(m=>m.date.getMonth()===date.getMonth()&&m.date.getFullYear()===date.getFullYear());if(!bucket)continue;
   const amount=reportAmount(row);bucket[key]+=amount;totals[key]+=amount;
   if(key==='revenue')customers[row.clientName||'Customer']=(customers[row.clientName||'Customer']||0)+amount;
   else categories[row.category||'Other']=(categories[row.category||'Other']||0)+amount;
  }}
  months.forEach(m=>m.cashflow=m.revenue-m.expenses);return {months,totals,customers,categories};
 },[invoices,expenses,selectedCurrency]);
 const money=(n:number)=>documentMoney(n,selectedCurrency),profit=data.totals.revenue-data.totals.expenses;
 const margin=data.totals.revenue?Math.round(profit/data.totals.revenue*100):0;
 const rank=(rows:Record<string,number>)=>Object.entries(rows).sort((a,b)=>b[1]-a[1]).slice(0,5);
 return <div className="workspace-page reference-reports space-y-4"><WorkspacePageHeader title="Report" description="Overview of revenue, expenses, projects and customers from the last 12 months." actions={<>{currencies.length>1&&<select aria-label="Summary currency" value={selectedCurrency} onChange={e=>setCurrency(e.target.value)} className="rounded-full border border-white/10 bg-[#171717] px-3 py-2 text-xs">{currencies.map(code=><option key={code}>{code}</option>)}</select>}<button onClick={openAccounting} className="rounded-full border border-white/10 px-3 py-2 text-xs text-zinc-300">Accounting reports</button></>}/>
  {error?<div role="alert" className="reference-panel text-sm text-red-200">{error}<button onClick={()=>setRevision(r=>r+1)} className="ml-3 underline">Retry report</button></div>:loading?<div role="status" className="reference-panel flex min-h-56 items-center justify-center gap-2 text-sm text-zinc-400"><Loader2 className="h-4 w-4 animate-spin"/>Loading report…</div>:<>
   <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">{[['Revenue',money(data.totals.revenue)],['Expenses',money(data.totals.expenses)],['Profit',money(profit)],['Margin',`${margin}%`],['Avg / Month',money(data.totals.revenue/12)]].map(([label,value])=><section key={label} className="reference-panel relative"><p className="text-xs text-zinc-400">{label}</p><p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>{label==='Margin'&&<span aria-hidden="true" className="absolute right-5 top-7 h-10 w-10 rounded-full" style={{background:`conic-gradient(#88d532 ${Math.max(0,Math.min(100,margin))}%,#303030 0)`}}><i className="absolute inset-1 rounded-full bg-[#171717]"/></span>}</section>)}</div>
   <section className="reference-panel"><div className="flex flex-wrap justify-between gap-4"><div><h2 className="text-base font-semibold">Last 12 months</h2><p className="mt-1 text-xs text-zinc-400">Paid revenue and expenses per month.</p></div><div className="reference-legend"><span><i style={{background:'#88d532'}}/>Revenue</span><span><i style={{background:'#ff5252'}}/>Expenses</span><span><i style={{background:'#88d532'}}/>Cashflow</span></div></div><div className="reference-chart" role="img" aria-label={`Monthly revenue, expenses and cashflow in ${selectedCurrency}`}><ResponsiveContainer width="100%" height="100%"><ComposedChart data={data.months}><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:10,fill:'#a1a1a1'}}/><Tooltip formatter={(v:number)=>money(v)} contentStyle={{background:'#202020',border:'1px solid #333',borderRadius:12,fontSize:12}}/><Bar dataKey="revenue" name="Revenue" fill="#88d532" radius={[3,3,0,0]}/><Bar dataKey="expenses" name="Expenses" fill="#ff5252" radius={[3,3,0,0]}/><Line dataKey="cashflow" name="Cashflow" stroke="#88d532" dot={false}/></ComposedChart></ResponsiveContainer></div></section>
   <div className="grid gap-4 lg:grid-cols-3">{([['Expense breakdown','By category — last 12 months',data.categories,'No expenses in this period.',PieChart],['Top customers','Highest paid revenue — last 12 months',data.customers,'No paid customer revenue in this period.',Users]] as const).map(([title,description,rows,empty,Icon])=><section key={title} className="reference-panel"><div className="flex items-center justify-between gap-3"><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-xs text-zinc-400">{description}</p></div><Icon size={18} className="text-zinc-400"/></div><div className="mt-6 min-h-32">{rank(rows).length?rank(rows).map(([label,amount])=><div key={label} className="mb-5"><div className="flex justify-between gap-3 text-xs"><span className="truncate">{label}</span><strong>{money(amount)}</strong></div><div className="mt-2 h-1.5 rounded-full bg-[#292929]"><div className="h-full rounded-full bg-[#88d532]" style={{width:`${amount/Math.max(1,...Object.values(rows))*100}%`}}/></div></div>):<p className="pt-10 text-center text-xs text-zinc-400">{empty}</p>}</div></section>)}
    <section className="reference-panel lg:col-start-2 lg:row-start-1"><div className="flex items-center justify-between"><div><h3 className="text-sm font-semibold">Top projects</h3><p className="mt-1 text-xs text-zinc-400">Task completion — active projects</p></div><Folder size={18} className="text-zinc-400"/></div><div className="mt-6 min-h-32">{projects.filter(p=>p.status==='active').sort((a,b)=>(b.tasks?.filter(t=>t.status==='done').length||0)-(a.tasks?.filter(t=>t.status==='done').length||0)).slice(0,5).map(project=><Link key={project.id} href="/dashboard/projects" className="flex justify-between gap-3 py-3 text-xs"><span className="truncate">{project.name}</span><span className="shrink-0 text-zinc-400">{project.tasks?.filter(t=>t.status==='done').length||0}/{project.tasks?.length||0} tasks</span></Link>)}{!projects.some(p=>p.status==='active')&&<p className="pt-10 text-center text-xs text-zinc-400">No active projects in this workspace.</p>}</div></section>
   </div>
  </>}
 </div>;
}
