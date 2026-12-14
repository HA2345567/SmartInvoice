import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { DatabaseService } from '@/lib/database';
import {createInvoiceSchema,invoiceTotals,sanitizeInvoiceInput,validateInvoiceDates} from '@/lib/invoice-validation';
import {ZodError} from 'zod';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

async function GETHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get('clientId');
    const invoices = searchParams.get('view') === 'list'
      ? await DatabaseService.getInvoiceList(user.id, clientId)
      : await DatabaseService.getInvoices(user.id, clientId);

    return NextResponse.json(invoices, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Get invoices error:', error);
    return NextResponse.json({ error: 'Failed to fetch invoices' }, { status: 500 });
  }
}

async function POSTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Authentication required. Please sign in to save invoices.' },
        { status: 401 }
      );
    }

    const data = sanitizeInvoiceInput(createInvoiceSchema.parse(await request.json()));
    validateInvoiceDates(data);
    const computed = invoiceTotals(data);
    const invoiceNumber = data.invoiceNumber || DatabaseService.generateInvoiceNumber(user.id);

    const invoice = await DatabaseService.createInvoice(user.id, {
      ...data,
      invoiceNumber,
      ...computed,
      status: data.status || 'draft',
      date: data.date || new Date().toISOString().split('T')[0],
      dueDate: data.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    });

    return NextResponse.json({
      success: true,
      invoice,
      message: 'Invoice created successfully',
    });
  } catch (error) {
    if(error instanceof ZodError || error instanceof SyntaxError || error instanceof RangeError)return NextResponse.json({error:'Invalid invoice data'},{status:400});
    if((error as any)?.code==='P2002')return NextResponse.json({error:'Invoice number already exists'},{status:409});
    console.error('Create invoice error:', error);
    return NextResponse.json(
      {
        error: 'Failed to create invoice',
      },
      { status: 500 }
    );
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
