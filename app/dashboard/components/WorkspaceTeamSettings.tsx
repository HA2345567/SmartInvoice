'use client';

import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {Users,UserPlus,Loader2,Trash2,Check,RefreshCw,Copy} from 'lucide-react';
import {useAuth} from '@/contexts/AuthContext';
import {selectSharedWorkspace,useSharedWorkspaces,workspaceRequest,type WorkspaceRole} from '@/hooks/useSharedWorkspaces';

type Member={id:string;userId:string;role:WorkspaceRole;user:{id:string;name:string;email:string}};
type Invitation={id:string;email:string;role:'editor'|'viewer';expiresAt:string};
type ReceivedInvitation=Invitation&{workspace:{id:string;name:string;ownerId:string}};

export function WorkspaceTeamSettings(){
 const {user}=useAuth();
 const {active,activeId,workspaces,loading:workspaceLoading,error:workspaceError,reload:reloadWorkspaces}=useSharedWorkspaces(user?.id);
 const [members,setMembers]=useState<Member[]>([]),[pending,setPending]=useState<Invitation[]>([]),[received,setReceived]=useState<ReceivedInvitation[]>([]);
 const [email,setEmail]=useState(''),[role,setRole]=useState<'editor'|'viewer'>('editor'),[busy,setBusy]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const [invitationLink,setInvitationLink]=useState(''),[tokens,setTokens]=useState<Record<string,string>>({});
 useEffect(()=>{
  const url=new URL(window.location.href),id=url.searchParams.get('invitation'),token=url.searchParams.get('token');
  if(id&&token&&/^[a-f0-9]{64}$/i.test(token))setTokens(current=>({...current,[id]:token}));
  if(id||token){url.searchParams.delete('token');url.searchParams.delete('invitation');window.history.replaceState(null,'',url.pathname+url.search+(url.hash||'#team'));}
 },[]);
 const canManage=active?.role==='owner';
 const reloadMembers=useCallback(async()=>{
  if(!activeId)return;
  const result=await workspaceRequest<{members:Member[];pendingInvitations:Invitation[]}>(`/api/workspaces/${encodeURIComponent(activeId)}/members`);
  setMembers(result.members);setPending(result.pendingInvitations||[]);
 },[activeId]);
 const reloadInvitations=useCallback(async()=>{
  const result=await workspaceRequest<{invitations:ReceivedInvitation[]}>('/api/workspaces/invitations');setReceived(result.invitations);
 },[]);
 useEffect(()=>{
  if(!activeId){setLoading(workspaceLoading);return;}
  let alive=true;setLoading(true);setError('');setMembers([]);setPending([]);
  Promise.all([reloadMembers(),reloadInvitations()]).catch(e=>{if(alive)setError(e instanceof Error?e.message:'Unable to load team.');}).finally(()=>{if(alive)setLoading(false);});
  return()=>{alive=false;};
 },[activeId,workspaceLoading,reloadMembers,reloadInvitations]);
 async function action(key:string,run:()=>Promise<void>){
  if(busy)return;setBusy(key);setError('');setNotice('');
  try{await run();}catch(e){setError(e instanceof Error?e.message:'Unable to complete this action.');}
  finally{setBusy('');}
 }
 async function invite(event:FormEvent){
  event.preventDefault();
  await action('invite',async()=>{
   const result=await workspaceRequest<{invitation:Invitation;token:string;emailSent?:boolean}>(`/api/workspaces/${encodeURIComponent(activeId)}/members`,'POST',{email:email.trim(),role,sendEmail:true});
   const url=new URL('/dashboard/settings',window.location.origin);url.searchParams.set('invitation',result.invitation.id);url.searchParams.set('token',result.token);url.hash='team';setInvitationLink(url.toString());
   setEmail('');await reloadMembers();setNotice(result.emailSent?'Invitation email sent. You can also copy the private link below.':'Invitation created (email not sent). Copy the private link below and share it with this teammate.');
  });
 }
 async function accept(invitation:ReceivedInvitation){
  await action('accept:'+invitation.id,async()=>{
   let token=(tokens[invitation.id]||'').trim();
   if(token.includes('://')){try{const url=new URL(token);if(url.searchParams.get('invitation')!==invitation.id)throw new Error();token=url.searchParams.get('token')||'';}catch{throw new Error('This invitation link is invalid or belongs to a different invitation.');}}
   if(!/^[a-f0-9]{64}$/i.test(token))throw new Error('Paste the private invitation link or token shared by the workspace owner.');
   const result=await workspaceRequest<{workspaceId:string}>(`/api/workspaces/invitations/${encodeURIComponent(invitation.id)}/accept`,'POST',{token});
   await selectSharedWorkspace(result.workspaceId);
  });
 }
 async function changeRole(member:Member,next:'editor'|'viewer'){
  await action('role:'+member.id,async()=>{await workspaceRequest(`/api/workspaces/${encodeURIComponent(activeId)}/members/${encodeURIComponent(member.id)}`,'PATCH',{role:next});await reloadMembers();setNotice('Member role updated.');});
 }
 async function remove(member:Member){
  await action('remove:'+member.id,async()=>{await workspaceRequest(`/api/workspaces/${encodeURIComponent(activeId)}/members/${encodeURIComponent(member.id)}`,'DELETE');await reloadMembers();setNotice('Workspace access removed.');});
 }
 const showError=error||workspaceError;
 return <div className="space-y-5">
  <section className="settings-reference-card">
   <div className="flex flex-wrap items-start justify-between gap-3"><div><h2>Your team</h2><p className="settings-muted mt-1">Share invoices, customers, projects and work with your team.</p></div><button type="button" disabled={Boolean(busy)||loading||workspaceLoading} onClick={()=>void action('refresh',async()=>{await reloadWorkspaces();await Promise.all([reloadMembers(),reloadInvitations()]);})} className="settings-icon-button" aria-label="Refresh team"><RefreshCw className="h-4 w-4"/></button></div>
   {showError&&<p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-xs leading-5 text-red-200">{showError}</p>}
   {notice&&<p role="status" className="mt-4 flex gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-3 text-xs leading-5 text-emerald-100"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0"/>{notice}</p>}
   {workspaceLoading?<p role="status" className="settings-muted mt-5">Loading workspaces…</p>:<div className="mt-5 flex flex-wrap items-center gap-3"><label className="settings-field min-w-0 flex-1">Workspace<select aria-label="Team workspace" value={activeId} disabled={Boolean(busy)} onChange={e=>void action('switch',async()=>{await selectSharedWorkspace(e.target.value);})}>{workspaces.map(w=><option key={w.id} value={w.id}>{w.name} · {w.role}</option>)}</select></label><span className="settings-owner mt-5 capitalize">{active?.role||'No access'}</span></div>}
   <p className="settings-muted mt-4">Owners manage access. Editors manage workspace records. Viewers can read workspace records.</p>
  </section>
  {received.length>0&&<section className="settings-reference-card"><h2>Invitations for you</h2><div className="mt-4 space-y-3">{received.map(invitation=><div key={invitation.id} className="space-y-4 rounded-xl border border-white/10 p-4"><div><p className="text-sm font-medium">{invitation.workspace.name}</p><p className="settings-muted mt-1">Join as {invitation.role} · {invitation.email}</p><p className="settings-muted mt-1">Expires {new Date(invitation.expiresAt).toLocaleDateString()}</p></div><label className="settings-field">Private invitation link or token<input aria-label={`Invitation token for ${invitation.workspace.name}`} type="password" value={tokens[invitation.id]||''} onChange={e=>setTokens(current=>({...current,[invitation.id]:e.target.value}))} autoComplete="off" placeholder="Paste the link shared by the owner" disabled={Boolean(busy)}/></label><button type="button" disabled={Boolean(busy)||!tokens[invitation.id]?.trim()} onClick={()=>void accept(invitation)} className="runey-primary">{busy==='accept:'+invitation.id?<Loader2 className="h-4 w-4 animate-spin"/>:<Check className="h-4 w-4"/>}Accept invitation</button></div>)}</div></section>}
  {canManage&&<section className="settings-reference-card"><h2 className="flex items-center gap-2"><UserPlus className="h-4 w-4"/>Invite a teammate</h2><form onSubmit={invite} className="mt-5 space-y-4"><div className="grid gap-4 sm:grid-cols-[1fr_160px]"><label className="settings-field">Email address<input required type="email" maxLength={320} value={email} onChange={e=>setEmail(e.target.value)} disabled={Boolean(busy)} autoComplete="off" placeholder="teammate@company.com"/></label><label className="settings-field">Role<select aria-label="Invitation role" value={role} onChange={e=>setRole(e.target.value as 'editor'|'viewer')} disabled={Boolean(busy)}><option value="editor">Editor</option><option value="viewer">Viewer</option></select></label></div><p className="settings-muted">The teammate will receive an invitation email when email delivery is configured, or you can share the private link directly.</p><button type="submit" disabled={Boolean(busy)||loading||!email.trim()} className="runey-primary">{busy==='invite'?<Loader2 className="h-4 w-4 animate-spin"/>:<UserPlus className="h-4 w-4"/>}Create invitation</button></form>{invitationLink&&<div className="mt-5 rounded-xl border border-emerald-400/20 p-4"><label className="settings-field">Private invitation link<input aria-label="Private invitation link" readOnly value={invitationLink} onFocus={e=>e.currentTarget.select()}/></label><p className="settings-muted mt-2">Copy this link now. Its secret cannot be retrieved later. Creating another invitation for this email replaces the old link.</p><button type="button" onClick={()=>void action('copy',async()=>{await navigator.clipboard.writeText(invitationLink);setNotice('Invitation link copied. Share it only with the intended teammate.');})} disabled={Boolean(busy)} className="runey-primary mt-3"><Copy className="h-4 w-4"/>Copy invitation link</button></div>}</section>}
  <section className="settings-reference-card"><h2 className="flex items-center gap-2"><Users className="h-4 w-4"/>Members{!loading?` (${members.length})`:''}</h2>{loading?<p role="status" className="settings-muted mt-4">Loading members…</p>:members.length?<ul className="mt-4 divide-y divide-white/[.06]">{members.map(member=><li key={member.id} className="flex flex-wrap items-center gap-3 py-4"><span className="settings-avatar">{member.user.name?.charAt(0)||member.user.email.charAt(0).toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{member.user.name||member.user.email}{member.userId===user?.id?' (you)':''}</p><p className="settings-muted mt-1 break-all">{member.user.email}</p></div>{canManage&&member.role!=='owner'?<><label><span className="sr-only">Role for {member.user.email}</span><select value={member.role} disabled={Boolean(busy)} onChange={e=>void changeRole(member,e.target.value as 'editor'|'viewer')} className="rounded-lg border border-white/10 bg-[#0c0d0e] p-2 text-xs"><option value="editor">Editor</option><option value="viewer">Viewer</option></select></label><button type="button" disabled={Boolean(busy)} onClick={()=>void remove(member)} aria-label={`Remove ${member.user.email} from workspace`} title="Remove workspace access" className="settings-icon-button text-red-300"><Trash2 className="h-4 w-4"/></button></>:<span className="settings-owner capitalize">{member.role}</span>}</li>)}</ul>:<p className="settings-muted mt-4">No team members could be loaded.</p>}</section>
  {canManage&&pending.length>0&&<section className="settings-reference-card"><h2>Pending invitations</h2><ul className="mt-4 divide-y divide-white/[.06]">{pending.map(invitation=><li key={invitation.id} className="flex flex-wrap justify-between gap-3 py-3"><div><p className="text-sm">{invitation.email}</p><p className="settings-muted mt-1">Expires {new Date(invitation.expiresAt).toLocaleDateString()}</p></div><span className="settings-owner capitalize">{invitation.role}</span></li>)}</ul></section>}
 </div>;
}
