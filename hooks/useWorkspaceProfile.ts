'use client';

import {useEffect,useState} from 'react';
import {workspaceRequest,type WorkspaceRole} from './useSharedWorkspaces';
import {BRANDING_CHANGED_EVENT,readBusinessLogo} from '@/lib/browser-branding';

export type WorkspaceSeller={id:string;name:string;email:string;company?:string;companyAddress?:string;companyGST?:string;companyPhone?:string;companyWebsite?:string;avatar?:string;currency?:string;invoicePrefix?:string;defaultTerms?:string;defaultNotes?:string;defaultGstRate?:number;defaultTaxRate?:number;businessLogo?:string};
type Preferences={id:string;values:Record<string,unknown>};
type Profile={owner:WorkspaceSeller;workspaceId:string|null;role:WorkspaceRole};

/** Workspace seller defaults are separate from the identity of the signed-in member. */
export function useWorkspaceProfile(userId?:string){
 const [profile,setProfile]=useState<Profile|null>(null),[preferences,setPreferences]=useState<Preferences[]>([]),[loading,setLoading]=useState(Boolean(userId)),[error,setError]=useState('');
 useEffect(()=>{
  let alive=true,sequence=0;setProfile(null);setPreferences([]);setError('');setLoading(Boolean(userId));
  if(!userId)return;
  const load=()=>{const current=++sequence;return Promise.all([workspaceRequest<Profile>('/api/workspaces/profile'),workspaceRequest<Preferences[]>('/api/preferences')]).then(([result,records])=>{
   if(!alive||current!==sequence)return;
   const business=records.find(record=>record.id==='business')?.values||{},branding=records.find(record=>record.id==='branding')?.values||{};
   const value=(key:string,fallback?:string)=>typeof business[key]==='string'?String(business[key]):fallback;
   const owner={...result.owner,company:value('Business Name',result.owner.company),email:value('Email',result.owner.email)||'',companyPhone:value('Phone',result.owner.companyPhone),companyWebsite:value('Website',result.owner.companyWebsite),companyAddress:value('Address',result.owner.companyAddress),companyGST:value('Tax ID / VAT Number',result.owner.companyGST),businessLogo:typeof branding.Logo==='string'?branding.Logo:readBusinessLogo(result.owner.id)??result.owner.avatar??''};
   setProfile({...result,owner});setPreferences(records);setError('');
  }).catch(e=>{if(alive&&current===sequence)setError(e instanceof Error?e.message:'Unable to load workspace seller details.');}).finally(()=>{if(alive&&current===sequence)setLoading(false);});};
  const refresh=()=>{void load();};
  refresh();window.addEventListener('focus',refresh);window.addEventListener(BRANDING_CHANGED_EVENT,refresh);
  return()=>{alive=false;window.removeEventListener('focus',refresh);window.removeEventListener(BRANDING_CHANGED_EVENT,refresh);};
 },[userId]);
 return {profile,owner:profile?.owner,role:profile?.role,preferences,loading,error};
}
