export interface AltchaChallenge {
  algorithm: string;
  challenge: string;
  maxnumber: number;
  salt: string;
  signature: string;
}

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function solveAltchaChallenge(): Promise<string | undefined> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return undefined;
  }

  const res = await fetch('/api/auth/altcha-challenge', { cache: 'no-store' });
  if (!res.ok) {
    return undefined;
  }

  const data = (await res.json()) as AltchaChallenge;
  if (data.algorithm !== 'SHA-256' || !data.challenge || !data.salt || typeof data.maxnumber !== 'number') {
    return undefined;
  }

  const encoder = new TextEncoder();
  const target = data.challenge.toLowerCase();

  for (let n = 0; n <= data.maxnumber; n++) {
    const digest = await window.crypto.subtle.digest('SHA-256', encoder.encode(data.salt + String(n)));
    if (toHex(digest) === target) {
      const payload = JSON.stringify({
        algorithm: data.algorithm,
        challenge: data.challenge,
        number: n,
        salt: data.salt,
        signature: data.signature,
      });
      return btoa(payload);
    }
  }

  return undefined;
}
