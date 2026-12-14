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

    const csvData = await DatabaseService.exportInvoicesCSV(user.id);
    
    return new NextResponse(csvData, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="invoices.csv"',
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Failed to export invoices' }, { status: 500 });
  }
}
export const GET=withWorkspaceAccess(GETHandler);
