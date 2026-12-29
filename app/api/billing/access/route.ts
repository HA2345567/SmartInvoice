import {NextRequest,NextResponse} from 'next/server';
import {getWorkspaceUser,workspaceErrorResponse} from '@/lib/workspace-access';
import {readWorkspaceEntitlement} from '@/lib/workspace-entitlement';
import {prisma} from '@/lib/prisma';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){try{const user=await getWorkspaceUser(request);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});return NextResponse.json(await readWorkspaceEntitlement(user.id,prisma),{headers:{'Cache-Control':'private, no-store'}});}catch(error){return workspaceErrorResponse(error);}}
