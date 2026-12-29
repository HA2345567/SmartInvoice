import { NextRequest, NextResponse } from 'next/server';
import { AuthService, AuthBackendUnavailableError } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { isAltchaEnforced, verifyAltchaPayload } from '@/lib/altcha';
import {z} from 'zod';

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`auth:signup:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many signup attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const parsed=z.object({email:z.string().trim().email().max(320).transform(v=>v.toLowerCase()),password:z.string().min(8).max(72),name:z.string().trim().min(1).max(200),company:z.string().trim().max(200).optional(),altcha:z.string().min(1).max(4000).optional()}).safeParse(body);
    if(!parsed.success)return NextResponse.json({error:'Enter a valid email, name and password (8–72 characters).'},{status:400});
    const { email, password, name, company, altcha } = parsed.data;
    if(altcha){const check=verifyAltchaPayload(altcha);if(!check.ok)return NextResponse.json({error:check.error||'Security verification failed'},{status:400});}
    else if(isAltchaEnforced()){return NextResponse.json({error:'Security verification is required. Please try again.'},{status:400});}

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    const userExists = await AuthService.userExists(email);
    if (userExists) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in instead.', userExists: true },
        { status: 409 }
      );
    }

    const { user, exists } = await AuthService.createUser({
      email,
      password,
      name,
      company,
    });

    if (exists) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please log in instead.', userExists: true },
        { status: 409 }
      );
    }

    const token = AuthService.generateToken(user.id);

    const {aiApiKey,...safeUser}=user;
    const response = NextResponse.json({
      user:{...safeUser,hasAiApiKey:Boolean(aiApiKey)},
      message: 'Account created successfully!'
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
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred. Please try again.' },
      { status: 500 }
    );
  }
}
