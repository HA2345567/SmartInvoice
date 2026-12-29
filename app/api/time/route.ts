import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';
import {z} from 'zod';
import {startTimerSchema} from '@/lib/time-entry-validation';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function GETHandler(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const entries = await prisma.timeEntry.findMany({
      where: { userId: user.id }, include: { project: { select: { id: true, name: true } }, task: { select: { id: true, title: true } } },
      orderBy: { startedAt: 'desc' }, ...(request.nextUrl.searchParams.get('export')==='1'?{}:{take:100}),
    });
    const now = Date.now();
    return NextResponse.json(entries.map((entry) => ({ ...entry, durationSeconds: entry.stoppedAt ? entry.durationSeconds : Math.max(0, Math.floor((now - new Date(entry.startedAt).getTime()) / 1000)) })));
  } catch (error) {
    console.error('Get time entries error:', error);
    return NextResponse.json({ error: 'Failed to fetch time entries' }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = startTimerSchema.parse(await request.json());
    const active = await prisma.timeEntry.findFirst({ where: { userId: user.id, stoppedAt: null, OR:[{trackedBy:user.actorId},...(user.actorId===user.id?[{trackedBy:null}]:[])] }, select: { id: true } });
    if (active) return NextResponse.json({ error: 'Stop your running timer before starting another.' }, { status: 409 });
    const project = await prisma.project.findFirst({ where: { id: data.projectId, userId: user.id }, select: { id: true } });
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    if (data.taskId) {
      const task = await prisma.task.findFirst({ where: { id: data.taskId, projectId: project.id, userId: user.id }, select: { id: true } });
      if (!task) return NextResponse.json({ error: 'Task not found in this project' }, { status: 404 });
    }
    const now = new Date().toISOString();
    const entry = await prisma.timeEntry.create({
      data: { id: randomUUID(), userId: user.id, trackedBy:user.actorId, projectId: project.id, taskId: data.taskId || null, description: typeof data.description === 'string' ? data.description.trim() : null, startedAt: now, hourlyRate: Number.isFinite(Number(data.hourlyRate)) ? Number(data.hourlyRate) : 0, createdAt: now },
      include: { project: { select: { id: true, name: true } }, task: { select: { id: true, title: true } } },
    });
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    if ((error as any)?.code === 'P2002') return NextResponse.json({error:'Stop your running timer before starting another.'},{status:409});
    if (error instanceof SyntaxError || error instanceof z.ZodError) return NextResponse.json({error:'Invalid timer details'},{status:400});
    console.error('Start timer error:', error);
    return NextResponse.json({ error: 'Failed to start timer' }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
