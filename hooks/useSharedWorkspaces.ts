'use client';

import {useCallback,useEffect,useRef,useState} from 'react';

export type WorkspaceRole='owner'|'editor'|'viewer';
export type SharedWorkspace={id:string;name:string;ownerId:string;role:WorkspaceRole};

export async function workspaceRequest<T>(path:string,method='GET',body?:unknown):Promise<T>{
 const response=await fetch(path,{method,credentials:'include',cache:'no-store',headers:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const result=response.status===204?null:await response.json().catch(()=>null);
 if(!response.ok)throw new Error(result?.error||'Workspace request failed. Please retry.');
 return result as T;
}

export function useSharedWorkspaces(userId?:string){
 const [workspaces,setWorkspaces]=useState<SharedWorkspace[]>([]),[activeId,setActiveId]=useState(''),[loading,setLoading]=useState(Boolean(userId)),[error,setError]=useState('');
 const request=useRef(0);
 const reload=useCallback(async()=>{
  const version=++request.current;
  if(!userId){setWorkspaces([]);setActiveId('');setLoading(false);return;}
  setLoading(true);setError('');
  try{
   const result=await workspaceRequest<{workspaces:SharedWorkspace[];activeWorkspaceId:string|null}>('/api/workspaces');
   if(version!==request.current)return;
   setWorkspaces(Array.from(new Map(result.workspaces.map(workspace=>[workspace.id,workspace])).values()));
   setActiveId(result.activeWorkspaceId||result.workspaces.find(w=>w.ownerId===userId)?.id||'');
  }catch(e){if(version===request.current)setError(e instanceof Error?e.message:'Unable to load workspaces.');}
  finally{if(version===request.current)setLoading(false);}
 },[userId]);
 useEffect(()=>{
  void reload();
  const onWorkspaceChanged=()=>void reload();
  window.addEventListener('smartinvoice:workspace-changed',onWorkspaceChanged);
  return()=>{request.current++;window.removeEventListener('smartinvoice:workspace-changed',onWorkspaceChanged);};
 },[reload]);
 const active=workspaces.find(w=>w.id===activeId);
 return {workspaces,activeId,active,loading,error,reload};
}

export async function selectSharedWorkspace(id:string){
 await workspaceRequest(`/api/workspaces/${encodeURIComponent(id)}/select`,'POST');
 // Trigger scoped clients to discard old-account state and reload without a
 // full document navigation. The workspace cookie is already set by the API.
 window.dispatchEvent(new Event('smartinvoice:workspace-changed'));
}
