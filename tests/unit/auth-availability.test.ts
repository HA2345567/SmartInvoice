import {it, expect} from 'bun:test';
import {NextRequest} from 'next/server';
import {AuthService, AuthBackendUnavailableError} from '../../lib/auth';
import {prisma} from '../../lib/prisma';
import {POST as login} from '../../app/api/auth/login/route';
import {POST as signup} from '../../app/api/auth/signup/route';

it('reports account storage outages as retryable for login and signup', async () => {
  const original = prisma.user.findUnique;
  (prisma.user as any).findUnique = async () => {throw {code: 'P2024'};};
  try {
    await expect(AuthService.userExists('outage@example.invalid')).rejects.toBeInstanceOf(AuthBackendUnavailableError);
    await expect(AuthService.authenticateUser('outage@example.invalid', 'password')).rejects.toBeInstanceOf(AuthBackendUnavailableError);
    for (const [path, handler] of [['login', login], ['signup', signup]] as const) {
      const response = await handler(new NextRequest('http://localhost/api/auth/' + path, {
        method: 'POST',
        headers: {'content-type': 'application/json', 'x-forwarded-for': '192.0.2.147'},
        body: JSON.stringify({email: 'outage@example.invalid', password: 'ValidPassword123!', name: 'Outage check'}),
      }));
      expect(response.status).toBe(503);
      expect(response.headers.get('Retry-After')).toBe('5');
      expect(response.cookies.get('auth-token')).toBeUndefined();
    }
  } finally {
    prisma.user.findUnique = original;
  }
});
