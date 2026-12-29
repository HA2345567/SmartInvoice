import { test, expect } from 'bun:test';
import { contactDetails, projectDetails, workspaceDetails } from '../../lib/workspace-details';
import { NextRequest } from 'next/server';
import { AuthService } from '../../lib/auth';
import { prisma } from '../../lib/prisma';

test('contacts require a real primary contact and bounded usable fields', () => {
  const contact = { id: 'd0000000-0000-4000-8000-000000000001', name: ' Billing ', email: 'billing@example.test', phone: '', role: 'Finance' };
  expect(contactDetails.parse({ contacts: [contact], primary: contact.id }).contacts[0].name).toBe('Billing');
  expect(contactDetails.safeParse({ contacts: [contact], primary: 'missing' }).success).toBe(false);
  expect(contactDetails.safeParse({ contacts: [{ ...contact, email: 'invalid' }] }).success).toBe(false);
  expect(contactDetails.safeParse({ contacts: [{ ...contact, name: ' ' }] }).success).toBe(false);
});

test('project references validate names and sizes and do not accept file contents', () => {
  expect(projectDetails.parse({ notes: 'Project context', files: [{ name: 'brief.pdf', size: 1024, content: 'discarded' }] })).toEqual({ notes: 'Project context', files: [{ name: 'brief.pdf', size: 1024 }] });
  expect(projectDetails.safeParse({ notes: 'x'.repeat(10001), files: [] }).success).toBe(false);
  expect(projectDetails.safeParse({ notes: '', files: [{ name: 'file', size: -1 }] }).success).toBe(false);
});

test('detail APIs enforce parent ownership and reject stale edits', async () => {
  process.env.JWT_SECRET ||= 'workspace-details-test-secret';
  const owner = 'd0000000-0000-4000-8000-000000000002';
  const originals = { user: prisma.user.findUnique, parent: prisma.project.findFirst,
    read: prisma.workspaceRecord.findUnique, create: prisma.workspaceRecord.create, update: prisma.workspaceRecord.updateMany };
  let parentExists = true, row: any = null, writes = 0;
  prisma.user.findUnique = (async () => ({ id: owner, name: 'Owner', email: 'owner@example.test' })) as any;
  prisma.project.findFirst = (async (args: any) => { expect(args.where.userId).toBe(owner); return parentExists ? { id: 'project' } : null; }) as any;
  prisma.workspaceRecord.findUnique = (async () => row) as any;
  prisma.workspaceRecord.create = (async ({ data }: any) => { writes++; expect(data.userId).toBe(owner); row = { ...data, version: 1 }; return row; }) as any;
  prisma.workspaceRecord.updateMany = (async ({ where, data }: any) => { if (where.version !== row.version) return { count: 0 }; writes++; row = { ...row, data: data.data, version: row.version + 1 }; return { count: 1 }; }) as any;
  const api = workspaceDetails('project-workspace'), context = { params: { id: 'project' } };
  const request = (method = 'GET', body?: unknown, authenticated = true) => new NextRequest('http://localhost/api/projects/project/workspace', {
    method, headers: { ...(authenticated ? { cookie: 'auth-token=' + AuthService.generateToken(owner) } : {}), 'content-type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  try {
    expect((await api.GET(request('GET', undefined, false), context)).status).toBe(401);
    parentExists = false;
    expect((await api.PUT(request('PUT', { notes: 'foreign', files: [], _version: 0 }), context)).status).toBe(404);
    expect(writes).toBe(0); parentExists = true;
    expect(await (await api.GET(request(), context)).json()).toEqual({ notes: '', files: [], _version: 0 });
    expect((await api.PUT(request('PUT', { notes: 'saved', files: [], _version: 0 }), context)).status).toBe(200);
    expect((await api.PUT(request('PUT', { notes: 'updated', files: [], _version: 1 }), context)).status).toBe(200);
    expect((await api.PUT(request('PUT', { notes: 'stale', files: [], _version: 1 }), context)).status).toBe(409);
    expect(row.data.notes).toBe('updated'); expect(writes).toBe(2);
  } finally {
    prisma.user.findUnique = originals.user; prisma.project.findFirst = originals.parent;
    prisma.workspaceRecord.findUnique = originals.read; prisma.workspaceRecord.create = originals.create; prisma.workspaceRecord.updateMany = originals.update;
  }
});
