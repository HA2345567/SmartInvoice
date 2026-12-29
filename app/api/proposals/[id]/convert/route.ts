import {withWorkspaceAccess, getWorkspaceUser} from '@/lib/workspace-access';
import {NextRequest, NextResponse} from 'next/server';
import {ZodError} from 'zod';
import {prisma} from '@/lib/prisma';
import {convertProposal} from '@/lib/proposal-conversion';

async function POSTHandler(request:NextRequest,{params}:{params:{id:string}}) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) return NextResponse.json({error:'Unauthorized'},{status:401});
    const invoice = await convertProposal(prisma,user.id,params.id);
    if (!invoice) return NextResponse.json({error:'Proposal not found'},{status:404});
    return NextResponse.json({success:true,invoice});
  } catch (error) {
    if (error instanceof ZodError || error instanceof SyntaxError || error instanceof RangeError) {
      return NextResponse.json({error:'Proposal items must be corrected before conversion'},{status:400});
    }
    console.error('Convert proposal error:',error);
    return NextResponse.json({error:'Failed to convert proposal to invoice'},{status:500});
  }
}

export const POST = withWorkspaceAccess(POSTHandler);
