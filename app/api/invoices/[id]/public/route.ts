import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { storedInvoicePresentation } from '@/lib/invoice-presentation';

export async function GET(req: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`public:invoice:${ip}`, 60, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Too many requests' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const publicToken = params.id;
    if (!publicToken) {
      return NextResponse.json({ error: 'Invoice token is required' }, { status: 400 });
    }

    const invoice = await prisma.invoice.findFirst({
      where: {
        publicToken,
      },
      include: {
        user: {
          select: {
            name: true,
            company: true,
            address: true,
            gstNumber: true,
            phone: true,
            email: true,
          },
        },
      },
    });

    if (!invoice || invoice.publicEnabled === false) {
      return NextResponse.json({ error: 'Invoice not found or access denied' }, { status: 404 });
    }

    if (invoice.status === 'draft') {
      return NextResponse.json(
        { error: 'This invoice is not available for public view.' },
        { status: 403 }
      );
    }

    if (!invoice.viewedAt) {
      await prisma.invoice
        .update({
          where: { id: invoice.id },
          data: { viewedAt: new Date().toISOString() },
        })
        .catch(() => {});
    }

    const items = typeof invoice.items === 'string'
      ? (() => { try { return JSON.parse(invoice.items); } catch { return []; } })()
      : Array.isArray(invoice.items) ? invoice.items : [];

    const meta = invoice.metadata && typeof invoice.metadata === 'object' ? invoice.metadata as Record<string, any> : {};
    const presentation = storedInvoicePresentation(meta);
    return NextResponse.json({
      ...presentation,
      shippingAmount: Number(meta.shippingAmount || 0),
      withholdingAmount: Number(meta.withholdingAmount || 0),
      withholdingRate: Number(meta.withholdingRate || 0),
      showSignature: meta.showSignature === true,
      signatureName: typeof meta.signatureName === 'string' ? meta.signatureName : '',
      id: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      invoiceType: invoice.invoiceType || 'sales',
      theme: invoice.theme || 'ultra-luxury',
      status: invoice.status,
      date: invoice.date,
      dueDate: invoice.dueDate,
      paidDate: invoice.paidDate,
      clientName: invoice.clientName,
      clientCompany: invoice.clientCompany,
      clientAddress: invoice.clientAddress,
      clientGST: invoice.clientGST,
      clientCurrency: invoice.clientCurrency || '$',
      items,
      subtotal: Number(invoice.subtotal || 0),
      taxRate: Number(invoice.taxRate || 0),
      taxAmount: Number(invoice.taxAmount || 0),
      discountRate: Number(invoice.discountRate || 0),
      discountAmount: Number(invoice.discountAmount || 0),
      amount: Number(invoice.amount || 0),
      notes: invoice.notes,
      terms: invoice.terms,
      paymentLink: invoice.paymentLink,
      companyName: presentation.companyName ?? invoice.user?.company ?? invoice.user?.name ?? 'SmartInvoice',
      companyAddress: presentation.companyAddress ?? invoice.user?.address ?? '',
      companyGST: presentation.companyGST ?? invoice.user?.gstNumber ?? '',
      companyPhone: presentation.companyPhone ?? invoice.user?.phone ?? '',
      companyEmail: presentation.companyEmail ?? invoice.user?.email ?? '',
    });
  } catch (error) {
    console.error('[PUBLIC_INVOICE_GET]', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
