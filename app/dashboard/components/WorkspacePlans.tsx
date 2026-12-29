'use client';

import {useEffect,useState} from 'react';
import {Check, Crown, Download, Users, ArrowRight, ExternalLink} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';
import {useWorkspacePlan} from '@/hooks/useWorkspacePlan';
import {WORKSPACE_PLANS} from '@/lib/workspace-plans';
import {downloadWorkspace} from '@/lib/download-workspace';
import {Dialog,DialogContent,DialogHeader,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import WorkspaceBilling from './WorkspaceBilling';
import './workspace-plans.css';

export default function WorkspacePlans(){
 const {user}=useAuth();
 const plan=useWorkspacePlan(user?.id);
 const [selected,setSelected]=useState<(typeof WORKSPACE_PLANS)[number]|null>(null);
 const [exporting,setExporting]=useState(false);
 const [checkoutBusy,setCheckoutBusy]=useState(false);
 const [portalBusy,setPortalBusy]=useState(false);
 const [checkoutError,setCheckoutError]=useState('');
 const [notice,setNotice]=useState('');
 useEffect(()=>{
  if(!new URLSearchParams(window.location.search).has('checkout_id'))return;
  const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined,attempts=0;
  setNotice('Checking your payment with Polar. Access activates after payment is verified.');
  const verify=async()=>{try{const response=await fetch('/api/billing/status',{method:'POST',credentials:'include',cache:'no-store',signal:controller.signal});const data=await response.json();if(controller.signal.aborted)return;if(response.ok&&data.entitled){setNotice('Your subscription is active. Your workspace is ready.');plan.reload();window.dispatchEvent(new Event('smartinvoice:billing-changed'));return;}}catch{}if(controller.signal.aborted)return;if(++attempts<6)timer=setTimeout(()=>void verify(),2500);else setNotice('Payment verification is still pending. Use Refresh payment status below, or contact support if you have already paid.');};
  void verify();return()=>{controller.abort();if(timer)clearTimeout(timer);};
 },[plan.reload]);
 async function exportData(){
  setExporting(true);setNotice('');
  try{await downloadWorkspace();setNotice('Workspace download started.');}
  catch(error){setNotice(error instanceof Error?error.message:'Download failed. Please retry.');}
  finally{setExporting(false);}
 }
 async function startCheckout(planId:'solo'|'team'){
  setCheckoutBusy(true);setCheckoutError('');
  try{
   const response=await fetch('/api/billing/polar/checkout',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({planId})});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||'Unable to start checkout. Please retry.');
   if(typeof data.checkoutUrl!=='string')throw new Error('Checkout URL was not returned.');
   const target=new URL(data.checkoutUrl);if(target.protocol!=='https:'||!['polar.sh','sandbox.polar.sh'].includes(target.hostname))throw new Error('Checkout URL could not be verified.');window.location.assign(target.href);
  }catch(error){
   setCheckoutError(error instanceof Error?error.message:'Unable to start checkout. Please retry.');
  }finally{setCheckoutBusy(false);}
 }
 async function openPortal(){
  setPortalBusy(true);setNotice('');
  try{
   const response=await fetch('/api/billing/polar/portal',{method:'POST',credentials:'include'});
   const data=await response.json();
   if(!response.ok)throw new Error(data.error||'Unable to open customer portal.');
   if(typeof data.portalUrl!=='string')throw new Error('Portal URL was not returned.');
   const target=new URL(data.portalUrl);if(target.protocol!=='https:'||!['polar.sh','sandbox.polar.sh'].includes(target.hostname))throw new Error('Portal URL could not be verified.');window.location.assign(target.href);
  }catch(error){
   setNotice(error instanceof Error?error.message:'Unable to open customer portal.');
  }finally{setPortalBusy(false);}
 }
 return <section className="plans-page" aria-labelledby="plans-title">
  <div className="plans-heading"><span className="plans-eyebrow"><Crown size={15}/> Workspace plans</span>
   <h1 id="plans-title">Choose your plan</h1>
   <p>Everything you need to manage your work, together in one place.</p>
  </div>
  <div className="plans-status" role="status">
   {plan.status==='loading'?'Loading your workspace plan…':plan.status==='trial'?<><strong>Free trial</strong><span>{plan.daysRemaining} {plan.daysRemaining===1?'day':'days'} remaining · Full workspace access</span></>:plan.status==='expired'?<><strong>Trial ended</strong><span>Keep creating and downloading invoices for free. Choose a plan to continue using workspace tools.</span></>:plan.status==='paid'?<><strong>Paid workspace</strong><span>Your existing subscription is active.</span></>:plan.status==='error'?<><span>{plan.error}</span><button type="button" onClick={plan.reload}>Retry</button></>:'Sign in to start your workspace trial.'}
  </div>
  <div className="plans-grid">
   {WORKSPACE_PLANS.map(item=><article className={'plans-card '+(item.id==='team'?'plans-team':'')} key={item.id}>
    <div className="plans-card-head"><div><h2>{item.name}</h2><p>{item.audience}</p></div><span className="plans-icon"><Users size={19}/></span></div>
    <div className="plans-price"><strong>${item.price}</strong><span>/month</span></div>
    <p className="plans-billed">Billed monthly</p>
    <div className="plans-users"><Users size={15}/>{item.users}</div>
    <ul>{item.features.map(feature=><li key={feature}><Check size={16} aria-hidden="true"/>{feature}</li>)}</ul>
    <button type="button" className="plans-choose" disabled={portalBusy} onClick={()=>plan.status==='paid'?void openPortal():setSelected(item)}>{plan.status==='paid'?'Manage plan':'Choose plan'} <ArrowRight size={16}/></button>
   </article>)}
  </div>
  <div className="plans-free"><div><h2>Free invoicing <span>$0</span></h2><p>Create and download invoices anytime. Your existing workspace data stays available to download.</p></div>
   <button type="button" disabled={exporting||!user} onClick={()=>void exportData()}><Download size={16}/>{exporting?'Preparing…':'Download workspace data'}</button>
  </div>
  {notice&&<p role="status" className="plans-notice">{notice}</p>}
  {user&&<div className="mt-5 space-y-3"><WorkspaceBilling manageOnly/></div>}
  <Dialog open={Boolean(selected)} onOpenChange={open=>{if(!open){setSelected(null);setCheckoutError('');}}}>
   <DialogContent className="border-white/10 bg-[#191a1b] text-white">
    <DialogHeader><DialogTitle>{selected?.name} plan</DialogTitle><DialogDescription className="text-zinc-400">${selected?.price} per month · {selected?.users}</DialogDescription></DialogHeader>
    <p className="text-sm leading-6 text-zinc-300">Continue to secure checkout powered by Polar to activate your {selected?.name} workspace subscription.</p>
    {checkoutError&&<p role="alert" className="rounded-lg border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-300">{checkoutError}</p>}
    <div className="flex flex-col gap-2 sm:flex-row">
     <button type="button" className="plans-choose" disabled={checkoutBusy||!user} onClick={()=>selected&&void startCheckout(selected.id)}>{checkoutBusy?'Redirecting…':'Continue to checkout'} <ArrowRight size={16}/></button>
     <button type="button" className="rounded-lg border border-white/10 px-4 py-2 text-sm text-zinc-300" onClick={()=>{setSelected(null);setCheckoutError('');}}>Cancel</button>
    </div>
   </DialogContent>
  </Dialog>
 </section>;
}
