import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { AIAgentService, FollowUpAction } from '@/lib/ai-agent';
import { checkRateLimit } from '@/lib/rate-limit';
import { z } from 'zod';

const ExecuteActionSchema = z.object({
  invoiceId: z.string().min(1),
  invoiceNumber: z.string().optional().default(''),
  clientName: z.string().optional().default(''),
  clientEmail: z.string().optional().default(''),
  amount: z.number().optional().default(0),
  daysOverdue: z.number().optional().default(0),
  suggestedTone: z.enum(['polite', 'firm', 'final']).default('polite'),
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(5000),
});

async function POSTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rl = checkRateLimit(`agent:execute:${user.id}`, 20, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before executing more actions.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const raw = await request.json().catch(() => null);
    const parsed = ExecuteActionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid follow-up action payload', details: parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    const success = await AIAgentService.executeFollowUp(user.id, parsed.data as FollowUpAction);
    return NextResponse.json({ success });
  } catch (error) {
    console.error('AI Agent execute error:', error instanceof Error ? error.message : 'Unknown error');
    return NextResponse.json({
      error: 'Failed to execute follow-up'
    }, { status: 500 });
  }
}

export const POST=withWorkspaceAccess(POSTHandler);
