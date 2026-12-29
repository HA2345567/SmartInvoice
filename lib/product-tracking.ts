'use client';
import type {PRODUCT_EVENTS} from './product-events';
let session='';
export function trackProductEvent(name:typeof PRODUCT_EVENTS[number],source?:'editor'|'saved_invoice'|'preview'|'navigation'|'auth'|'billing'|'form'){
 if(typeof window==='undefined')return;
 try{
  session=sessionStorage.getItem('smartinvoice-product-session')||session||crypto.randomUUID();sessionStorage.setItem('smartinvoice-product-session',session);
  void fetch('/api/events',{method:'POST',credentials:'include',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({id:crypto.randomUUID(),name,sessionId:session,path:window.location.pathname,source})}).catch(()=>{});
 }catch{/* Tracking must never interrupt a product action. */}
}
