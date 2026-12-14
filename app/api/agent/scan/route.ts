import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { AIAgentService } from '@/lib/ai-agent';
import { checkRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function GETHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rl = checkRateLimit(`agent:scan:${user.id}`, 20, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before scanning again.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const actions = await AIAgentService.scanForFollowUps(user.id);
    return NextResponse.json(actions, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      },
    });
  } catch (error) {
    console.error('AI Agent scan error:', error);
    return NextResponse.json({
      error: 'Failed to scan follow-ups'
    }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
