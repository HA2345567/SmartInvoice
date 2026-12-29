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

    const invoiceNumber = await DatabaseService.generateInvoiceNumber(user.id,request.nextUrl.searchParams.get('type')||'sales');
    
    return NextResponse.json({ invoiceNumber },{headers:{'Cache-Control':'private, no-store'}});
  } catch (error) {
    console.error('Generate invoice number error:', error);
    return NextResponse.json({ error: 'Failed to generate invoice number' }, { status: 500 });
  }
}
export const GET=withWorkspaceAccess(GETHandler);
