import { NextRequest, NextResponse } from 'next/server';
import { billingOwner, billingFailure } from '@/lib/billing-http';
import {
  assertPolarPlanId,
  getAppBaseUrl,
  createPolarCheckout,
} from '@/lib/polar';
import { BillingError } from '@/lib/subscription-billing';
import {prisma} from '@/lib/prisma';
import {checkRateLimit} from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const owner = await billingOwner(req);
    if(!checkRateLimit(`billing:checkout:${owner.id}`,10,60_000).allowed)throw new BillingError('Please wait before opening another checkout.',429);
    let body: { planId?: unknown } = {};
    const raw=await req.text();if(Buffer.byteLength(raw)>4096)throw new BillingError('Request is too large.',413);
    try {
      body=JSON.parse(raw);
    } catch {
      throw new BillingError('Invalid JSON request body', 400);
    }
    if(!body||typeof body!=='object'||Array.isArray(body))throw new BillingError('Choose Solo or Team.',400);

    const planId = assertPolarPlanId(body.planId);
    const baseUrl = getAppBaseUrl(req.url);
    const result=await createPolarCheckout(prisma,owner,planId,baseUrl);
    return NextResponse.json(
      result,
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Polar checkout error:', {
      name: error instanceof Error ? error.name : undefined,
      status: (error as any)?.statusCode ?? (error as any)?.status,
    });
    return billingFailure(error);
  }
}
