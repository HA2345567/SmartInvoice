import {withWorkspaceAccess} from '@/lib/workspace-access';
import {getWorkspaceUser} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { DatabaseService } from '@/lib/database';
import { AuthService } from '@/lib/auth';
import { generateInvoiceDocumentPdf } from '@/lib/invoice-document-pdf';
import { mapInvoiceToPdfData } from '@/lib/invoice-pdf-mapper';

async function GETHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const invoice = await DatabaseService.getInvoiceById(user.id, params.id);
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const pdfBuffer = await generateInvoiceDocumentPdf(mapInvoiceToPdfData(invoice, user));
    const safeNumber = String(invoice.invoiceNumber || 'document').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'document';

    return new NextResponse(pdfBuffer as any, {
      headers: {
        'Content-Type': 'application/pdf',
        'Cache-Control': 'private, no-store',
        'Content-Disposition': `attachment; filename="invoice-${safeNumber}.pdf"`,
      },
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    return NextResponse.json({ error: 'Failed to generate PDF' }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
