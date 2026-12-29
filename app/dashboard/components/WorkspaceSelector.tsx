'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Building2,Loader2,RefreshCw} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';
import {selectSharedWorkspace,useSharedWorkspaces} from '@/hooks/useSharedWorkspaces';

export function WorkspaceSelector(){
 const {user}=useAuth();
 const router=useRouter();
 const {workspaces,activeId,loading,error,reload}=useSharedWorkspaces(user?.id);
 const [switching,setSwitching]=useState(false),[switchError,setSwitchError]=useState('');
 if(!user)return null;
 async function select(id:string){
  if(id===activeId||switching)return;
  setSwitching(true);setSwitchError('');
  try{await selectSharedWorkspace(id);router.push('/dashboard');}catch(e){setSwitchError(e instanceof Error?e.message:'Unable to switch workspace.');setSwitching(false);}
 }
 return <div className="workspace-selector relative min-w-0 max-w-[140px] sm:max-w-[270px]">
  {error?<button type="button" onClick={()=>void reload()} title={error} className="flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#262626] px-3 text-xs text-zinc-300"><RefreshCw className="h-3.5 w-3.5"/>Retry workspace</button>:<label className="flex h-9 min-w-0 items-center gap-2 rounded-full border border-white/10 bg-[#262626] px-3 text-zinc-300">
   {loading||switching?<Loader2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0 animate-spin"/>:<Building2 aria-hidden="true" className="h-3.5 w-3.5 shrink-0"/>}
   <select aria-label="Active workspace" value={activeId} disabled={loading||switching} onChange={e=>void select(e.target.value)} className="min-w-0 max-w-full truncate bg-transparent text-[11px] outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60">
    {!workspaces.length&&<option value="">{loading?'Loading workspace…':'No workspace available'}</option>}
    {workspaces.map(w=><option key={w.id} value={w.id} className="bg-[#262626]">{w.name} · {w.role}</option>)}
   </select>
  </label>}
  {switchError&&<p role="alert" className="absolute right-0 top-11 z-50 w-64 rounded-xl border border-red-400/20 bg-[#171819] p-3 text-xs leading-5 text-red-200">{switchError}</p>}
 </div>;
}
