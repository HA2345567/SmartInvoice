import {withWorkspaceAccess} from '@/lib/workspace-access';
import {z} from 'zod';
import {projectSchema} from '@/lib/project-schemas';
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
    const projects = await prisma.project.findMany({
      where: { userId: user.id },
      include: {
        client: { select: { id: true, name: true, company: true } },
        _count: { select: { tasks: true } },
        tasks: { select: { status: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return NextResponse.json(projects, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid projects data'},{status:400});
    console.error('Get projects error:', error);
    return NextResponse.json({ error: 'Failed to fetch projects' }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const data = projectSchema.parse(await request.json());
    const name = typeof data.name === 'string' ? data.name.trim() : '';
    if (!name) return NextResponse.json({ error: 'Project name is required' }, { status: 400 });

    if (data.clientId) {
      const client = await prisma.client.findFirst({ where: { id: data.clientId, userId: user.id }, select: { id: true } });
      if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const project = await prisma.project.create({
      data: {
        id: randomUUID(),
        userId: user.id,
        clientId: data.clientId || null,
        name,
        description: typeof data.description === 'string' ? data.description.trim() : null,
        status: data.status || 'active',
        budget: Number.isFinite(Number(data.budget)) ? Number(data.budget) : 0,
        currency: typeof data.currency === 'string' ? data.currency : 'USD',
        startDate: data.startDate || null,
        dueDate: data.dueDate || null,
        createdAt: now,
        updatedAt: now,
      },
      include: { client: { select: { id: true, name: true, company: true } }, _count: { select: { tasks: true } }, tasks: { select: { status: true } } },
    });
    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError)return NextResponse.json({error:'Invalid projects data'},{status:400});
    console.error('Create project error:', error);
    return NextResponse.json({ error: 'Failed to create project' }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
