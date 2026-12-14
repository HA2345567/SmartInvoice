import {withWorkspaceAccess} from '@/lib/workspace-access';
import {z} from 'zod';
import {projectSchema} from '@/lib/project-schemas';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function PATCHHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const data = projectSchema.partial().parse(await request.json());
    const current = await prisma.project.findFirst({ where: { id: params.id, userId: user.id }, select: { id: true } });
    if (!current) return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    if (data.clientId) {
      const client = await prisma.client.findFirst({ where: { id: data.clientId, userId: user.id }, select: { id: true } });
      if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }
    const project = await prisma.project.update({
      where: { id: params.id },
      data: {
        ...(typeof data.name === 'string' ? { name: data.name.trim() } : {}),
        ...(typeof data.description === 'string' ? { description: data.description.trim() || null } : {}),
        ...(typeof data.status === 'string' && ['active', 'planning', 'completed', 'on_hold'].includes(data.status) ? { status: data.status } : {}),
        ...(data.clientId !== undefined ? { clientId: data.clientId || null } : {}),
        ...(data.dueDate !== undefined ? { dueDate: data.dueDate || null } : {}),
        updatedAt: new Date().toISOString(),
      },
      include: { client: { select: { id: true, name: true, company: true } }, _count: { select: { tasks: true } }, tasks: { select: { status: true } } },
    });
    return NextResponse.json(project);
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid projects data'},{status:400});
    console.error('Update project error:', error);
    return NextResponse.json({ error: 'Failed to update project' }, { status: 500 });
  }
}

async function DELETEHandler(request: NextRequest, { params }: { params: { id: string } }) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    const result = await prisma.project.deleteMany({ where: { id: params.id, userId: user.id } });
    if (!result.count) return NextResponse.json({ error: 'Project not found' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid projects data'},{status:400});
    console.error('Delete project error:', error);
    return NextResponse.json({ error: 'Failed to delete project' }, { status: 500 });
  }
}

export const PATCH=withWorkspaceAccess(PATCHHandler);
export const DELETE=withWorkspaceAccess(DELETEHandler);
