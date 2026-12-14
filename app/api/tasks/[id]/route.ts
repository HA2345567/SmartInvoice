import {withWorkspaceAccess} from '@/lib/workspace-access';
import {z} from 'zod';
import {taskSchema} from '@/lib/project-schemas';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function PATCHHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = taskSchema.partial().parse(await request.json());
    const current = await prisma.task.findFirst({ where: { id: params.id, userId: user.id }, select: { id: true } });
    if (!current) return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    const task = await prisma.task.update({
      where: { id: params.id },
      data: {
        ...(typeof data.title === 'string' ? { title: data.title.trim() } : {}),
        ...(typeof data.description === 'string' ? { description: data.description.trim() || null } : {}),
        ...(typeof data.status === 'string' && ['todo', 'in_progress', 'done'].includes(data.status) ? { status: data.status } : {}),
        ...(typeof data.priority === 'string' && ['low', 'normal', 'high'].includes(data.priority) ? { priority: data.priority } : {}),
        ...(data.dueDate !== undefined ? { dueDate: data.dueDate || null } : {}),
        updatedAt: new Date().toISOString(),
      },
      include: { project: { select: { id: true, name: true } } },
    });
    return NextResponse.json(task);
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid tasks data'},{status:400});
    console.error('Update task error:', error);
    return NextResponse.json({ error: 'Failed to update task' }, { status: 500 });
  }
}

async function DELETEHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const result = await prisma.task.deleteMany({ where: { id: params.id, userId: user.id } });
    if (!result.count) return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid tasks data'},{status:400});
    console.error('Delete task error:', error);
    return NextResponse.json({ error: 'Failed to delete task' }, { status: 500 });
  }
}

export const PATCH=withWorkspaceAccess(PATCHHandler);
export const DELETE=withWorkspaceAccess(DELETEHandler);
