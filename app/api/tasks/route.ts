import {withWorkspaceAccess} from '@/lib/workspace-access';
import {z} from 'zod';
import {taskSchema} from '@/lib/project-schemas';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';
import { randomUUID } from 'crypto';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function GETHandler(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const tasks = await prisma.task.findMany({
      where: { userId: user.id, ...(projectId ? { projectId } : {}) },
      include: { project: { select: { id: true, name: true, client: { select: { name: true, company: true } } } } },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json(tasks, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid tasks data'},{status:400});
    console.error('Get tasks error:', error);
    return NextResponse.json({ error: 'Failed to fetch tasks' }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = taskSchema.parse(await request.json());
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    if (!title || !data.projectId) return NextResponse.json({ error: 'Task title and project are required' }, { status: 400 });
    const project = await prisma.project.findFirst({ where: { id: data.projectId, userId: user.id }, select: { id: true } });
    if (!project) return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    const now = new Date().toISOString();
    const task = await prisma.task.create({
      data: {
        id: randomUUID(), userId: user.id, projectId: project.id, title,
        description: typeof data.description === 'string' ? data.description.trim() : null,
        status: data.status || 'todo',
        priority: data.priority || 'normal',
        dueDate: data.dueDate || null, createdAt: now, updatedAt: now,
      },
      include: { project: { select: { id: true, name: true } } },
    });
    return NextResponse.json(task, { status: 201 });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid tasks data'},{status:400});
    console.error('Create task error:', error);
    return NextResponse.json({ error: 'Failed to create task' }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
