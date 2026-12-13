'use client';
import {useCallback, useEffect, useRef, useState} from 'react';

type RecordItem={id:string;_version?:number};
/** Authenticated persistence; never imports unscoped legacy browser drafts automatically. */
export function useWorkspaceCollection<T extends RecordItem>(kind:'products'|'quotes'|'pages'|'preferences',legacyKey?:string) {
 const [items,setItems]=useState<T[]>([]),[error,setError]=useState(''),[loading,setLoading]=useState(true),[saving,setSaving]=useState(false);
 const current=useRef<T[]>([]),busy=useRef(false),ready=useRef(false),mounted=useRef(true);
 const [legacyAvailable,setLegacyAvailable]=useState(false);
 useEffect(()=>{if(legacyKey){try{const saved=localStorage.getItem(legacyKey);setLegacyAvailable(Boolean(saved&&JSON.parse(saved).length));}catch{/* Legacy drafts remain untouched. */}}},[legacyKey]);
 const reload=useCallback(async()=>{
  const records:T[]=[];let cursor='';
  do {const response=await fetch(`/api/${kind}${cursor?`?cursor=${encodeURIComponent(cursor)}`:''}`,{cache:'no-store',credentials:'include'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Unable to load records');records.push(...body);cursor=response.headers.get('X-Next-Cursor')||'';}while(cursor);
  if(mounted.current){current.current=records;setItems(records);ready.current=true;}
 },[kind]);
 useEffect(()=>{mounted.current=true;ready.current=false;reload().catch(e=>{if(mounted.current)setError(e.message);}).finally(()=>{if(mounted.current)setLoading(false);});return()=>{mounted.current=false;};},[reload]);
 const persist=async(next:T[]):Promise<boolean>=>{
  if(busy.current||!ready.current){setError('Please wait until your records finish loading.');return false;}
  busy.current=true;setSaving(true);setError('');
  try{
   const previous=current.current;const result=[...previous];
   for(const item of next){
    const old=previous.find(p=>p.id===item.id);if(old&&JSON.stringify(old)===JSON.stringify(item))continue;
    // Use the version attached to the edited document, preserving stale-edit detection.
    const response=await fetch(`/api/${kind}${old?`/${encodeURIComponent(item.id)}`:''}`,{method:old?'PUT':'POST',headers:{'Content-Type':'application/json'},credentials:'include',body:JSON.stringify({...item,_version:item._version??old?._version})});
    const body=await response.json();if(!response.ok)throw new Error(body.error||'Unable to save document');const index=result.findIndex(p=>p.id===item.id);if(index<0)result.unshift(body);else result[index]=body;
   }
   for(const old of previous.filter(p=>!next.some(n=>n.id===p.id))){const response=await fetch(`/api/${kind}/${encodeURIComponent(old.id)}`,{method:'DELETE',headers:{'If-Match':String(old._version)},credentials:'include'});if(!response.ok){const body=await response.json();throw new Error(body.error||'Unable to delete document');}result.splice(result.findIndex(p=>p.id===old.id),1);}
   current.current=result;setItems(result);return true;
  }catch(e){setError(e instanceof Error?e.message:'Unable to save document');try{await reload();}catch{/* Keep the original failure visible and retain the editor draft. */}return false;}
  finally{busy.current=false;setSaving(false);}
 };
 const importLegacy=async()=>{
  if(!legacyKey)return false;
  try{
   const raw=localStorage.getItem(legacyKey)||'[]';if(raw.length>2_000_000)throw new Error('Browser drafts are too large to import together.');
   const legacy=JSON.parse(raw);if(!Array.isArray(legacy)||legacy.length>250)throw new Error('Invalid browser drafts.');
   const imported:T[]=[];
   for(const record of legacy){const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(record)));const id='import-'+Array.from(new Uint8Array(hash)).map(v=>v.toString(16).padStart(2,'0')).join('').slice(0,40);if(!current.current.some(item=>item.id===id))imported.push({...record,id,_version:undefined});}
   const saved=await persist([...imported,...current.current]);if(saved)setLegacyAvailable(false);return saved;
  }catch(e){setError(e instanceof Error?e.message:'Unable to import browser drafts');return false;}
 };
 return {items,error,loading,saving,persist,getRecord:(id:string)=>current.current.find(item=>item.id===id),legacyAvailable,importLegacy};
}
