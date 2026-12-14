import {withWorkspaceAccess} from '@/lib/workspace-access';
import {getWorkspaceUser} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { DatabaseService } from '@/lib/database';
import { AuthService } from '@/lib/auth';

export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const invoiceNumber = DatabaseService.generateInvoiceNumber(user.id);
    
    return NextResponse.json({ invoiceNumber });
  } catch (error) {
    console.error('Generate invoice number error:', error);
    return NextResponse.json({ error: 'Failed to generate invoice number' }, { status: 500 });
  }
}
export const GET=withWorkspaceAccess(GETHandler);
