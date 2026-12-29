import { test, expect } from 'bun:test';
import { NextRequest } from 'next/server';
import { AuthService } from '../../lib/auth';
import { DatabaseService } from '../../lib/database';
import { prisma } from '../../lib/prisma';

process.env.JWT_SECRET ||= 'client-persistence-test-secret';

test('customer routes validate before persistence and scope normalized writes to the workspace', async () => {
  const owner = 'd0000000-0000-4000-8000-000000000001';
  const originals = { user: prisma.user.findUnique, exists: DatabaseService.clientEmailExists,
    create: DatabaseService.createClient, find: DatabaseService.getClientById, update: DatabaseService.updateClient };
  let stored: any;
  let lookup: any;
  let found = true;
  prisma.user.findUnique = (async () => ({ id: owner, name: 'Owner', email: 'owner@example.test' })) as any;
  DatabaseService.clientEmailExists = async (...args) => { lookup = args; return false; };
  DatabaseService.createClient = (async (userId: string, data: Record<string, unknown>) => { stored = { userId, ...data }; return stored; }) as any;
  DatabaseService.getClientById = (async () => found ? { id: 'client', email: 'old@example.test' } : null) as any;
  DatabaseService.updateClient = (async (userId: string, id: string, data: Record<string, unknown>) => { stored = { userId, id, ...data }; return stored; }) as any;
  const request = (method: string, data: unknown) => new NextRequest('http://localhost/api/clients', {
    method, headers: { cookie: 'auth-token=' + AuthService.generateToken(owner), 'content-type': 'application/json' },
    body: JSON.stringify(data),
  });
  try {
    const { POST } = await import('../../app/api/clients/route');
    const { PUT } = await import('../../app/api/clients/[id]/route');
    const context = { params: { id: 'client' } };
    for (const body of [{ name: 1, email: 'a@example.test' }, { name: ' ', email: 'a@example.test' },
      { name: 'Client', email: 'a@example.test', company: 1 }]) {
      expect((await POST(request('POST', body))).status).toBe(400);
      expect((await PUT(request('PUT', body), context)).status).toBe(400);
    }
    expect(stored).toBeUndefined();
    expect((await POST(request('POST', { name: ' Client ', email: ' CLIENT@EXAMPLE.TEST ', userId: 'foreign' }))).status).toBe(200);
    expect(lookup).toEqual([owner, 'client@example.test']);
    expect(stored.userId).toBe(owner);
    expect(stored.name).toBe('Client');
    found = false;
    expect((await PUT(request('PUT', { name: 'Client', email: 'client@example.test' }), context)).status).toBe(404);
  } finally {
    prisma.user.findUnique = originals.user;
    DatabaseService.clientEmailExists = originals.exists;
    DatabaseService.createClient = originals.create;
    DatabaseService.getClientById = originals.find;
    DatabaseService.updateClient = originals.update;
  }
});
