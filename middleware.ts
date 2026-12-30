import { NextRequest, NextResponse } from 'next/server';
import {AI_FEATURES_ENABLED,isAiFeaturePath} from './lib/product-availability';

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function verifyJwtEdge(token: string, secret: string): Promise<boolean> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;

    const [headerB64, payloadB64, signatureB64] = parts;
    const header = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(headerB64)));
    if (header.alg !== 'HS256' || header.typ !== 'JWT') return false;
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const data = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
    const signature = base64UrlToUint8Array(signatureB64);
    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      signature as unknown as BufferSource,
      data as unknown as BufferSource
    );
    if (!isValid) return false;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(payloadB64));
    const payload = JSON.parse(payloadJson);

    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp * 1000 <= Date.now() || (typeof payload.nbf === 'number' && payload.nbf * 1000 > Date.now())) {
      return false;
    }

    return Boolean(payload.userId);
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if(!AI_FEATURES_ENABLED&&isAiFeaturePath(pathname))return NextResponse.json({error:'AI features are coming soon.',code:'FEATURE_COMING_SOON'},{status:503,headers:{'Cache-Control':'no-store'}});

  // Allow guest access to invoice creation & PDF download without sign-up
  if (pathname === '/dashboard/create' || pathname.startsWith('/dashboard/create/')) {
    return NextResponse.next();
  }

  const token =
    request.cookies.get('auth-token')?.value ||
    request.cookies.get('token')?.value ||
    request.cookies.get('sb-access-token')?.value;

  const secret = process.env.JWT_SECRET;
  const isAuthenticated = Boolean(token && secret && (await verifyJwtEdge(token, secret)));

  if (!isAuthenticated) {
    const loginUrl = new URL('/auth/login', request.url);
    // Next's development URL normalizes loopback addresses to localhost.
    // Preserve the incoming host so login cookies stay on the requested origin.
    loginUrl.host = request.headers.get('host') || loginUrl.host;
    loginUrl.searchParams.set('redirect', pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*','/api/ai/:path*','/api/agent/:path*','/api/expenses/scan'],
};
