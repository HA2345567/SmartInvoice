'use client';

import Link from 'next/link';
import {UserRound,Settings,CreditCard,Crown,Download, CircleHelp,MessageSquare,Mail,LogOut,ChevronDown,Timer,Search} from 'lucide-react';
import {DropdownMenu,DropdownMenuTrigger,DropdownMenuContent,DropdownMenuItem,DropdownMenuLabel,DropdownMenuSeparator} from '@/components/ui/dropdown-menu';
import {UserAvatar} from '@/components/UserAvatar';
import {useToast} from '@/hooks/use-toast';
import {downloadWorkspace} from '@/lib/download-workspace';
import {WorkspaceSelector} from './WorkspaceSelector';
import {WorkspaceNotifications} from './WorkspaceNotifications';
import {HeaderTimer} from './HeaderTimer';
import type {WorkspacePlanState} from '@/hooks/useWorkspacePlan';

export function WorkspaceHeaderActions({user,plan,onSearch,onLogout}:{user:{id:string;name?:string|null;email?:string|null;avatar?:string|null};plan:WorkspacePlanState;onSearch:()=>void;onLogout:()=>void}){
 const {toast}=useToast();
 const planLabel=plan.status==='trial'?plan.daysRemaining+' days left in trial':plan.status==='expired'?'Trial expired':plan.status==='paid'?'Paid workspace':'Free workspace';
 async function download(){
  try{await downloadWorkspace();toast({title:'Workspace download started'});}
  catch(error){toast({title:'Download failed',description:error instanceof Error?error.message:'Please retry.',variant:'destructive'});}
 }
 return <div className="workspace-header-actions">
  <div className="workspace-header-selector"><WorkspaceSelector/></div>
  <Link href="/dashboard/upgrade" className="workspace-header-upgrade"><Crown size={15}/> <span>Upgrade</span></Link>
  <HeaderTimer key={`timer-${user.id}`} userId={user.id}/>
  <button type="button" className="workspace-header-icon desktop-header-action" aria-label="Search pages" onClick={onSearch}><Search size={17}/></button>
  <WorkspaceNotifications key={`notifications-${user.id}`} userId={user.id} name={user.name}/>
  <DropdownMenu>
   <DropdownMenuTrigger asChild><button type="button" className="workspace-profile-trigger" aria-label="Open profile menu"><UserAvatar name={user.name} src={user.avatar} className="header-profile-photo"/><ChevronDown size={13}/></button></DropdownMenuTrigger>
   <DropdownMenuContent align="end" sideOffset={10} className="workspace-profile-menu">
    <DropdownMenuLabel className="profile-menu-heading"><UserAvatar name={user.name} src={user.avatar} className="sidebar-account-photo"/><span className="min-w-0"><strong>{user.name||'User'}</strong><small>{user.email}</small><em>{planLabel}</em></span></DropdownMenuLabel>
    <DropdownMenuItem asChild className="profile-menu-upgrade"><Link href="/dashboard/upgrade"><Crown size={16}/> Workspace plans</Link></DropdownMenuItem>
    <DropdownMenuSeparator/>
    <DropdownMenuItem asChild><Link href="/dashboard/settings#account"><UserRound size={16}/> Account</Link></DropdownMenuItem>
    <DropdownMenuItem asChild><Link href="/dashboard/settings"><Settings size={16}/> Workspace settings</Link></DropdownMenuItem>
    <DropdownMenuItem asChild><Link href="/dashboard/settings#billing"><CreditCard size={16}/> Billing</Link></DropdownMenuItem>
    <DropdownMenuItem onSelect={()=>void download()}><Download size={16}/> Download workspace data</DropdownMenuItem>
    <DropdownMenuItem className="mobile-profile-action" onSelect={onSearch}><Search size={16}/> Search pages</DropdownMenuItem>
    <DropdownMenuItem asChild><Link href="/dashboard/time"><Timer size={16}/> Time tracker</Link></DropdownMenuItem>
    <DropdownMenuSeparator/>
    <DropdownMenuItem asChild><Link href="/#faq"><CircleHelp size={16}/> Help</Link></DropdownMenuItem>
    <DropdownMenuItem onSelect={()=>window.dispatchEvent(new Event('smartinvoice:open-feedback'))}><MessageSquare size={16}/> Send feedback</DropdownMenuItem>
    <DropdownMenuItem asChild><a href="mailto:support@smartinvoice.dev"><Mail size={16}/> Contact</a></DropdownMenuItem>
    <DropdownMenuSeparator/>
    <DropdownMenuItem className="profile-logout" onSelect={onLogout}><LogOut size={16}/> Log out</DropdownMenuItem>
   </DropdownMenuContent>
  </DropdownMenu>
 </div>;
}
