import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { DatabaseService } from '@/lib/database';
import { getAuthUser } from '@/lib/auth-helpers';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

const FeedbackSchema = z.object({
  type: z.enum(['bug', 'feature', 'general', 'praise', 'other']).or(z.string().min(1).max(40)),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().min(1).max(2000),
  email: z.string().email().max(320).optional().or(z.literal('')),
  category: z.string().trim().max(60).optional(),
});

function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const lower = email.toLowerCase();
  const configured = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length === 0) {
    return false;
  }
  return configured.includes(lower);
}

export async function POST(request: NextRequest) {
  try {
    const limit = checkRateLimit(`feedback:submit:${getClientIp(request)}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many feedback submissions. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      );
    }

    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 12 * 1024) {
      return NextResponse.json({ error: 'Feedback submission is too large.' }, { status: 413 });
    }
    const rawBody = await request.text();
    if (new TextEncoder().encode(rawBody).byteLength > 12 * 1024) {
      return NextResponse.json({ error: 'Feedback submission is too large.' }, { status: 413 });
    }
    const body = await Promise.resolve().then(() => JSON.parse(rawBody || '{}')).catch(() => null);
    const parsed = FeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid feedback submission.' }, { status: 400 });
    }

    await DatabaseService.addFeedback({
      ...parsed.data,
      email: parsed.data.email || null,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Feedback submission error:', error);
    return NextResponse.json({ error: 'Failed to submit feedback.' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!isAdminEmail(user.email)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const feedback = await DatabaseService.getAllFeedback();
    return NextResponse.json(feedback);
  } catch (error) {
    console.error('Fetch feedback error:', error);
    return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 });
  }
}
