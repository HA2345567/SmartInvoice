import {NextRequest,NextResponse,after} from 'next/server';
import {getAuthUser} from './auth-helpers';
import {AuthService} from './auth';
import {prisma} from './prisma';
import {readOwnerEntitlement} from './subscription-billing';

export type WorkspaceRole='owner'|'editor'|'viewer';
export class WorkspaceAccessError extends Error {
 constructor(message:string,public status=403){super(message);}
}
export const WORKSPACE_COOKIE='active-workspace';
type Identity=NonNullable<Awaited<ReturnType<typeof getAuthUser>>>;
export type WorkspaceUser=Identity&{actorId:string;workspaceId:string|null;workspaceRole:WorkspaceRole};
type ResolverDependencies={authenticate:typeof getAuthUser;db:typeof prisma;ownerById:typeof AuthService.getUserById};
type WorkspaceSelection={id:string;ownerId:string;members:{role:string}[]};

/** The caller identity remains separate from the selected resource-owner scope. */
export function createWorkspaceResolver(dependencies:ResolverDependencies){
 const requests=new WeakMap<NextRequest,Promise<WorkspaceUser|null>>();
 const pendingMemberships=new Map<string,Promise<WorkspaceSelection|null>>();
 return function resolve(request:NextRequest):Promise<WorkspaceUser|null>{
  const cached=requests.get(request);if(cached)return cached;
  const pending=(async()=>{
   const actor=await dependencies.authenticate(request);if(!actor)return null;
   const selected=request.cookies.get(WORKSPACE_COOKIE)?.value;
   if(!selected)return {...actor,actorId:actor.id,workspaceId:null,workspaceRole:'owner' as const};
   if(!/^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i.test(selected))throw new WorkspaceAccessError('Selected workspace is not available. Choose a workspace again.');
   const membershipKey=JSON.stringify([actor.id,selected]);
   let membership=pendingMemberships.get(membershipKey);
   if(!membership){
    membership=dependencies.db.workspace.findUnique({where:{id:selected},select:{id:true,ownerId:true,members:{where:{userId:actor.id},select:{role:true}}}});
    if(pendingMemberships.size<1024){pendingMemberships.set(membershipKey,membership);const active=membership;void membership.finally(()=>{if(pendingMemberships.get(membershipKey)===active)pendingMemberships.delete(membershipKey);}).catch(()=>{});}
   }
   const workspace=await membership;
   if(!workspace)throw new WorkspaceAccessError('Selected workspace is no longer available.');
   const memberRole=workspace.members[0]?.role;
   const role=workspace.ownerId===actor.id?'owner':memberRole&&['editor','viewer'].includes(memberRole)?memberRole:undefined;
   if(!role||!['owner','editor','viewer'].includes(role))throw new WorkspaceAccessError('Workspace access was removed. Choose an available workspace.');
   if(role==='owner')return {...actor,actorId:actor.id,workspaceId:workspace.id,workspaceRole:'owner' as const};
   const owner=await dependencies.ownerById(workspace.ownerId);
   if(!owner)throw new WorkspaceAccessError('Workspace owner is not available.');
   // Never expose an owner's AI credentials through a shared context.
   return {id:owner.id,email:owner.email,name:owner.name,company:owner.company,companyAddress:owner.companyAddress,companyGST:owner.companyGST,companyPhone:owner.companyPhone,companyWebsite:owner.companyWebsite,actorId:actor.id,workspaceId:workspace.id,workspaceRole:role as WorkspaceRole};
  })();
  requests.set(request,pending);return pending;
 };
}
export const getWorkspaceUser=createWorkspaceResolver({authenticate:getAuthUser,db:prisma,ownerById:AuthService.getUserById.bind(AuthService)});

