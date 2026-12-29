'use client';

import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Timer} from 'lucide-react';

export function HeaderTimer({userId}:{userId:string}){
 const [started,setStarted]=useState<number|null>(null);
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{
  let active=true;
  let request:AbortController|null=null;
  async function refresh(){
   if(request||!active)return;
   const current=new AbortController();request=current;
   try{
    const response=await fetch('/api/time',{cache:'no-store',signal:current.signal});
    if(!response.ok)return;
    const entries=await response.json();
    const running=Array.isArray(entries)?entries.find(e=>!e.stoppedAt&&(e.trackedBy===userId||(!e.trackedBy&&e.userId===userId))):null;
    const date=running?Date.parse(running.startedAt):NaN;
    if(active&&request===current)setStarted(Number.isFinite(date)?date:null);
   }catch{/* Keep the last known timer until the next refresh. */}
   finally{if(request===current)request=null;}
  }
  void refresh();
  const poll=window.setInterval(()=>void refresh(),15000);
  const tick=window.setInterval(()=>setNow(Date.now()),1000);
  const changed=()=>{request?.abort();request=null;setStarted(null);void refresh();};
  window.addEventListener('smartinvoice:workspace-changed',changed);
  return()=>{active=false;request?.abort();clearInterval(poll);clearInterval(tick);window.removeEventListener('smartinvoice:workspace-changed',changed);};
 },[userId]);
 const seconds=started?Math.max(0,Math.floor((now-started)/1000)):0;
 const clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
 return <Link href="/dashboard/time" className={'workspace-header-icon header-timer '+(started?'is-running':'desktop-header-action')} aria-label={started?'Time tracker running '+clock:'Time tracker'} title="Time tracker"><Timer size={17}/>{started&&<span>{clock}</span>}</Link>;
}
