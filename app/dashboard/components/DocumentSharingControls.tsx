'use client';
import {useState} from 'react';
import {workspaceRequest} from '@/hooks/useSharedWorkspaces';

export function DocumentSharingControls({kind,id,onSave}:{kind:'quotes'|'pages';id:string;onSave:()=>Promise<boolean>}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[url,setUrl]=useState(''),[email,setEmail]=useState('');
 async function run(action:'share'|'send'|'revoke'){
  setBusy(true);setMessage('');
  try{
   if(action!=='revoke'&&!await onSave())throw new Error('Save the document successfully before sharing.');
   const result=await workspaceRequest<any>(`/api/${kind}/${encodeURIComponent(id)}/${action==='revoke'?'share':action}`,action==='revoke'?'DELETE':'POST',action==='send'&&kind==='pages'?{email}:undefined);
   if(action==='share'){setUrl(new URL(result.path,window.location.origin).href);setMessage('Link created. It expires in seven days.');}
   else if(action==='revoke'){setUrl('');setMessage('All public links for this document were revoked.');}
   else setMessage(result.message||'Document sent.');
  }catch(error){setMessage(error instanceof Error?error.message:'Unable to share document.');}finally{setBusy(false);}
 }
 return <section aria-label="Document sharing" className="mb-5 flex flex-wrap items-center gap-2 text-xs"><button disabled={busy} onClick={()=>void run('share')} className="rounded-full border border-white/10 px-3 py-2 disabled:opacity-50">Create share link</button>{kind==='pages'&&<input aria-label="Page recipient email" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Customer email" className="h-9 rounded-full border border-white/10 bg-[#151515] px-3"/>}<button disabled={busy} onClick={()=>void run('send')} className="rounded-full border border-white/10 px-3 py-2 disabled:opacity-50">Send by email</button><button disabled={busy} onClick={()=>void run('revoke')} className="rounded-full border border-white/10 px-3 py-2 disabled:opacity-50">Revoke links</button>{url&&<label className="flex min-w-0 flex-1 items-center gap-2"><span>Share URL</span><input aria-label="Document share URL" readOnly value={url} onFocus={e=>e.target.select()} className="min-w-40 flex-1 rounded border border-white/10 bg-[#151515] p-2"/><a href={url} target="_blank" rel="noopener noreferrer" className="underline">Open</a></label>}{message&&<p role="status" className="w-full text-zinc-400">{message}</p>}</section>;
}
