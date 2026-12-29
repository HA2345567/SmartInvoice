import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { advanceBillingDate } from '@/lib/recurring-date';
import { deliverOwnedInvoice } from '@/lib/invoice-delivery';
import { prisma } from '@/lib/prisma';
import { verifyCronRequest } from '@/lib/cron-auth';
import { EmailService } from '@/lib/email-service';
import {invoiceEmailText} from '@/lib/email-copy';
import { generateInvoiceDocumentPdf } from '@/lib/invoice-document-pdf';
import { mapInvoiceToPdfData } from '@/lib/invoice-pdf-mapper';
import {assignDocumentNumber} from '@/lib/document-numbering';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  if (!verifyCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const dueDateStr = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];

  const emailConfigured = EmailService.isConfigured();
  const emailService = emailConfigured ? new EmailService() : null;

  let generated = 0;
  let emailed = 0;
  let skipped = 0;
  const errors: Array<{ invoiceId: string; error: string }> = [];

  try {
    const recurringInvoices = await prisma.invoice.findMany({
      where: {
        invoiceType: 'recurring',
        status: { not: 'draft' },
      },
      include: {
        user: true,
      },
    });

    for (const parent of recurringInvoices) {
      const meta = (parent.metadata as Record<string, any>) || {};
      const autoRenewal = meta.autoRenewal !== false;
      const nextBillingDate = meta.nextBillingDate as string | undefined;
      const billingCycle = (meta.billingCycle as string) || 'monthly';

      const lastGeneratedAt = typeof meta.lastGeneratedAt === 'string' ? meta.lastGeneratedAt : undefined;

      if (!autoRenewal || !nextBillingDate || nextBillingDate > todayStr || lastGeneratedAt?.startsWith(todayStr)) {
        skipped++;
        continue;
      }

      try {
        const nowIso = today.toISOString();


        const created = await prisma.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT id FROM invoices WHERE id = ${parent.id} FOR UPDATE`;
          const current = await tx.invoice.findUnique({where:{id:parent.id}});
          const currentMeta = (current?.metadata as Record<string,any>) || {};
          if (!current || current.invoiceType !== 'recurring' || ['draft','void'].includes(current.status || '') || currentMeta.autoRenewal === false || currentMeta.nextBillingDate !== nextBillingDate || (typeof currentMeta.lastGeneratedAt === 'string' && currentMeta.lastGeneratedAt.startsWith(todayStr))) return null;
          const currentCycle = typeof currentMeta.billingCycle === 'string' ? currentMeta.billingCycle : 'monthly';
          const updatedNextDate = advanceBillingDate(nextBillingDate, currentCycle);
          const childMeta = {...currentMeta};
          // A new invoice must not inherit another document's receipt or time-billing ownership.
          for (const key of ['providerPaymentLinkId','timeEntryIds','timeBillingKey','convertedFromProposalId','lastGeneratedAt','nextBillingDate']) delete childMeta[key];
          const child = await tx.invoice.create({
            data: {
              userId: current.userId,
              invoiceNumber: await assignDocumentNumber(tx,current.userId,'sales'),
              clientId: current.clientId,
              clientName: current.clientName,
              clientEmail: current.clientEmail,
              clientCompany: current.clientCompany,
              clientAddress: current.clientAddress,
              clientGST: current.clientGST,
              clientCurrency: current.clientCurrency || 'USD',
              amount: current.amount || 0,
              subtotal: current.subtotal || 0,
              taxAmount: current.taxAmount || 0,
              discountAmount: current.discountAmount || 0,
              status: 'draft',
              date: todayStr,
              dueDate: dueDateStr,
              items: current.items ?? [],
              notes: current.notes,
              terms: current.terms,
              taxRate: current.taxRate || 0,
              discountRate: current.discountRate || 0,
              theme: current.theme || 'ultra-luxury',
              invoiceType: 'sales',
              customColors: current.customColors,
              publicToken: crypto.randomBytes(24).toString('hex'),
              publicEnabled: true,
              metadata: {
                ...childMeta,
                autoRenewal: false,
                generatedFromRecurringId: current.id,
                billingCycle: currentCycle,
              },
              emailSent: false,
              remindersSent: 0,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
          });

          await tx.invoice.update({
            where: { id: current.id },
            data: {
              metadata: {
                ...currentMeta,
                nextBillingDate: updatedNextDate,
                lastGeneratedAt: nowIso,
              },
              updatedAt: nowIso,
            },
          });

          return child;
        });

        if (!created) { skipped++; continue; }

        generated++;

        if (emailService && created.clientEmail && parent.user) {
          const outcome = await deliverOwnedInvoice(prisma, created.userId, created.id, async currentInvoice => {
          const pdfData = mapInvoiceToPdfData(
            {
              ...currentInvoice,
              amount: Number(currentInvoice.amount || 0),
              subtotal: Number(currentInvoice.subtotal || 0),
              taxAmount: Number(currentInvoice.taxAmount || 0),
              discountAmount: Number(currentInvoice.discountAmount || 0),
              taxRate: Number(currentInvoice.taxRate || 0),
              discountRate: Number(currentInvoice.discountRate || 0),
            },
            {
              name: parent.user.name,
              email: parent.user.email,
              company: parent.user.company,
              companyAddress: parent.user.address,
              companyGST: parent.user.gstNumber,
              companyPhone: parent.user.phone,
            }
          );
          const pdfBuffer = await generateInvoiceDocumentPdf(pdfData);

          const sent = await emailService.sendEmail({
            to: currentInvoice.clientEmail,
            subject: `Invoice ${currentInvoice.invoiceNumber} from ${parent.user.company || parent.user.name}`,
            text: invoiceEmailText(
              {
                ...currentInvoice,
                amount: Number(currentInvoice.amount || 0),
              },
              {
                name: parent.user.company || parent.user.name,
                email: parent.user.email,
                address: parent.user.address || '',
                gst: parent.user.gstNumber || '',
              }
            ),
            attachments: [
              {
                filename: `invoice-${currentInvoice.invoiceNumber}.pdf`,
                content: Buffer.from(pdfBuffer),
                contentType: 'application/pdf',
              },
            ],
          });

          return sent;
          });
          if (outcome.status === 200) {
            if (!outcome.alreadySent) emailed++;
          } else {
            errors.push({invoiceId: parent.id, error: 'Generated invoice delivery was not confirmed. The saved invoice requires review before retrying.'});
          }
        }

      } catch (err) {
        errors.push({
          invoiceId: parent.id,
          error: err instanceof Error ? err.message : 'Unknown error',
        });
      }
    }

    return NextResponse.json({
      success: errors.length === 0,
      emailConfigured,
      processed: recurringInvoices.length,
      generated,
      emailed,
      skipped,
      errors,
    }, {status: errors.length ? 503 : 200});
  } catch (error) {
    console.error('[CRON_RECURRING]', error);
    return NextResponse.json(
      { error: 'Failed to process recurring invoices cron' },
      { status: 500 }
    );
  }
}
