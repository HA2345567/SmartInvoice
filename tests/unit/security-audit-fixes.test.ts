import { describe, expect, it } from 'bun:test';
import { NextRequest } from 'next/server';
import { AuthService } from '../../lib/auth';
import { prisma } from '../../lib/prisma';

process.env.JWT_SECRET ||= 'test-secret-for-security-audit';

function authedRequest(url: string, options: { method?: string; body?: string; userId?: string } = {}) {
  const token = AuthService.generateToken(options.userId || '00000000-0000-4000-8000-000000000001');
  return new NextRequest(url, {
    method: options.method || 'GET',
    headers: {
      cookie: `auth-token=${token}`,
      'content-type': 'application/json',
    },
    body: options.body,
  });
}

describe('Security & reliability audit regressions', () => {
  it('GET /api/feedback fails closed when ADMIN_EMAILS is unset (no domain bypass)', async () => {
    const prevAdmins = process.env.ADMIN_EMAILS;
    const origFindUnique = prisma.user.findUnique;
    delete process.env.ADMIN_EMAILS;
    prisma.user.findUnique = (async () => ({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'attacker@smartinvoice.com',
      name: 'Attacker',
    })) as any;

    try {
      const { GET } = await import('../../app/api/feedback/route');
      const res = await GET(authedRequest('http://localhost/api/feedback'));
      expect(res.status).toBe(403);
    } finally {
      prisma.user.findUnique = origFindUnique;
      if (prevAdmins !== undefined) process.env.ADMIN_EMAILS = prevAdmins;
    }
  });

  it('GET /api/expenses returns 500 on DB outage instead of 200 empty array', async () => {
    const origUserFind = prisma.user.findUnique;
    const origExpFind = prisma.expense.findMany;
    prisma.user.findUnique = (async () => ({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'user@example.com',
      name: 'User',
    })) as any;
    prisma.expense.findMany = (async () => {
      throw new Error('DB connection lost');
    }) as any;

    try {
      const { GET } = await import('../../app/api/expenses/route');
      const res = await GET(authedRequest('http://localhost/api/expenses'));
      expect(res.status).toBe(500);
    } finally {
      prisma.user.findUnique = origUserFind;
      prisma.expense.findMany = origExpFind;
    }
  });

  it('POST /api/expenses rejects invalid JSON, non-finite amounts, and javascript: receiptUrl with 400', async () => {
    const origUserFind = prisma.user.findUnique;
    prisma.user.findUnique = (async () => ({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'user@example.com',
      name: 'User',
    })) as any;

    try {
      const { POST } = await import('../../app/api/expenses/route');

      const badJson = await POST(authedRequest('http://localhost/api/expenses', { method: 'POST', body: '{bad' }));
      expect(badJson.status).toBe(400);

      const infAmount = await POST(
        authedRequest('http://localhost/api/expenses', {
          method: 'POST',
          body: JSON.stringify({ description: 'Hosting', amount: 'Infinity' }),
        })
      );
      expect(infAmount.status).toBe(400);

      const xssReceipt = await POST(
        authedRequest('http://localhost/api/expenses', {
          method: 'POST',
          body: JSON.stringify({ description: 'Hosting', amount: 10, receiptUrl: 'javascript:alert(1)' }),
        })
      );
      expect(xssReceipt.status).toBe(400);
    } finally {
      prisma.user.findUnique = origUserFind;
    }
  });

  it('PUT /api/user/settings rejects NaN/out-of-range rates and javascript: avatar with 400', async () => {
    const origUserFind = prisma.user.findUnique;
    prisma.user.findUnique = (async () => ({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'user@example.com',
      name: 'User',
    })) as any;

    try {
      const { PUT } = await import('../../app/api/user/settings/route');

      const badJson = await PUT(authedRequest('http://localhost/api/user/settings', { method: 'PUT', body: '{bad' }));
      expect(badJson.status).toBe(400);

      const badRate = await PUT(
        authedRequest('http://localhost/api/user/settings', {
          method: 'PUT',
          body: JSON.stringify({ defaultGstRate: 500 }),
        })
      );
      expect(badRate.status).toBe(400);

      const badAvatar = await PUT(
        authedRequest('http://localhost/api/user/settings', {
          method: 'PUT',
          body: JSON.stringify({ avatar: 'javascript:alert(1)' }),
        })
      );
      expect(badAvatar.status).toBe(400);
    } finally {
      prisma.user.findUnique = origUserFind;
    }
  });

  it('POST /api/expenses/scan rejects spoofed MIME types whose magic bytes do not match', async () => {
    const origUserFind = prisma.user.findUnique;
    prisma.user.findUnique = (async () => ({
      id: '00000000-0000-4000-8000-000000000001',
      email: 'user@example.com',
      name: 'User',
    })) as any;

    try {
      const { POST } = await import('../../app/api/expenses/scan/route');
      const token = AuthService.generateToken('00000000-0000-4000-8000-000000000001');
      const form = new FormData();
      form.append('file', new File(['<script>alert(1)</script>'], 'fake.png', { type: 'image/png' }));
      const req = new NextRequest('http://localhost/api/expenses/scan', {
        method: 'POST',
        headers: { cookie: `auth-token=${token}` },
        body: form,
      });
      const res = await POST(req);
      expect(res.status).toBe(400);
    } finally {
      prisma.user.findUnique = origUserFind;
    }
  });

  it('POST /api/ai/enhance isolates BYOK AI credentials to caller actorId in shared workspaces', async () => {
    const ownerId = '00000000-0000-4000-8000-000000000010';
    const editorId = '00000000-0000-4000-8000-000000000020';
    const workspaceId = '00000000-0000-4000-8000-000000000030';
    const origUserFind = prisma.user.findUnique;
    const origWsFind = prisma.workspace.findUnique;
    const prevGemini = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    prisma.user.findUnique = (async ({ where }: any) => {
      if (where?.id === editorId) {
        return { id: editorId, email: 'editor@example.com', name: 'Editor', aiApiKey: '' };
      }
      if (where?.id === ownerId) {
        return { id: ownerId, email: 'owner@example.com', name: 'Owner', aiApiKey: 'owner-secret-key' };
      }
      return null;
    }) as any;
    prisma.workspace.findUnique = (async () => ({
      id: workspaceId,
      ownerId,
      members: [{ role: 'editor' }],
    })) as any;

    try {
      const { POST } = await import('../../app/api/ai/enhance/route');
      const token = AuthService.generateToken(editorId);
      const req = new NextRequest('http://localhost/api/ai/enhance', {
        method: 'POST',
        headers: {
          cookie: `auth-token=${token}; active-workspace=${workspaceId}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({ text: 'Hello', mode: 'formal' }),
      });
      const res = await POST(req);
      // Editor has no personal BYOK key, so it must NOT fall back to owner's aiApiKey
      expect(res.status).toBe(400);
    } finally {
      prisma.user.findUnique = origUserFind;
      prisma.workspace.findUnique = origWsFind;
      if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    }
  });

  it('middleware allows guest invoice creation and redirects protected routes to login with the destination', async () => {
    const { middleware } = await import('../../middleware');

    const createRes = await middleware(new NextRequest('http://localhost/dashboard/create'));
    expect(createRes.headers.get('location')).toBeNull();
    expect(createRes.headers.get('x-middleware-rewrite')).toBeNull();

    for (const path of ['/dashboard', '/dashboard/invoices?status=overdue', '/dashboard/projects', '/dashboard/settings/team']) {
      const response = await middleware(new NextRequest('http://localhost' + path));
      const target = new URL(response.headers.get('location')!);
      expect(target.pathname).toBe('/auth/login');
      expect(target.searchParams.get('redirect')).toBe(path);
      expect(response.headers.get('x-middleware-rewrite')).toBeNull();
    }
  });
});
