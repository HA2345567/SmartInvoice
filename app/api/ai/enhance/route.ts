import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { DatabaseService } from '@/lib/database';
import { enhanceText, resolveUserAIConfig, sanitizeAIError } from '@/lib/gemini';
import { checkRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    try {
        const user = await getAuthUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rl = checkRateLimit(`ai:enhance:${user.id}`, 30, 60 * 1000);
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Rate limit exceeded. Please wait before trying again.' },
                { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
            );
        }

        const body = await request.json().catch(() => ({}));
        const { text, mode, field, provider, apiKey, model, baseUrl } = body || {};

        // Prevent SSRF key exfiltration: custom baseUrl override requires an explicit apiKey in the same request
        if (baseUrl && !apiKey) {
            return NextResponse.json({
                error: 'Providing a custom baseUrl override requires supplying apiKey in the same request.'
            }, { status: 400 });
        }

        const { prisma } = await import('@/lib/prisma');
        const dbProfile = user.actorId
            ? await prisma.user.findUnique({
                where: { id: user.actorId },
                select: { company: true, currency: true, aiProvider: true, aiApiKey: true, aiModel: true, aiBaseUrl: true },
            })
            : null;

        let aiConfig;
        try {
            aiConfig = resolveUserAIConfig(user, dbProfile, { provider, apiKey, model, baseUrl });
        } catch (cfgErr: any) {
            return NextResponse.json({ error: cfgErr?.message || 'Invalid AI configuration' }, { status: 400 });
        }

        if (!aiConfig.apiKey) {
            return NextResponse.json({
                error: 'AI API Key is required. Please configure your API key in Settings > AI (BYOK).'
            }, { status: 400 });
        }

        const textToEnhance = text || 'Thank you for your business!';
        const modeToUse = mode || 'formal';

        const enhancedText = await enhanceText(
            aiConfig,
            textToEnhance,
            modeToUse,
            {
                companyName: dbProfile?.company || user.company || user.name || 'SmartInvoice Account',
                currency: dbProfile?.currency || 'USD',
            },
            field
        );

        return NextResponse.json({ enhancedText });

    } catch (error: any) {
        const safeMsg = sanitizeAIError(error);
        console.error('Enhance text error:', safeMsg);
        return NextResponse.json({
            error: 'AI Connection Failed',
            details: safeMsg
        }, { status: 500 });
    }
}

export const POST=withWorkspaceAccess(POSTHandler);
