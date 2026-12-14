import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true, message: 'Logged out' });
  const cookieOpts = {
    path: '/',
    maxAge: 0,
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
  };
  response.cookies.set('auth-token', '', cookieOpts);
  response.cookies.set('token', '', cookieOpts);
  response.cookies.set('active-workspace', '', cookieOpts);
  return response;
}
