'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Folder,Users,ListTodo,FileText,Receipt,Quote,Send,Wallet} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';

export function WorkspaceSummaryTiles(){
 const {session}=useAuth();
 const [counts,setCounts]=useState<Record<string,number|null>>({});
 useEffect(()=>{
  let live=true;const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  const headers:Record<string,string>={};if(session?.access_token)headers.Authorization=`Bearer ${session.access_token}`;
  Promise.allSettled(['projects','clients','tasks','invoices','quotes','proposals','expenses'].map(async name=>{
   let cursor='',count=0,paid=0;
   do{
    const response=await fetch(`/api/${name}${cursor?'?cursor='+encodeURIComponent(cursor):''}`,{credentials:'include',headers,signal:controller.signal});
    if(!response.ok)throw Error('Counts unavailable');
    const value=await response.json();const rows=Array.isArray(value)?value:Array.isArray(value?.[name])?value[name]:[];
    count+=rows.length;if(name==='invoices')paid+=rows.filter((row:{status?:string})=>row.status==='paid').length;
    cursor=response.headers.get('X-Next-Cursor')||'';
   }while(cursor);
   return {name,count,paid};
  })).then(results=>{
   if(!live)return;const next:Record<string,number|null>={};
   results.forEach(result=>{if(result.status==='fulfilled'){const {name,count,paid}=result.value;next[name]=count;if(name==='invoices')next.paid=paid;}});setCounts(next);
  }).finally(()=>clearTimeout(timer));
  return()=>{live=false;controller.abort();clearTimeout(timer);};
 },[session?.access_token]);
 return <div className="workspace-summary-tiles">{[{id:'projects',label:'Projects',icon:Folder},{id:'clients',label:'Customers',icon:Users},{id:'tasks',label:'Tasks',icon:ListTodo},{id:'invoices',label:'Invoices',icon:FileText},{id:'quotes',label:'Quotes',icon:Quote},{id:'paid',label:'Paid invoices',icon:Receipt},{id:'proposals',label:'Proposals',icon:Send},{id:'expenses',label:'Expenses',icon:Wallet}].map(({id,label,icon:Icon})=><Link key={id} href={`/dashboard/${id==='paid'?'invoices':id}`}><span><Icon size={14}/>{label}</span><strong>{counts[id]??'—'}</strong></Link>)}</div>;
}
