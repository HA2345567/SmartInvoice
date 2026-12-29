import { NextRequest, NextResponse } from 'next/server';
import { billingOwner, billingFailure } from '@/lib/billing-http';
import { prisma } from '@/lib/prisma';
import { getAppBaseUrl, getPolarClient, trustedPolarUrl } from '@/lib/polar';
import { BillingError } from '@/lib/subscription-billing';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const owner = await billingOwner(req);
    const polar = getPolarClient();
    const baseUrl = getAppBaseUrl(req.url);

    const row = await prisma.workspaceRecord.findUnique({
      where: { userId_kind_id: { userId: owner.id, kind: 'billing', id: 'current' } },
    });
    const polarCustomerId = (row?.data as Record<string, any> | undefined)?.polarCustomerId;

    const session = await polar.customerSessions.create(
      polarCustomerId
        ? {
            customer_id: String(polarCustomerId),
            return_url: `${baseUrl}/dashboard/settings#billing`,
          }
        : {
            external_customer_id: owner.id,
            return_url: `${baseUrl}/dashboard/settings#billing`,
          }
    );

    return NextResponse.json(
      { portalUrl: trustedPolarUrl(session.customer_portal_url) },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    if (error instanceof Error && error.name === 'HostedPortalUnavailable') {
      return billingFailure(new BillingError('The billing portal is awaiting Polar account activation. Contact support@smartinvoice.dev for help.', 503));
    }
    return billingFailure(error);
  }
}
