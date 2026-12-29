import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from './prisma';
import { getWorkspaceUser, withWorkspaceAccess } from './workspace-access';

export const contactDetails = z.object({
  contacts: z.array(z.object({ id: z.string().uuid(), name: z.string().trim().min(1).max(200),
    email: z.union([z.string().trim().email().max(320), z.literal('')]), phone: z.string().max(100), role: z.string().max(200) })).max(50),
  primary: z.string().max(100).default('main'),
}).refine(data => data.primary === 'main' || data.contacts.some(contact => contact.id === data.primary), 'Primary contact must exist');
export const projectDetails = z.object({ notes: z.string().max(10000), files: z.array(z.object({ name: z.string().min(1).max(255), size: z.number().int().nonnegative().max(1e12) })).max(100) });

/** Ancillary UI data follows the same parent ownership and version checks as documents. */
export function workspaceDetails(kind: 'client-contacts' | 'project-workspace') {
  const defaults = kind === 'client-contacts' ? { contacts: [], primary: 'main' } : { notes: '', files: [] };
  const schema = kind === 'client-contacts' ? contactDetails : projectDetails;
  async function resolve(request: NextRequest, id: string) {
    const user = await getWorkspaceUser(request);
    if (!user) return null;
    const parent = kind === 'client-contacts'
      ? await prisma.client.findFirst({ where: { userId: user.id, id }, select: { id: true } })
      : await prisma.project.findFirst({ where: { userId: user.id, id }, select: { id: true } });
    return parent ? user : null;
  }
  return {
    GET: withWorkspaceAccess(async (request: NextRequest, { params }: { params: { id: string } }) => {
      const user = await resolve(request, params.id);
      if (!user) return NextResponse.json({ error: 'Record not found' }, { status: 404 });
      const row = await prisma.workspaceRecord.findUnique({ where: { userId_kind_id: { userId: user.id, kind, id: params.id } } });
      return NextResponse.json({ ...(row?.data as object || defaults), _version: row?.version || 0 }, { headers: { 'Cache-Control': 'private, no-store' } });
    }),
    PUT: withWorkspaceAccess(async (request: NextRequest, { params }: { params: { id: string } }) => {
      const user = await resolve(request, params.id);
      if (!user) return NextResponse.json({ error: 'Record not found' }, { status: 404 });
      const body = await request.json().catch(() => null);
      const parsed = schema.safeParse(body);
      if (!parsed.success || !Number.isSafeInteger(body?._version) || body._version < 0) return NextResponse.json({ error: 'Check the details and reload before saving.' }, { status: 400 });
      try {
        if (body._version === 0) {
          const row = await prisma.workspaceRecord.create({ data: { userId: user.id, kind, id: params.id, data: parsed.data } });
          return NextResponse.json({ ...parsed.data, _version: row.version });
        }
        const changed = await prisma.workspaceRecord.updateMany({ where: { userId: user.id, kind, id: params.id, version: body._version }, data: { data: parsed.data, version: { increment: 1 } } });
        if (!changed.count) return NextResponse.json({ error: 'Details changed elsewhere. Close and reopen this editor before saving.' }, { status: 409 });
        return NextResponse.json({ ...parsed.data, _version: body._version + 1 });
      } catch (error) {
        if ((error as { code?: string }).code === 'P2002') return NextResponse.json({ error: 'Details changed elsewhere. Close and reopen this editor before saving.' }, { status: 409 });
        throw error;
      }
    }),
  };
}
