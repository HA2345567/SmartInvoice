import { expect, it } from 'bun:test';
import { checkRateLimit } from '../../lib/rate-limit';

it('allows a configured number of requests and returns a retry interval after the limit', () => {
  const key = `unit-rate-limit:${crypto.randomUUID()}`;
  expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
  expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
  const blocked = checkRateLimit(key, 2, 60_000);
  expect(blocked.allowed).toBe(false);
  expect(blocked.remaining).toBe(0);
  expect(blocked.retryAfterSec).toBeGreaterThan(0);
});
