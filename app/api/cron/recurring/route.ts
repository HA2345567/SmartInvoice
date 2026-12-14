import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { addDays, addMonths, addYears } from 'date-fns';
import { prisma } from '@/lib/prisma';
import { verifyCronRequest } from '@/lib/cron-auth';
import { EmailService } from '@/lib/email-service';
import { PremiumPDFGenerator } from '@/lib/pdf-generator';
import { mapInvoiceToPdfData } from '@/lib/invoice-pdf-mapper';

export const dynamic = 'force-dynamic';

function advanceBillingDate(currentDateStr: string, cycle: string): string {
  const date = new Date(currentDateStr);
  if (isNaN(date.getTime())) {
    return addMonths(new Date(), 1).toISOString().split('T')[0];
  }

  let next: Date;
  switch (cycle.toLowerCase()) {
    case 'weekly':
      next = addDays(date, 7);
      break;
    case 'biweekly':
      next = addDays(date, 14);
      break;
    case 'quarterly':
      next = addMonths(date, 3);
      break;
    case 'yearly':
    case 'annual':
      next = addYears(date, 1);
      break;
    case 'monthly':
    default:
      next = addMonths(date, 1);
      break;
  }

  return next.toISOString().split('T')[0];
}

export async function GET(request: NextRequest) {
  if (!verifyCronRequest(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];
  const dueDateStr = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .split('T')[0];

  const emailConfigured = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);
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

      const lastGeneratedAt = meta.lastGeneratedAt as string | undefined;

      if (!autoRenewal || !nextBillingDate || nextBillingDate > todayStr || lastGeneratedAt?.startsWith(todayStr)) {
        skipped++;
        continue;
      }

      try {
        const prefix = parent.user?.invoicePrefix || 'INV';
        const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
        const newInvoiceNumber = `${prefix}-${Date.now().toString().slice(-4)}-${suffix}`;
        const nowIso = today.toISOString();


        const created = await prisma.$transaction(async (tx) => {
          await tx.$executeRaw`SELECT id FROM invoices WHERE id = ${parent.id} FOR UPDATE`;
          const current = await tx.invoice.findUnique({where:{id:parent.id}});
          const currentMeta = (current?.metadata as Record<string,any>) || {};
          if (!current || current.invoiceType !== 'recurring' || ['draft','void'].includes(current.status || '') || currentMeta.autoRenewal === false || currentMeta.nextBillingDate !== nextBillingDate || currentMeta.lastGeneratedAt?.startsWith(todayStr)) return null;
          const currentCycle = typeof currentMeta.billingCycle === 'string' ? currentMeta.billingCycle : 'monthly';
          const updatedNextDate = advanceBillingDate(nextBillingDate, currentCycle);
          const childMeta = {...currentMeta};
          // A new invoice must not inherit another document's receipt or time-billing ownership.
          for (const key of ['providerPaymentLinkId','timeEntryIds','timeBillingKey','convertedFromProposalId','lastGeneratedAt','nextBillingDate']) delete childMeta[key];
          const child = await tx.invoice.create({
            data: {
              userId: current.userId,
              invoiceNumber: newInvoiceNumber,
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
          const generator = new PremiumPDFGenerator();
          const pdfData = mapInvoiceToPdfData(
            {
              ...created,
              amount: Number(created.amount || 0),
              subtotal: Number(created.subtotal || 0),
              taxAmount: Number(created.taxAmount || 0),
              discountAmount: Number(created.discountAmount || 0),
              taxRate: Number(created.taxRate || 0),
              discountRate: Number(created.discountRate || 0),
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
          const pdfBuffer = generator.generatePDF(pdfData);

          const sent = await emailService.sendEmail({
            to: created.clientEmail,
            subject: `Invoice ${created.invoiceNumber} from ${parent.user.company || parent.user.name}`,
            html: EmailService.generateInvoiceEmail(
              {
                ...created,
                amount: Number(created.amount || 0),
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
                filename: `invoice-${created.invoiceNumber}.pdf`,
                content: Buffer.from(pdfBuffer),
                contentType: 'application/pdf',
              },
            ],
          });

          if (sent) {
            await prisma.invoice.update({
              where: { id: created.id },
              data: { emailSent: true, status: 'sent' },
            });
            emailed++;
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
      success: true,
      processed: recurringInvoices.length,
      generated,
      emailed,
      skipped,
      errors,
    });
  } catch (error) {
    console.error('[CRON_RECURRING]', error);
    return NextResponse.json(
      { error: 'Failed to process recurring invoices cron' },
      { status: 500 }
    );
  }
}
