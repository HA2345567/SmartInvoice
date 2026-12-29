'use client';

import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import {Bell,CheckCheck,FileText,Clock3,Hand,RefreshCw} from 'lucide-react';
import {Popover,PopoverTrigger,PopoverContent} from '@/components/ui/popover';

type Notice={id:string;title:string;detail:string;time:number;href:string;kind:'welcome'|'invoice'|'overdue'};

export function timeAgo(time:number,now:number){
 const minutes=Math.max(0,Math.floor((now-time)/60000));
 if(minutes<1)return 'Just now';
 if(minutes<60)return minutes+'m ago';
 const hours=Math.floor(minutes/60);
 if(hours<24)return hours+'h ago';
 return Math.floor(hours/24)+'d ago';
}

export function WorkspaceNotifications({userId,name}:{userId:string;name?:string|null}){
 const [notices,setNotices]=useState<Notice[]>([]);
 const [read,setRead]=useState<string[]>([]);
 const [now,setNow]=useState(Date.now());
 const [error,setError]=useState(false);
 const [loading,setLoading]=useState(false);
 const [open,setOpen]=useState(false);
 const key='smartinvoice-notices-read-'+userId;
 const load=useCallback(async()=>{
  setLoading(true);
  try{
   const welcomeKey='smartinvoice-welcome-'+userId;
   const welcomeTime=Number(sessionStorage.getItem(welcomeKey))||Date.now();
   sessionStorage.setItem(welcomeKey,String(welcomeTime));
   const welcome:Notice={id:'welcome-'+welcomeTime,title:'Welcome to your workspace',detail:'Your SmartInvoice workspace is ready.',time:welcomeTime,href:'/dashboard',kind:'welcome'};
   setNotices(current=>current.length?current:[welcome]);
   const [overdueResponse,invoiceResponse]=await Promise.all([
    fetch('/api/reminders/overdue',{cache:'no-store'}),
    fetch('/api/invoices?view=list',{cache:'no-store'})
   ]);
   if(!overdueResponse.ok||!invoiceResponse.ok)throw new Error('Unable to refresh notifications.');
   const overdue=await overdueResponse.json(),invoices=await invoiceResponse.json();
   const items:Notice[]=[welcome];
   for(const row of (overdue.overdueInvoices||[]).slice(0,8)){
    const time=Date.parse(row.dueDate);
    if(Number.isFinite(time))items.push({id:'overdue-'+row.id+'-'+row.dueDate,title:'Invoice '+row.invoiceNumber+' is overdue',detail:row.clientName||'Customer invoice',time,href:'/dashboard/reminders',kind:'overdue'});
   }
   if(Array.isArray(invoices))for(const row of invoices.slice(0,8)){
    const time=Date.parse(row.createdAt||row.date);
    if(Number.isFinite(time))items.push({id:'invoice-'+row.id,title:'Invoice '+row.invoiceNumber+' created',detail:row.clientName||'Customer invoice',time,href:'/dashboard/invoices',kind:'invoice'});
   }
   setNotices(Array.from(new Map(items.map(item=>[item.id,item])).values()).sort((a,b)=>b.time-a.time));setError(false);
  }catch{setError(true);}finally{setLoading(false);}
 },[userId]);
 useEffect(()=>{
  try{setRead(JSON.parse(localStorage.getItem(key)||'[]'));}catch{setRead([]);}
  void load();
  const clock=window.setInterval(()=>setNow(Date.now()),30000);
  const poll=window.setInterval(()=>void load(),60000);
  const changed=()=>{setNotices([]);void load();};
  window.addEventListener('smartinvoice:workspace-changed',changed);
  return()=>{clearInterval(clock);clearInterval(poll);window.removeEventListener('smartinvoice:workspace-changed',changed);};
 },[key,load]);
 function mark(ids:string[]){
  const next=Array.from(new Set([...read,...ids])).slice(-500);
  setRead(next);localStorage.setItem(key,JSON.stringify(next));
 }
 const unread=notices.filter(n=>!read.includes(n.id)).length;
 return <Popover open={open} onOpenChange={setOpen}>
  <PopoverTrigger asChild><button type="button" className="workspace-header-icon notification-trigger" aria-label={'Notifications'+(unread?', '+unread+' unread':'')}><Bell size={17}/>{unread>0&&<span className="notification-dot"/>}</button></PopoverTrigger>
  <PopoverContent align="end" className="workspace-notifications">
   <div className="notification-head"><div><strong>Notifications</strong><p>Workspace updates</p></div><button type="button" aria-label="Mark all as read" title="Mark all as read" onClick={()=>mark(notices.map(n=>n.id))}><CheckCheck size={17}/></button></div>
   <div className="notification-list">
    {error&&<div className="notification-error">Could not refresh updates. <button type="button" onClick={()=>void load()}><RefreshCw size={13}/> Retry</button></div>}
    {!notices.length&&<p className="notification-empty">{loading?'Loading updates…':'No updates yet.'}</p>}
    {notices.map(n=>{const Icon=n.kind==='welcome'?Hand:n.kind==='overdue'?Clock3:FileText;return <Link key={n.id} href={n.href} onClick={()=>{mark([n.id]);setOpen(false);}} className={'notification-item '+(!read.includes(n.id)?'is-unread':'')}>
     <span className="notification-icon"><Icon size={16}/></span><span className="min-w-0"><strong>{n.kind==='welcome'&&name?'Welcome, '+name.split(' ')[0]:n.title}</strong><span>{n.detail}</span><small>{timeAgo(n.time,now)}</small></span>
    </Link>;})}
   </div>
   <Link href="/dashboard/reminders" className="notification-footer" onClick={()=>setOpen(false)}>Open Smart Reminders</Link>
  </PopoverContent>
 </Popover>;
}