export function workspaceErrorResponse(error:unknown){
 if(error instanceof WorkspaceAccessError)return NextResponse.json({error:error.message},{status:error.status});
 if((error as any)?.status===503)return NextResponse.json({error:'Authentication service is temporarily unavailable. Please retry.'},{status:503,headers:{'Retry-After':'5'}});
 console.error('Workspace access failed',{
  code:(error as any)?.code||'INTERNAL',
  type:error instanceof Error?error.name:typeof error,
  frames:error instanceof Error?error.stack?.split('\n').slice(1,4):undefined,
 });
 return NextResponse.json({error:'Workspace service is temporarily unavailable. Please retry.'},{status:503,headers:{'Retry-After':'5'}});
}
type Handler=(request:NextRequest,...args:any[])=>Promise<Response>;
type ReadSnapshot={body:ArrayBuffer;status:number;statusText:string;headers:[string,string][]};
async function snapshotResponse(response:Response):Promise<ReadSnapshot>{
 return {body:await response.arrayBuffer(),status:response.status,statusText:response.statusText,headers:Array.from(response.headers.entries())};
}
function restoreResponse(snapshot:ReadSnapshot){
 const body=[204,205,304].includes(snapshot.status)?null:snapshot.body.slice(0);
 return new Response(body,{status:snapshot.status,statusText:snapshot.statusText,headers:snapshot.headers});
}
type SharedRead={pending:Promise<ReadSnapshot>;invalidated:boolean};
const sharedReads=new Map<string,SharedRead>();
const completedReads=new Map<string,{expiresAt:number;response:ReadSnapshot}>();
function readCacheTtl(){const value=Number.parseInt(process.env.WORKSPACE_READ_CACHE_TTL_MS||'500',10);return Number.isFinite(value)?Math.max(0,Math.min(2000,value)):500;}
function routeRoot(request:NextRequest){const parts=request.nextUrl.pathname.split('/').filter(Boolean);return parts.length>=2?`/${parts[0]}/${parts[1]}`:request.nextUrl.pathname;}
function invalidateRouteReads(user:WorkspaceUser,request:NextRequest){
 const prefix=JSON.stringify([user.id,routeRoot(request)]).slice(0,-1)+',';
 for(const key of Array.from(completedReads.keys()))if(key.startsWith(prefix))completedReads.delete(key);
 for(const [key,read] of Array.from(sharedReads.entries()))if(key.startsWith(prefix)){read.invalidated=true;sharedReads.delete(key);}
}
type BillingBoundary={enabled:()=>boolean;entitlement:(userId:string)=>Promise<{entitled:boolean;seatLimit?:number}>};
const defaultBilling:BillingBoundary={enabled:()=>process.env.BILLING_ENFORCE_SUBSCRIPTIONS==='true',entitlement:async userId=>(await import('./workspace-entitlement')).readWorkspaceEntitlement(userId,prisma)};
export function createWorkspaceBoundary(resolve:typeof getWorkspaceUser,billing:BillingBoundary=defaultBilling){
 return function wrap(handler:Handler):Handler{
  return (async(request:NextRequest,...args:any[])=>{
   try{
    if(args[0]?.params)args[0]={...args[0],params:await args[0].params};
    const user=await resolve(request);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
    if(!['GET','HEAD','OPTIONS'].includes(request.method)&&user.workspaceRole==='viewer')return NextResponse.json({error:'Viewer access is read-only.'},{status:403});
    const path=request.nextUrl.pathname;
    const billingExempt=path.startsWith('/api/billing/')||path==='/api/workspaces'||path.startsWith('/api/workspaces/')||path==='/api/invoices/preview';
    if(billing.enabled()&&!billingExempt&&!['GET','HEAD','OPTIONS'].includes(request.method)){
     // Shared members inherit their selected owner's plan; they do not each pay.
     const access=await billing.entitlement(user.id);
     if(user.workspaceRole!=='owner'&&access.seatLimit===1)return NextResponse.json({error:'The workspace owner needs a Team plan for shared workspace editing.',code:'TEAM_PLAN_REQUIRED'},{status:402});
     if(!access.entitled)return NextResponse.json({error:'Your trial has ended. Choose Solo or Team to continue editing your workspace. Invoicing and PDF downloads remain free.',code:'SUBSCRIPTION_REQUIRED',billingUrl:'/dashboard/upgrade'},{status:402,headers:{'Cache-Control':'private, no-store'}});
    }
    if(request.method!=='GET'){
     const response=await handler(request,...args);
     if(response.status>=200&&response.status<400){
      invalidateRouteReads(user,request);
      // Complete the user's write before optional external notifications run.
      try{after(async()=>{try{const {publishWorkspaceMutation}=await import('./workspace-integrations');await publishWorkspaceMutation(user.id,request.method,request.nextUrl.pathname);}catch{/* Integration failures never undo successful business writes. */}});}catch{/* Direct handler tests have no Next request lifecycle. */}
     }
     return response;
    }
    // Cache successful, actor-scoped reads briefly and coalesce concurrent misses.
    // Membership is resolved on every request; writes invalidate their route's cache.
    const key=JSON.stringify([user.id,routeRoot(request),user.actorId,user.workspaceId,user.workspaceRole,request.url]);
    const cached=completedReads.get(key);
    if(cached){if(cached.expiresAt>Date.now())return restoreResponse(cached.response);completedReads.delete(key);}
    let read=sharedReads.get(key);
    if(!read){read={pending:handler(request,...args).then(snapshotResponse),invalidated:sharedReads.size>=1024};if(sharedReads.size<1024){sharedReads.set(key,read);const active=read;void read.pending.finally(()=>{if(sharedReads.get(key)===active)sharedReads.delete(key);}).catch(()=>{});}}
    const response=await read.pending,ttl=readCacheTtl();
    if(response.status===200&&ttl>0&&!read.invalidated){while(completedReads.size>=512)completedReads.delete(completedReads.keys().next().value!);completedReads.set(key,{expiresAt:Date.now()+ttl,response});}
    return restoreResponse(response);
   }catch(error){return workspaceErrorResponse(error);}
  });
 };
}
export const withWorkspaceAccess=createWorkspaceBoundary(getWorkspaceUser);
