import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { DatabaseService } from '@/lib/database';
import { scanReceipt, resolveUserAIConfig, sanitizeAIError } from '@/lib/gemini';
import { checkRateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const MAX_RECEIPT_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
]);

function detectReceiptMime(buf: Buffer): string | null {
    if (buf.length < 4) return null;
    if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return 'application/pdf';
    if (buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 && buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a) return 'image/png';
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
    if (buf.length >= 6 && (buf.subarray(0, 6).toString('ascii') === 'GIF87a' || buf.subarray(0, 6).toString('ascii') === 'GIF89a')) return 'image/gif';
    if (buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
    return null;
}

async function POSTHandler(request: NextRequest) {
    try {
        const user = await getAuthUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rl = checkRateLimit(`ai:scan:${user.id}`, 15, 60 * 1000);
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Rate limit exceeded. Please wait before scanning more receipts.' },
                { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
            );
        }

        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        if (file.size > MAX_RECEIPT_BYTES) {
            return NextResponse.json({ error: 'Receipt file size must be 10MB or less' }, { status: 400 });
        }

        const mimeType = (file.type || '').toLowerCase().trim();
        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
            return NextResponse.json({
                error: `Unsupported file type "${mimeType || 'unknown'}". Upload a JPEG, PNG, WEBP, GIF, or PDF receipt.`
            }, { status: 400 });
        }

        const buffer = await file.arrayBuffer();
        const nodeBuffer = Buffer.from(buffer);
        const detectedMime = detectReceiptMime(nodeBuffer);
        if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
            return NextResponse.json({
                error: 'File contents do not match a valid JPEG, PNG, WEBP, GIF, or PDF receipt.'
            }, { status: 400 });
        }
        const base64 = nodeBuffer.toString('base64');

        const { prisma } = await import('@/lib/prisma');
        const dbProfile = user.actorId
            ? await prisma.user.findUnique({
                where: { id: user.actorId },
                select: { company: true, currency: true, aiProvider: true, aiApiKey: true, aiModel: true, aiBaseUrl: true },
            })
            : null;
        const aiConfig = resolveUserAIConfig(user, dbProfile);

        if (!aiConfig.apiKey) {
            return NextResponse.json({
                error: 'AI feature is disabled. Please configure your AI API Key in Settings > AI (BYOK).'
            }, { status: 400 });
        }

        const result = await scanReceipt(aiConfig, base64, detectedMime, {
            companyName: user.company || dbProfile?.company || user.name || 'SmartInvoice Account',
            currency: dbProfile?.currency || 'USD',
        });

        return NextResponse.json({
            ...result,
            id: Date.now().toString(),
            fileName: file.name
        });

    } catch (error: any) {
        const safeMsg = sanitizeAIError(error);
        console.error('Expense scan error:', safeMsg);
        return NextResponse.json({
            error: 'Failed to scan receipt',
            details: safeMsg
        }, { status: 500 });
    }
}

export const POST=withWorkspaceAccess(POSTHandler);
