'use client';
import {InlineRowsSkeleton} from '@/components/ui/dashboard-skeletons';

import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {AlarmClock,ArrowUpRight,CheckCircle2,Clock3,Mail,RefreshCw,Send,TriangleAlert} from 'lucide-react';
import {useToast} from '@/hooks/use-toast';
import './reminders-workspace.css';

type Invoice={id:string;invoiceNumber:string;clientName:string;amount:number;dueDate:string;daysOverdue:number;remindersSent:number;lastReminderSent?:string};
type Stats={totalOverdue:number;totalOverdueAmount:number;remindersSentToday:number;avgDaysOverdue:number;clientsWithOverdueInvoices:number;upcomingReminders:number};
type Escalation={invoice:Invoice;recommendation:string;action:string};
type Data={overdueInvoices:Invoice[];needingReminders:Invoice[];stats:Stats;escalations:Escalation[]};

export default function RemindersPage(){
 const {toast}=useToast();
 const [data,setData]=useState<Data|null>(null);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [selected,setSelected]=useState<string[]>([]);
 const [sending,setSending]=useState(false);
 const [filter,setFilter]=useState<'all'|'urgent'>('all');
 const [now,setNow]=useState(Date.now());
 const [updated,setUpdated]=useState<number|null>(null);
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  try{
   const response=await fetch('/api/reminders/overdue',{cache:'no-store'});
   if(!response.ok)throw new Error('Could not load reminders. Please retry.');
   const result:Data=await response.json();
   setData(result);setUpdated(Date.now());
   setSelected(current=>current.filter(id=>result.needingReminders.some(i=>i.id===id)));
  }catch(e){setError(e instanceof Error?e.message:'Could not load reminders.');}
  finally{setLoading(false);}
 },[]);
 useEffect(()=>{void load();const timer=window.setInterval(()=>setNow(Date.now()),30000);
  const changed=()=>{setData(null);setSelected([]);void load();};
  window.addEventListener('smartinvoice:workspace-changed',changed);
  return()=>{clearInterval(timer);window.removeEventListener('smartinvoice:workspace-changed',changed);};
 },[load]);
 const rows=(data?.needingReminders||[]).filter(i=>filter==='all'||i.daysOverdue>30||i.remindersSent>=3).sort((a,b)=>b.daysOverdue-a.daysOverdue);
 function toggle(id:string){setSelected(current=>current.includes(id)?current.filter(v=>v!==id):[...current,id]);}
 async function send(){
  if(!selected.length)return;
  setSending(true);
  try{
   const response=await fetch('/api/reminders/send',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({invoiceIds:selected,sendEmail:true})});
   const result=await response.json();
   if(!response.ok||!result.success)throw new Error(result.error||'Could not send reminders.');
   toast({title:'Reminder results',description:`${result.summary.successful} processed · ${result.summary.emailsSent} emails sent.`});
   setSelected([]);await load();
  }catch(e){toast({title:'Reminder failed',description:e instanceof Error?e.message:'Please retry.',variant:'destructive'});}
  finally{setSending(false);}
 }
 const stats=data?.stats;
 const minutes=updated?Math.floor(Math.max(0,now-updated)/60000):0;
 return <div className="reminders-workspace">
  <header className="reminders-header"><div><span className="reminders-eyebrow"><AlarmClock size={15}/> Receivables</span><h1>Smart Reminders</h1><p>Review overdue invoices and send payment reminders.</p></div>
   <div className="reminders-actions"><button type="button" onClick={()=>void load()} disabled={loading||sending}><RefreshCw size={15} className={loading?'animate-spin':''}/> Refresh</button>
    <button type="button" className="reminders-primary" disabled={!selected.length||sending||loading} onClick={()=>void send()}><Send size={15}/>{sending?'Sending…':'Send reminders'}{selected.length?' ('+selected.length+')':''}</button></div>
  </header>
  {error&&<p className="reminders-error" role="alert">{error} <button onClick={()=>void load()}>Retry</button></p>}
  <section className="reminders-stats" aria-label="Reminder summary">
   {[
    {label:'Overdue invoices',value:stats?.totalOverdue,detail:stats?stats.clientsWithOverdueInvoices+' customers affected':'',icon:TriangleAlert,tone:'red'},
    {label:'Average overdue',value:stats?stats.avgDaysOverdue+' days':undefined,detail:'Across overdue invoices',icon:Clock3,tone:'amber'},
    {label:'Reminders today',value:stats?.remindersSentToday,detail:stats?stats.upcomingReminders+' pending':'',icon:Mail,tone:'green'}
   ].map(({label,value,detail,icon:Icon,tone})=><article className="reminders-stat" key={label}><span className={'reminders-stat-icon '+tone}><Icon size={17}/></span><p>{label}</p><strong>{value??'—'}</strong><small>{detail}</small></article>)}
  </section>
  <section className="reminders-panel">
   <div className="reminders-panel-head"><div><h2>Reminder queue</h2><p>Choose invoices to send a reminder to their customer.</p></div>
    <label className="reminders-filter"><span className="sr-only">Filter reminders</span><select value={filter} onChange={e=>setFilter(e.target.value as 'all'|'urgent')}><option value="all">All overdue</option><option value="urgent">High priority</option></select></label>
   </div>
   {loading&&!data?<InlineRowsSkeleton />:!rows.length?<div className="reminders-empty"><CheckCircle2 size={28}/><strong>{filter==='urgent'?'No high-priority reminders':'All caught up'}</strong><span>{error?'Refresh to try again.':'No matching invoices need a reminder.'}</span></div>:<>
    <label className="reminders-select-all"><input type="checkbox" checked={rows.every(i=>selected.includes(i.id))} onChange={e=>setSelected(current=>e.target.checked?Array.from(new Set([...current,...rows.map(i=>i.id)])):current.filter(id=>!rows.some(i=>i.id===id)))}/> Select visible invoices</label>
    <div className="reminders-rows">{rows.map(i=><div className="reminders-row" key={i.id}>
     <input type="checkbox" aria-label={'Select invoice '+i.invoiceNumber} checked={selected.includes(i.id)} onChange={()=>toggle(i.id)}/>
     <div className="reminders-row-name"><strong>{i.invoiceNumber}</strong><span>{i.clientName}</span></div>
     <div className="reminders-row-meta"><span className={i.daysOverdue>30?'urgent':''}>{i.daysOverdue} days overdue</span><small>{i.remindersSent} reminders sent</small></div>
     <Link href="/dashboard/invoices" aria-label={'View invoices for '+i.invoiceNumber}><ArrowUpRight size={16}/></Link>
    </div>)}</div>
   </>}
  </section>
  {Boolean(data?.escalations.length)&&<section className="reminders-panel"><div className="reminders-panel-head"><div><h2>Follow-up suggestions</h2><p>Review these recommendations before taking action.</p></div></div>
   <div className="reminders-rows">{data!.escalations.map((item,index)=><div className="reminders-suggestion" key={item.invoice.id+index}><strong>{item.invoice.invoiceNumber} · {item.action}</strong><p>{item.recommendation}</p></div>)}</div>
  </section>}
  <p className="reminders-updated"><Clock3 size={13}/> {updated?'Updated '+(minutes?minutes+'m ago':'just now'):'Waiting for update'}</p>
 </div>;
}
