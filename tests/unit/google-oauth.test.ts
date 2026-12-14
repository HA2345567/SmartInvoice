import { expect, it } from 'bun:test';
import { NextRequest } from 'next/server';
import { GET } from '../../app/api/auth/google/callback/route';

it('rejects Google OAuth callbacks without the PKCE verifier and clears the session cookies', async () => {
  const state = 'a'.repeat(32) + ':%2Fdashboard';
  const request = new NextRequest('http://localhost:3000/api/auth/google/callback?code=one-time&state=' + encodeURIComponent(state), {
    headers: { cookie: `oauth_state=${encodeURIComponent(state)}` },
  });

  const response = await GET(request);
  expect(response.status).toBe(307);
  expect(response.headers.get('location')).toContain('error=invalid_oauth_session');
  expect(response.headers.get('set-cookie')).toContain('oauth_pkce_verifier=');
});

it('does not include OAuth state values in mismatch logs', async () => {
  const state = 'private-oauth-state:%2Fdashboard';
  const oldWarn = console.warn;
  const logged: unknown[][] = [];
  console.warn = (...args: unknown[]) => logged.push(args);
  try {
    const request = new NextRequest('http://localhost:3000/api/auth/google/callback?code=one-time&state=' + encodeURIComponent(state), {
      headers: { cookie: 'oauth_state=not-the-state' },
    });
    const response = await GET(request);
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toContain('error=invalid_state');
    expect(JSON.stringify(logged)).not.toContain(state);
    expect(JSON.stringify(logged)).not.toContain('not-the-state');
  } finally {
    console.warn = oldWarn;
  }
});
