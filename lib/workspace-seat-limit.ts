import {readWorkspaceEntitlement} from './workspace-entitlement';
/** Call under the workspace row lock shared by invite and acceptance operations. */
export async function assertWorkspaceSeatAvailable(db:any,ownerId:string,workspaceId:string,pendingEmail?:string){
 if(process.env.BILLING_ENFORCE_SUBSCRIPTIONS!=='true')return;
 const access=await readWorkspaceEntitlement(ownerId,db);
 if(!access.entitled||access.seatLimit<2){const error=new Error('An active Team plan is required to add workspace members.');Object.assign(error,{status:402});throw error;}
 const members=Math.max(1,await db.workspaceMember.count({where:{workspaceId}}));
 const pending=pendingEmail?await db.workspaceInvitation.count({where:{workspaceId,acceptedAt:null,expiresAt:{gt:new Date()},email:{not:pendingEmail}}}):0;
 if(members+pending>=access.seatLimit){const error=new Error('This workspace has reached its three-user limit. Remove a member or pending invitation first.');Object.assign(error,{status:409});throw error;}
}
