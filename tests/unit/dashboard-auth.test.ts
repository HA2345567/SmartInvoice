import { test, expect } from 'bun:test';
import { NextRequest } from 'next/server';
import { AuthService } from '../../lib/auth';
import { middleware } from '../../middleware';

test('middleware accepts the same session issued by password login', async () => {
  process.env.JWT_SECRET ||= 'dashboard-auth-test-secret';
  const token = AuthService.generateToken('dashboard-test-user');
  const response = await middleware(new NextRequest('http://localhost/dashboard', {
    headers: { cookie: `auth-token=${token}` },
  }));
  expect(response.headers.get('location')).toBeNull();
  expect(response.headers.get('x-middleware-rewrite')).toBeNull();
});

test('login handoff preserves the incoming host and query', async () => {
  const response = await middleware(new NextRequest('http://localhost:3020/dashboard/tasks?status=done', {
    headers: { host: '127.0.0.1:3020' },
  }));
  const destination = new URL(response.headers.get('location')!);
  expect(destination.origin).toBe('http://127.0.0.1:3020');
  expect(destination.searchParams.get('redirect')).toBe('/dashboard/tasks?status=done');
});
