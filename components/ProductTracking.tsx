'use client';
import {useEffect} from 'react';
import {usePathname} from 'next/navigation';
import {trackProductEvent} from '@/lib/product-tracking';
export function ProductTracking(){
 const path=usePathname();
 useEffect(()=>{
  const original=window.fetch;
  const tracked:typeof window.fetch=async(input,init)=>{
   const response=await original.call(window,input,init);
   try{
    const url=new URL(typeof input==='string'?input:input instanceof URL?input.href:input.url,location.origin);
    const method=(init?.method||(input instanceof Request?input.method:'GET')).toUpperCase();
    if(url.origin===location.origin&&url.pathname.startsWith('/api/')&&url.pathname!=='/api/events'&&method!=='GET'&&method!=='HEAD'){
     if(!response.ok)trackProductEvent('form_error','form');
     else if(url.pathname==='/api/auth/signup')trackProductEvent('signup','auth');
     else if(url.pathname==='/api/auth/login')trackProductEvent('login','auth');
     else trackProductEvent('api_write','form');
    }
   }catch{/* Do not change application fetch behavior when tracking fails. */}
   return response;
  };
  window.fetch=tracked;return()=>{if(window.fetch===tracked)window.fetch=original;};
 },[]);
 useEffect(()=>{
  if(path==='/crm'||path==='/dashboard/crm'||path.startsWith('/owner'))return;
  trackProductEvent('page_view','navigation');if(path==='/dashboard/upgrade')trackProductEvent('upgrade_view','billing');
  const beat=()=>{if(document.visibilityState==='visible')trackProductEvent('heartbeat','navigation');};
  beat();const timer=setInterval(beat,60000);document.addEventListener('visibilitychange',beat);
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',beat);};
 },[path]);return null;
}
