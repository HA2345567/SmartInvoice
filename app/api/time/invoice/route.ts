import {withWorkspaceAccess} from '@/lib/workspace-access';
import {NextRequest,NextResponse} from 'next/server';
import {z} from 'zod';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import {prisma} from '@/lib/prisma';
import {invoiceTrackedTime,timeBillingSchema} from '@/lib/time-billing';
export const dynamic='force-dynamic';
async function POSTHandler(req:NextRequest){
 const user=await getAuthUser(req);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 try{return NextResponse.json({success:true,invoice:await invoiceTrackedTime(prisma,user.id,timeBillingSchema.parse(await req.json()))});}
 catch(e){const message=e instanceof Error?e.message:'';if(e instanceof z.ZodError||e instanceof SyntaxError)return NextResponse.json({error:'Invalid billing request'},{status:400});if(message==='CLIENT_REQUIRED')return NextResponse.json({error:'Attach a customer to this project before invoicing time.'},{status:400});if(['ENTRIES_UNAVAILABLE','IDEMPOTENCY_CONFLICT'].includes(message))return NextResponse.json({error:'Entries are running, already invoiced, or changed. Reload before billing.'},{status:409});console.error('Time billing failed');return NextResponse.json({error:'Unable to invoice time'},{status:500});}
}

export const POST=withWorkspaceAccess(POSTHandler);
