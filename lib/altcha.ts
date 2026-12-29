import { createHash, createHmac, timingSafeEqual } from 'crypto';

export function getAltchaSecret(): string {
  return process.env.ALTCHA_API_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-altcha-secret' : '');
}

export function isAltchaEnforced(): boolean {
  if (process.env.ALTCHA_ENFORCE === 'true') return true;
  if (process.env.ALTCHA_ENFORCE === 'false') return false;
  return process.env.NODE_ENV === 'production' && Boolean(process.env.ALTCHA_API_SECRET);
}

export function verifyAltchaPayload(encodedPayload: string): { ok: boolean; error?: string } {
  const secret = getAltchaSecret();
  if (!secret) {
    return { ok: false, error: 'ALTCHA is not configured' };
  }

  let parsed: unknown;
  try {
    const json = Buffer.from(encodedPayload, 'base64').toString('utf8');
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: 'Invalid verification payload' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Invalid verification payload' };
  }

  const { algorithm, challenge, number, salt, signature } = parsed as Record<string, unknown>;
  if (
    algorithm !== 'SHA-256' ||
    typeof challenge !== 'string' ||
    typeof salt !== 'string' ||
    typeof signature !== 'string' ||
    typeof number !== 'number' ||
    !Number.isInteger(number) ||
    number < 0
  ) {
    return { ok: false, error: 'Malformed verification payload' };
  }

  const expiresMatch = salt.match(/\?expires=(\d+)$/);
  if (!expiresMatch) {
    return { ok: false, error: 'Verification challenge expired' };
  }
  const expiresAt = Number(expiresMatch[1]);
  if (!Number.isFinite(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
    return { ok: false, error: 'Verification challenge expired' };
  }

  const expectedSig = createHmac('sha256', secret).update(challenge).digest('hex');
  if (!/^[a-f0-9]{64}$/i.test(signature) || !/^[a-f0-9]{64}$/i.test(expectedSig)) {
    return { ok: false, error: 'Invalid verification signature' };
  }
  const sigBuf = new Uint8Array(Buffer.from(signature, 'hex'));
  const expBuf = new Uint8Array(Buffer.from(expectedSig, 'hex'));
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: 'Invalid verification signature' };
  }

  const computedChallenge = createHash('sha256').update(salt + String(number)).digest('hex');
  if (computedChallenge !== challenge) {
    return { ok: false, error: 'Verification challenge failed' };
  }

  return { ok: true };
}
