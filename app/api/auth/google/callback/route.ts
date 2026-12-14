import { NextRequest, NextResponse } from 'next/server';
import { AuthService } from '@/lib/auth';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin ||
    'http://localhost:3000';

  if (error) {
    return NextResponse.redirect(
      new URL(`/auth/login?error=${encodeURIComponent(error)}`, origin)
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      new URL('/auth/login?error=missing_code_or_state', origin)
    );
  }

  // Validate state
  const savedState = request.cookies.get('oauth_state')?.value;
  if (!savedState || savedState !== state) {
    // Never log OAuth state: it is a short-lived bearer value and can contain
    // the caller's post-login path.
    console.warn('OAuth state validation failed');
    return NextResponse.redirect(
      new URL('/auth/login?error=invalid_state', origin)
    );
  }

  const codeVerifier = request.cookies.get('oauth_pkce_verifier')?.value;
  if (!codeVerifier || !/^[A-Za-z0-9._~-]{43,128}$/.test(codeVerifier)) {
    const response = NextResponse.redirect(
      new URL('/auth/login?error=invalid_oauth_session', origin)
    );
    response.cookies.delete('oauth_state');
    response.cookies.delete('oauth_pkce_verifier');
    return response;
  }

  // Extract and validate redirect target from state (relative paths only)
  let redirectTarget = '/dashboard';
  const stateParts = state.split(':');
  if (stateParts.length > 1 && stateParts[1]) {
    try {
      const candidate = decodeURIComponent(stateParts[1]);
      if (candidate.startsWith('/') && !candidate.startsWith('//') && !candidate.startsWith('/\\')) {
        redirectTarget = candidate;
      }
    } catch {
      redirectTarget = '/dashboard';
    }
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const callbackUrl = `${origin}/api/auth/google/callback`;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL('/auth/login?error=google_not_configured', origin)
    );
  }

  try {
    const tokenParams: Record<string, string> = {
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: callbackUrl,
      grant_type: 'authorization_code',
    };
    if (codeVerifier) {
      tokenParams.code_verifier = codeVerifier;
    }

    // 1. Exchange code for access token & ID token
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(tokenParams),
      signal: AbortSignal.timeout(10_000),
    });

    if (!tokenRes.ok) {
      console.error('Google token exchange failed', { status: tokenRes.status });
      return NextResponse.redirect(
        new URL('/auth/login?error=token_exchange_failed', origin)
      );
    }

    const tokenData = await tokenRes.json();
    const accessToken = tokenData.access_token;

    // 2. Fetch user profile from Google
    const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      signal: AbortSignal.timeout(10_000),
    });

    if (!userRes.ok) {
      console.error('Failed to fetch Google userinfo');
      return NextResponse.redirect(
        new URL('/auth/login?error=userinfo_failed', origin)
      );
    }

    const googleProfile = await userRes.json();

    if (!googleProfile.email || googleProfile.email_verified !== true) {
      return NextResponse.redirect(
        new URL('/auth/login?error=email_not_verified', origin)
      );
    }

    // 3. Upsert user in Neon DB via Prisma
    const user = await AuthService.upsertGoogleUser({
      email: googleProfile.email,
      name: googleProfile.name || googleProfile.given_name || 'Google User',
      avatar: googleProfile.picture || undefined,
    });

    // 4. Generate SmartInvoice JWT token
    const token = AuthService.generateToken(user.id);

    // 5. Redirect to intermediate callback page to synchronize client state (no token in URL)
    const callbackRedirect = new URL('/auth/callback', origin);
    callbackRedirect.searchParams.set('redirect', redirectTarget);

    const response = NextResponse.redirect(callbackRedirect);

    // Set httpOnly auth-token cookie (1 week)
    response.cookies.set('active-workspace','',{httpOnly:true,sameSite:'lax',path:'/',secure:process.env.NODE_ENV==='production',maxAge:0});
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      path: '/',
      maxAge: 604800,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    });

    // Clear OAuth cookies
    response.cookies.delete('oauth_state');
    response.cookies.delete('oauth_pkce_verifier');

    return response;
  } catch (err) {
    // Fetch errors can include request details. Keep credentials and OAuth
    // codes out of logs while preserving a small diagnostic signal.
    console.error('Google OAuth callback failed', {
      name: err instanceof Error ? err.name : 'UnknownError',
    });
    return NextResponse.redirect(
      new URL('/auth/login?error=unexpected_oauth_error', origin)
    );
  }
}
