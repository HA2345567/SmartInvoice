import crypto from 'crypto';
import { NextRequest } from 'next/server';

export function verifyCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const authHeader = request.headers.get('authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const headerSecret = request.headers.get('x-cron-secret')?.trim() || null;
  const provided = bearer || headerSecret;

  if (!provided) return false;

  const expectedBuf = Buffer.from(secret);
  const providedBuf = Buffer.from(provided);
  if (expectedBuf.length !== providedBuf.length) return false;

  return crypto.timingSafeEqual(new Uint8Array(expectedBuf), new Uint8Array(providedBuf));
}
