import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { PremiumPDFGenerator } from '@/lib/pdf-generator';
import { mapInvoiceToPdfData } from '@/lib/invoice-pdf-mapper';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { z } from 'zod';
import { createInvoiceSchema, invoiceTotals } from '@/lib/invoice-validation';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const parsed = new Date(value + 'T12:00:00Z');
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
});
const previewSchema = createInvoiceSchema.omit({clientName:true,clientEmail:true,status:true}).extend({
  clientName:z.string().trim().max(200).default(''),
  clientEmail:z.union([z.literal(''),z.string().email().max(320)]).default(''),
  date:date.optional(),dueDate:date.optional(),
  notes:z.string().max(5000).optional(),terms:z.string().max(5000).optional(),
  companyName:z.string().max(200).optional(),companyAddress:z.string().max(1000).optional(),
  clientAddress:z.string().max(1000).optional(),companyLogo:z.string().max(300000).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    const key = user?.id || getClientIp(request);
    const limit = checkRateLimit(`invoice:preview:${key}`, user ? 30 : 10, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many invoice previews. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      );
    }
    const contentLength = Number(request.headers.get('content-length') || 0);
    if (contentLength > 512 * 1024) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }
    const rawText = await request.text();
    if (new TextEncoder().encode(rawText).byteLength > 512 * 1024) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }

    const parsed = previewSchema.parse(JSON.parse(rawText || '{}'));
    const invoiceData = {...parsed,...invoiceTotals(parsed),date:parsed.date||new Date().toISOString().slice(0,10),dueDate:parsed.dueDate||parsed.date||new Date().toISOString().slice(0,10)};
    if(invoiceData.dueDate<invoiceData.date)return NextResponse.json({error:'Due date cannot precede issue date.'},{status:400});
    if (Array.isArray(invoiceData.items) && invoiceData.items.length > 100) {
      return NextResponse.json({ error: 'Too many line items (max 100)' }, { status: 400 });
    }

    const safeNumber = String(invoiceData.invoiceNumber || 'draft')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 48) || 'draft';

    const generator = new PremiumPDFGenerator();
    const pdfBuffer = generator.generatePDF(
      mapInvoiceToPdfData(invoiceData, user, 'PENDING')
    );

    return new NextResponse(pdfBuffer as unknown as BodyInit, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="invoice-preview-${safeNumber}.pdf"`,
      },
    });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError || error instanceof RangeError)return NextResponse.json({error:'Invalid invoice data. Check line items, dates and amounts.'},{status:400});
    console.error('PDF preview error:', error);
    return NextResponse.json({ error: 'Failed to generate PDF preview' }, { status: 500 });
  }
}
