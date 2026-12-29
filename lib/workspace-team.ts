import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {getAuthUser} from './auth-helpers';
import {prisma} from './prisma';
import {WORKSPACE_COOKIE,WorkspaceAccessError,workspaceErrorResponse,type WorkspaceRole} from './workspace-access';
import {checkRateLimit} from './rate-limit';
import {EmailService} from './email-service';
import {renderEmailTemplate} from './email-templates';
import {randomBytes,createHash,timingSafeEqual} from 'crypto';
import {assertWorkspaceSeatAvailable} from './workspace-seat-limit';

type Actor=NonNullable<Awaited<ReturnType<typeof getAuthUser>>>;
type Context={params:{id:string;memberId?:string}};
const uuid=z.string().uuid(),role=z.enum(['editor','viewer']);
const noStore={'Cache-Control':'private, no-store'};
function json(body:unknown,status=200){return NextResponse.json(body,{status,headers:noStore});}
function boundary(handler:(req:NextRequest,user:Actor,context:Context)=>Promise<Response>){return async(req:NextRequest,context:any={params:{id:''}})=>{
 try{context={...context,params:await context.params};const user=await getAuthUser(req);if(!user)return json({error:'Unauthorized'},401);return await handler(req,user,context);}
 catch(error){if(error instanceof z.ZodError||error instanceof SyntaxError)return json({error:'Invalid workspace request.'},400);if([402,409].includes((error as any)?.status))return json({error:(error as Error).message},(error as any).status);return workspaceErrorResponse(error);}
};}
async function payload(req:NextRequest){const raw=await req.text();if(raw.length>10000)throw new WorkspaceAccessError('Request is too large.',413);return raw?JSON.parse(raw):{};}
export async function ensureOwnedWorkspace(user:Actor,name?:string,store:any=prisma){
 try{return await store.workspace.upsert({where:{ownerId:user.id},create:{ownerId:user.id,name:name||user.company||`${user.name||'My'} workspace`,members:{create:{userId:user.id,role:'owner'}}},update:{}});}
 catch(error){
  // Concurrent first page loads can race profile and workspace initialization.
  // PostgreSQL reports P2002 for the losing upsert; return the winner's row.
  if((error as any)?.code==='P2002'){
   const existing=await store.workspace.findUnique({where:{ownerId:user.id}});
   if(existing)return existing;
  }
  throw error;
 }
}
async function accessible(user:Actor,id:string,ownerOnly=false){
 const workspace=await prisma.workspace.findUnique({where:{id:uuid.parse(id)},include:{members:{where:{userId:user.id},select:{role:true}}}});
 const memberRole=workspace?.members[0]?.role;
 const userRole=workspace?.ownerId===user.id?'owner':memberRole&&['editor','viewer'].includes(memberRole)?memberRole:undefined;
 if(!workspace||!userRole)throw new WorkspaceAccessError('Workspace not found.',404);
 if(ownerOnly&&workspace.ownerId!==user.id)throw new WorkspaceAccessError('Only the workspace owner can manage members.');
 return {...workspace,role:userRole as WorkspaceRole};
}
export const listWorkspaces=boundary(async(req,user)=>{
 await ensureOwnedWorkspace(user);
 const rows=await prisma.workspace.findMany({where:{OR:[{ownerId:user.id},{members:{some:{userId:user.id}}}]},include:{members:{where:{userId:user.id},select:{role:true}}},orderBy:{createdAt:'asc'}});
 const workspaces=rows.map(row=>({id:row.id,name:row.name,ownerId:row.ownerId,role:row.ownerId===user.id?'owner':row.members[0].role}));
 const selected=req.cookies.get(WORKSPACE_COOKIE)?.value;
 const own=workspaces.find(w=>w.ownerId===user.id);
 return json({workspaces,activeWorkspaceId:selected&&workspaces.some(w=>w.id===selected)?selected:own?.id||null});
});
export const createWorkspace=boundary(async(req,user)=>{
 const input=z.object({name:z.string().trim().min(1).max(100).optional()}).parse(await payload(req));
 const workspace=await ensureOwnedWorkspace(user,input.name);
 return json({workspace:{id:workspace.id,name:workspace.name,ownerId:workspace.ownerId,role:'owner'}},201);
});
export const selectWorkspace=boundary(async(_req,user,{params})=>{
 const workspace=await accessible(user,params.id);
 const response=NextResponse.json({workspaceId:workspace.id,role:workspace.role},{headers:noStore});
 response.cookies.set(WORKSPACE_COOKIE,workspace.id,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:30*86400});return response;
});
export const renameWorkspace=boundary(async(req,user,{params})=>{
 const workspace=await accessible(user,params.id,true);
 const input=z.object({name:z.string().trim().min(1).max(100)}).parse(await payload(req));
 const updated=await prisma.workspace.update({where:{id:workspace.id},data:{name:input.name},select:{id:true,name:true,ownerId:true}});
 return json({workspace:{...updated,role:'owner'}});
});
export const listWorkspaceMembers=boundary(async(_req,user,{params})=>{
 const workspace=await accessible(user,params.id);
 const members=await prisma.workspaceMember.findMany({where:{workspaceId:workspace.id},select:{id:true,userId:true,role:true,user:{select:{id:true,name:true,email:true}}},orderBy:{createdAt:'asc'}});
 const pendingInvitations=workspace.role==='owner'?await prisma.workspaceInvitation.findMany({where:{workspaceId:workspace.id,acceptedAt:null,expiresAt:{gt:new Date()}},select:{id:true,email:true,role:true,expiresAt:true},orderBy:{createdAt:'desc'}}):[];
 return json({members,pendingInvitations});
});
export const inviteWorkspaceMember=boundary(async(req,user,{params})=>{
 const workspace=await accessible(user,params.id,true);
 const limited=checkRateLimit(`team:invite:${user.id}`,20,60000);if(!limited.allowed)return json({error:'Please wait before inviting more members.'},429);
 const input=z.object({email:z.string().trim().email().max(320).transform(v=>v.toLowerCase()),role,sendEmail:z.boolean().optional()}).parse(await payload(req));
 const token=randomBytes(32).toString('hex'),tokenHash=createHash('sha256').update(token).digest('hex');
 const invitation=await prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT id FROM workspaces WHERE id = ${workspace.id} FOR UPDATE`;
  const existing=await tx.workspaceMember.findFirst({where:{workspaceId:workspace.id,user:{email:input.email}},select:{id:true}});
  if(existing||input.email===user.email.toLowerCase())throw new WorkspaceAccessError('This account is already a workspace member.',409);
  await assertWorkspaceSeatAvailable(tx,workspace.ownerId,workspace.id,input.email);
  return tx.workspaceInvitation.upsert({where:{workspaceId_email:{workspaceId:workspace.id,email:input.email}},create:{workspaceId:workspace.id,email:input.email,role:input.role,tokenHash,expiresAt:new Date(Date.now()+7*86400000)},update:{role:input.role,tokenHash,expiresAt:new Date(Date.now()+7*86400000),acceptedAt:null},select:{id:true,email:true,role:true,expiresAt:true}});
 });
 let emailSent=false;
 if(input.sendEmail&&EmailService.isConfigured()){
  try{
   const baseUrl=(process.env.NEXT_PUBLIC_APP_URL||req.nextUrl.origin||'http://localhost:3000').replace(/\/+$/,'');
   const inviteUrl=`${baseUrl}/dashboard/settings?invitation=${encodeURIComponent(invitation.id)}&token=${encodeURIComponent(token)}#team`;
   const mailer=new EmailService();
   emailSent=await mailer.sendEmail({
    to:invitation.email,
    ...renderEmailTemplate('workspace_invitation',{inviter:user.name||user.email,workspace:workspace.name,role:invitation.role,invitation_url:inviteUrl,email:invitation.email}),
   });
  }catch(err){
   console.error('Workspace invitation email error:',err);
   emailSent=false;
  }
 }
 const delivery=emailSent
  ?'Invitation email sent. You can also copy the private link below.'
  :input.sendEmail
   ?'Invitation created, but email delivery failed or is not configured. Copy the private link below and share it with this teammate.'
   :'Share this one-time invitation token with the intended recipient. No email was sent.';
 return json({invitation,token,emailSent,delivery},201);
});
export const changeWorkspaceMember=boundary(async(req,user,{params})=>{
 const workspace=await accessible(user,params.id,true),input=z.object({role}).parse(await payload(req));
 const member=await prisma.workspaceMember.findFirst({where:{id:uuid.parse(params.memberId),workspaceId:workspace.id},select:{id:true,userId:true}});
 if(!member)throw new WorkspaceAccessError('Member not found.',404);
 if(member.userId===workspace.ownerId)throw new WorkspaceAccessError('The workspace owner cannot be demoted.',409);
 const changed=await prisma.workspaceMember.updateMany({where:{id:member.id,workspaceId:workspace.id,userId:{not:workspace.ownerId}},data:{role:input.role}});
 if(!changed.count)throw new WorkspaceAccessError('Member changed. Reload before editing.',409);
 return json({member:{...member,role:input.role}});
});
export const removeWorkspaceMember=boundary(async(_req,user,{params})=>{
 const workspace=await accessible(user,params.id,true);
 const member=await prisma.workspaceMember.findFirst({where:{id:uuid.parse(params.memberId),workspaceId:workspace.id},select:{id:true,userId:true}});
 if(!member)throw new WorkspaceAccessError('Member not found.',404);
 if(member.userId===workspace.ownerId)throw new WorkspaceAccessError('The workspace owner cannot be removed.',409);
 await prisma.workspaceMember.deleteMany({where:{id:member.id,workspaceId:workspace.id,userId:{not:workspace.ownerId}}});
 return new NextResponse(null,{status:204,headers:noStore});
});
export const listWorkspaceInvitations=boundary(async(_req,user)=>{
 const invitations=await prisma.workspaceInvitation.findMany({where:{email:user.email.toLowerCase(),acceptedAt:null,expiresAt:{gt:new Date()}},select:{id:true,email:true,role:true,expiresAt:true,workspace:{select:{id:true,name:true,ownerId:true}}},orderBy:{createdAt:'desc'}});
 return json({invitations});
});
export const acceptWorkspaceInvitation=boundary(async(req,user,{params})=>{
 const {token}=z.object({token:z.string().regex(/^[a-f0-9]{64}$/i)}).parse(await payload(req));
 const tokenHash=createHash('sha256').update(token).digest('hex');
 const workspaceId=await prisma.$transaction(async tx=>{
  const invitation=await tx.workspaceInvitation.findFirst({where:{id:uuid.parse(params.id),email:user.email.toLowerCase()}});
  if(!invitation)throw new WorkspaceAccessError('Invitation not found.',404);
  await tx.$executeRaw`SELECT id FROM workspaces WHERE id = ${invitation.workspaceId} FOR UPDATE`;
  // Reread after the same workspace lock used by invitation creation.
  const current=await tx.workspaceInvitation.findUnique({where:{id:invitation.id}});
  if(!current||current.email!==user.email.toLowerCase())throw new WorkspaceAccessError('Invitation is no longer available.',404);
  if(!current.tokenHash||!/^[a-f0-9]{64}$/i.test(current.tokenHash)||!timingSafeEqual(new Uint8Array(Buffer.from(tokenHash,'hex')),new Uint8Array(Buffer.from(current.tokenHash,'hex'))))throw new WorkspaceAccessError('Invitation token is invalid. Ask the owner for a new invitation.');
  const existing=await tx.workspaceMember.findUnique({where:{workspaceId_userId:{workspaceId:current.workspaceId,userId:user.id}}});
  if(current.acceptedAt){if(existing)return current.workspaceId;throw new WorkspaceAccessError('This invitation was already used. Request a new invitation.',409);}
  if(current.expiresAt<=new Date())throw new WorkspaceAccessError('Invitation expired. Request a new invitation.',410);
  if(!existing){const workspace=await tx.workspace.findUniqueOrThrow({where:{id:current.workspaceId},select:{ownerId:true}});await assertWorkspaceSeatAvailable(tx,workspace.ownerId,current.workspaceId);await tx.workspaceMember.create({data:{workspaceId:current.workspaceId,userId:user.id,role:current.role}});}
  await tx.workspaceInvitation.update({where:{id:current.id},data:{acceptedAt:new Date()}});
  return current.workspaceId;
 });
 return json({workspaceId});
});
