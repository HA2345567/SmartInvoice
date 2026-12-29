'use client';

import {useCallback,useEffect,useState} from 'react';

export const TRIAL_DURATION_MS=7*24*60*60*1000;
export type WorkspacePlanState={
 status:'guest'|'loading'|'trial'|'expired'|'paid'|'error';
 endsAt:number|null;
 daysRemaining:number;
 planId?:'solo'|'team'|null;
 seatLimit?:number;
 error?:string;
};
const initial:WorkspacePlanState={status:'loading',endsAt:null,daysRemaining:0};

/** Read the selected workspace's server-owned plan and signup trial. */
export function useWorkspacePlan(userId?:string){
 const [state,setState]=useState<WorkspacePlanState>(initial);
 const [revision,setRevision]=useState(0);
 const reload=useCallback(()=>setRevision(v=>v+1),[]);
 useEffect(()=>{
  const controller=new AbortController();
  const options={credentials:'include' as const,cache:'no-store' as const,signal:controller.signal};
  if(!userId){setState({...initial,status:'guest'});return()=>controller.abort();}
  setState(initial);
  async function load(){
   try{
    const response=await fetch('/api/billing/access',options);
    if(!response.ok)throw new Error('Unable to load your workspace plan.');
    const data=await response.json();
    if(!['trial','expired','paid'].includes(data.status))throw new Error('Unable to read your workspace plan.');
    if(!controller.signal.aborted)setState({status:data.status,endsAt:data.endsAt,daysRemaining:data.daysRemaining,planId:data.planId,seatLimit:data.seatLimit});
   }catch(error){
    if(!controller.signal.aborted)setState({...initial,status:'error',error:error instanceof Error?error.message:'Unable to load your plan.'});
   }
  }
  void load();
  return()=>controller.abort();
 },[userId,revision]);
 useEffect(()=>{
  window.addEventListener('smartinvoice:workspace-changed',reload);
  window.addEventListener('smartinvoice:billing-changed',reload);
  return()=>{window.removeEventListener('smartinvoice:workspace-changed',reload);window.removeEventListener('smartinvoice:billing-changed',reload);};
 },[reload]);
 useEffect(()=>{
  if(state.status!=='trial'||!state.endsAt)return;
  const endsAt=state.endsAt;
  const tick=()=>setState(current=>current.status==='trial'?{...current,status:Date.now()>=endsAt?'expired':'trial',daysRemaining:Math.max(0,Math.ceil((endsAt-Date.now())/86400000))}:current);
  const timer=window.setInterval(tick,15000);
  return()=>window.clearInterval(timer);
 },[state.status,state.endsAt]);
 return {...state,reload};
}
