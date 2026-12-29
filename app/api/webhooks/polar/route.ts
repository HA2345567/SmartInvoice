import { NextRequest, NextResponse } from 'next/server';
import { webhooks } from '@polar-sh/sdk/2027-01';
import { prisma } from '@/lib/prisma';
import { getPolarWebhookSecret, processPolarWebhookEvent } from '@/lib/polar';
import { PaymentConfigurationError } from '@/lib/payment-service';

export const dynamic = 'force-dynamic';

const MAX_WEBHOOK_BYTES = 1024 * 1024;

export async function POST(req: NextRequest) {
  let secret: string;
  try {
    secret = getPolarWebhookSecret();
  } catch (error) {
    if (error instanceof PaymentConfigurationError) {
      return NextResponse.json(
        { received: false, error: 'Polar webhook is not configured' },
        { status: 503 }
      );
    }
    throw error;
  }

  const body = await req.text();
  if (Buffer.byteLength(body) > MAX_WEBHOOK_BYTES) {
    return NextResponse.json(
      { received: false, error: 'Payload too large' },
      { status: 413 }
    );
  }

  const webhookId = req.headers.get('webhook-id') ?? '';
  const headers = {
    'webhook-id': webhookId,
    'webhook-timestamp': req.headers.get('webhook-timestamp') ?? '',
    'webhook-signature': req.headers.get('webhook-signature') ?? '',
  };

  let event: webhooks.WebhookPayload;
  try {
    event = await webhooks.validateEvent(body, headers, secret);
  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      return NextResponse.json({ received: false }, { status: 403 });
    }
    if (error instanceof webhooks.PolarWebhookUnknownTypeError) {
      // Signed event with a type this SDK version does not recognize — acknowledge so Polar stops retrying.
      return NextResponse.json({ received: true, ignored: true }, { status: 202 });
    }
    if (error instanceof webhooks.PolarWebhookError) {
      return NextResponse.json({ received: false }, { status: 400 });
    }
    throw error;
  }

  try {
    const result = await processPolarWebhookEvent(prisma, webhookId, event);
    return NextResponse.json(
      {
        received: true,
        type: event.type,
        handled: result.handled,
        ...(result.duplicate ? { duplicate: true } : {}),
      },
      { status: 202, headers:{'Cache-Control':'no-store'} }
    );
  } catch (error) {
    console.error('Polar webhook processing error', {
      type: event.type,
      webhookId,
      code: (error as any)?.statusCode || (error as any)?.code || 'PROCESSING_FAILED',
    });
    return NextResponse.json(
      { received: false, error: 'Webhook processing failed' },
      { status: 500 }
    );
  }
}
