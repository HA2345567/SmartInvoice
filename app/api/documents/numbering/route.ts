import {NextRequest,NextResponse} from 'next/server';
import {withWorkspaceAccess,getWorkspaceUser} from '@/lib/workspace-access';
import {prisma} from '@/lib/prisma';
import {documentNumberOverview} from '@/lib/document-numbering';
export const dynamic='force-dynamic';
export const GET=withWorkspaceAccess(async(request:NextRequest)=>{
 const user=await getWorkspaceUser(request);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 return NextResponse.json(await documentNumberOverview(prisma,user.id),{headers:{'Cache-Control':'private, no-store'}});
});
