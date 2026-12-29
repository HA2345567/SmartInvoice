import {it,expect} from 'bun:test';
import {readWorkspaceEntitlement,WORKSPACE_TRIAL_MS} from '../../lib/workspace-entitlement';
it('trial starts at signup and cannot be extended by creating a later preference record',async()=>{
 const now=Date.now();let billing:any=null;
 const db={user:{findUnique:async()=>({createdAt:new Date(now-WORKSPACE_TRIAL_MS-1000).toISOString()})},workspaceRecord:{findUnique:async({where}:any)=>where.userId_kind_id.kind==='billing'?billing:{createdAt:new Date(now)}}};
 expect((await readWorkspaceEntitlement('owner',db,now)).status).toBe('expired');
 billing={data:{provider:'polar',status:'active',planId:'solo',planVerified:true,currentEnd:Math.floor(now/1000)+86400}};
 const paid=await readWorkspaceEntitlement('owner',db,now);expect(paid.status).toBe('paid');expect(paid.seatLimit).toBe(1);
 billing.data.planId='team';expect((await readWorkspaceEntitlement('owner',db,now)).seatLimit).toBe(3);
 billing.data.status='revoked';expect((await readWorkspaceEntitlement('owner',db,now)).entitled).toBe(false);
});
