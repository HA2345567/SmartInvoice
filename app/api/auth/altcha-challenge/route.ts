import { NextRequest, NextResponse } from 'next/server';
export const dynamic='force-dynamic';
import crypto from 'crypto';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export async function GET(request: NextRequest) {
    try {
        const ip = getClientIp(request);
        const rl = checkRateLimit(`altcha:challenge:${ip}`, 30, 60 * 1000);
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Too many requests' },
                { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
            );
        }

        const secret = process.env.ALTCHA_API_SECRET || (process.env.NODE_ENV !== 'production' ? 'dev-altcha-secret' : '');
        if (!secret) {
            return NextResponse.json({ error: 'ALTCHA is not configured' }, { status: 503 });
        }
        const maxnumber = 50000;
        const salt = crypto.randomBytes(12).toString('hex') + '?expires=' + Math.floor(Date.now() / 1000 + 300);
        const number = crypto.randomInt(0, maxnumber + 1);
        const challenge = crypto.createHash('sha256').update(salt + number).digest('hex');
        const signature = crypto.createHmac('sha256', secret).update(challenge).digest('hex');
        return NextResponse.json({algorithm:'SHA-256',challenge,maxnumber,salt,signature},{headers:{'Cache-Control':'no-store'}});
    } catch (error) {
        console.error('Altcha Challenge Error:', error);
        return NextResponse.json({ error: 'Failed to generate challenge' }, { status: 500 });
    }
}
