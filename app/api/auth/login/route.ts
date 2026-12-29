import { NextRequest, NextResponse } from 'next/server';
import { AuthService, AuthBackendUnavailableError } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isAltchaEnforced, verifyAltchaPayload } from '@/lib/altcha';
import {z} from 'zod';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`auth:login:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed=z.object({email:z.string().trim().email().max(320).transform(v=>v.toLowerCase()),password:z.string().min(1).max(1000),altcha:z.string().min(1).max(4000).optional()}).safeParse(body);
    if(!parsed.success)return NextResponse.json({error:'Invalid email or password'},{status:400});
    const {email,password,altcha}=parsed.data;
    if(altcha){const check=verifyAltchaPayload(altcha);if(!check.ok)return NextResponse.json({error:check.error||'Security verification failed'},{status:400});}
    else if(isAltchaEnforced()){return NextResponse.json({error:'Security verification is required. Please try again.'},{status:400});}

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    const userExists = await AuthService.userExists(email);
    if (!userExists) {
      return NextResponse.json(
        { error: 'No account found with this email address. Please sign up first.', userNotFound: true },
        { status: 404 }
      );
    }

    const user = await AuthService.authenticateUser(email, password);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid password. Please check your password and try again.' },
        { status: 401 }
      );
    }

    const token = AuthService.generateToken(user.id);

    const {aiApiKey,...safeUser}=user;
    const response = NextResponse.json({
      user:{...safeUser,hasAiApiKey:Boolean(aiApiKey)},
      message: 'Login successful!'
    });
    response.cookies.set('active-workspace','',{httpOnly:true,sameSite:'lax',path:'/',secure:process.env.NODE_ENV==='production',maxAge:0});
    response.cookies.set('auth-token', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    if (error instanceof AuthBackendUnavailableError) {
      return NextResponse.json({error: error.message}, {status: 503, headers: {'Retry-After': '5'}});
    }
    if(error instanceof SyntaxError)return NextResponse.json({error:'Invalid JSON'},{status:400});
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
