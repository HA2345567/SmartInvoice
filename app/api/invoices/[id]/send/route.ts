import {withWorkspaceAccess} from '@/lib/workspace-access';
import {getWorkspaceUser} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { invalidateInvoicesCache } from '@/lib/database';
import { prisma } from '@/lib/prisma';
import { deliverOwnedInvoice } from '@/lib/invoice-delivery';
import { EmailService } from '@/lib/email-service';
import {invoiceEmailText} from '@/lib/email-copy';
import { generateInvoiceDocumentPdf } from '@/lib/invoice-document-pdf';
import { mapInvoiceToPdfData } from '@/lib/invoice-pdf-mapper';
import { checkRateLimit } from '@/lib/rate-limit';

async function POSTHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rl = checkRateLimit(`invoice:send:${user.id}`, 20, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please wait before sending more emails.' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
      );
    }

    const outcome = await deliverOwnedInvoice(prisma,user.id,params.id,async invoice => {
    // Generate PDF
    const pdfBuffer = await generateInvoiceDocumentPdf(mapInvoiceToPdfData(invoice, user, 'DUE'));

    // Send email using EmailService (Resend when RESEND_API_KEY is set, SMTP fallback otherwise)
    const emailService = new EmailService();
    const emailSent = await emailService.sendEmail({
      to: invoice.clientEmail,
      subject: `Invoice ${invoice.invoiceNumber} from ${user.company || user.name}`,
      text: invoiceEmailText(invoice, {
        name: user.company || user.name,
        email: user.email,
        address: user.companyAddress || '',
        gst: user.companyGST || '',
      }),
      attachments: [
        {
          filename: `invoice-${invoice.invoiceNumber}.pdf`,
          content: Buffer.from(pdfBuffer),
          contentType: 'application/pdf',
        },
      ],
    });

      return emailSent;
    });
    if(outcome.status===200)invalidateInvoicesCache(user.id);
    return NextResponse.json({success:outcome.status===200,...(outcome.status===200?{message:outcome.message,alreadySent:outcome.alreadySent}:{error:outcome.message})},{status:outcome.status});

  } catch (error) {
    console.error('Send invoice error:', error);
    return NextResponse.json({
      error: 'Failed to send invoice',

    }, { status: 500 });
  }
}

export const POST=withWorkspaceAccess(POSTHandler);
