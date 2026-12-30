import { withWorkspaceAccess, getWorkspaceUser } from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { previewDocumentNumber } from '@/lib/document-numbering';
import { documentNumberType } from '@/lib/document-number-config';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const type = documentNumberType(request.nextUrl.searchParams.get('type') || 'sales');
    const preview = await previewDocumentNumber(prisma, user.id, type);

    return NextResponse.json(
      { invoiceNumber: preview.number, type: preview.type, prefix: preview.prefix },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Generate document number error:', error);
    return NextResponse.json({ error: 'Failed to generate document number' }, { status: 500 });
  }
}

export const GET = withWorkspaceAccess(GETHandler);
