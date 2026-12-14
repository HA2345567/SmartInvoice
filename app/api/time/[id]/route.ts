import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function PATCHHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const entry = await prisma.timeEntry.findFirst({ where: { id: params.id, userId: user.id } });
    if (!entry) return NextResponse.json({ error: 'Timer not found' }, { status: 404 });
    if(user.workspaceRole!=='owner'&&(entry.trackedBy||entry.userId)!==user.actorId)return NextResponse.json({error:'You can only stop your own timer.'},{status:403});
    const stoppedAt = new Date().toISOString();
    const durationSeconds = Math.max(0, Math.floor((Date.parse(stoppedAt) - Date.parse(entry.startedAt)) / 1000));
    await prisma.timeEntry.updateMany({where:{id:entry.id,userId:user.id,stoppedAt:null},data:{stoppedAt,durationSeconds}});
    const stopped = await prisma.timeEntry.findFirst({
      where: { id: entry.id, userId:user.id },
      include: { project: { select: { id: true, name: true } }, task: { select: { id: true, title: true } } },
    });
    return NextResponse.json(stopped);
  } catch (error) {
    console.error('Stop timer error:', error);
    return NextResponse.json({ error: 'Failed to stop timer' }, { status: 500 });
  }
}

export const PATCH=withWorkspaceAccess(PATCHHandler);

async function DELETEHandler(request:NextRequest,{params}:{params:{id:string}}){
 const user=await getAuthUser(request);if(!user)return NextResponse.json({error:'Unauthorized'},{status:401});
 return prisma.$transaction(async tx=>{
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`time-billing:${user.id}`}))`;
  const entry=await tx.timeEntry.findFirst({where:{id:params.id,userId:user.id}});
  if(!entry)return NextResponse.json({error:'Timer not found'},{status:404});
  if(user.workspaceRole!=='owner'&&(entry.trackedBy||entry.userId)!==user.actorId)return NextResponse.json({error:'You can only delete your own time entries.'},{status:403});
  if(entry.invoiced)return NextResponse.json({error:'Invoiced time cannot be deleted.'},{status:409});
  const result=await tx.timeEntry.deleteMany({where:{id:entry.id,userId:user.id,invoiced:false}});
  return result.count?new NextResponse(null,{status:204}):NextResponse.json({error:'Time entry changed. Reload before deleting.'},{status:409});
 });
}
export const DELETE=withWorkspaceAccess(DELETEHandler);
