import type { InvoiceData } from './pdf-generator';
import {invoicePresentation} from './invoice-presentation';

const SPECIALIZED_FIELDS = [
  'shippingAmount','withholdingRate','withholdingAmount','signatureName','showSignature',
  'validityPeriod',
  'estimatedDelivery',
  'notForPaymentNote',
  'projectName',
  'projectId',
  'milestoneDescription',
  'percentComplete',
  'totalProjectValue',
  'previouslyInvoiced',
  'workPeriod',
  'projectStartDate',
  'projectEndDate',
  'allInterimPayments',
  'finalDeliverables',
  'subscriptionPeriod',
  'billingCycle',
  'nextBillingDate',
  'subscriptionDetails',
  'autoRenewal',
  'cancellationPolicy',
  'originalInvoiceNumber',
  'originalInvoiceDate',
  'creditReason',
  'originalDueDate',
  'daysOverdue',
  'lateFeeAmount',
  'lateFeePercentage',
  'urgentNote',
  'hsCode',
  'countryOfOrigin',
  'totalWeight',
  'totalDimensions',
  'shippingTerms',
  'declaredValue',
  'exportLicenseNumber',
  'destinationCountry',
  'portOfLoading',
  'portOfDischarge',
  'sellerTaxId',
  'buyerTaxId',
  'taxBreakdown',
  'totalTaxableAmount',
  'totalTaxAmount',
  'taxExemptItems',
  'timeEntries',
  'totalHours',
  'hourlyRate',
  'consultantName',
  'timesheetPeriodStart',
  'timesheetPeriodEnd',
  'retainerPeriodStart',
  'retainerPeriodEnd',
  'servicesIncluded',
  'retainerAmount',
  'unusedHours',
  'carryoverPolicy',
  'retainerTerms',
  'expenses',
  'totalExpenses',
  'reimbursementMethod',
  'employeeName',
  'employeeId',
  'approvedBy',
  'approvalDate',
] as const;

export function extractInvoiceMetadata(source: Record<string, any>): Record<string, any> {
  const existingMeta =
    typeof source.metadata === 'string'
      ? (() => {
          try {
            return JSON.parse(source.metadata);
          } catch {
            return {};
          }
        })()
      : source.metadata || {};

  const metadata: Record<string, any> = { ...existingMeta };
  Object.assign(metadata,invoicePresentation(source));
  for (const key of SPECIALIZED_FIELDS) {
    if (source[key] !== undefined && source[key] !== '' && source[key] !== null) {
      metadata[key] = source[key];
    }
  }
  for (const key of ['signatureName','showSignature','shippingAmount','withholdingRate','withholdingAmount']) {
    if (source[key] !== undefined) metadata[key] = source[key];
  }
  return metadata;
}

export function mapInvoiceToPdfData(
  source: Record<string, any>,
  user?: {
    name?: string | null;
    email?: string | null;
    company?: string | null;
    companyAddress?: string | null;
    companyGST?: string | null;
    companyPhone?: string | null;
    companyWebsite?: string | null;
  } | null,
  statusOverride?: 'PAID' | 'DUE' | 'OVERDUE' | 'PENDING'
): InvoiceData {
  const meta = extractInvoiceMetadata(source);

  const invoiceStatus: 'PAID' | 'DUE' | 'OVERDUE' | 'PENDING' =
    statusOverride ||
    (() => {
      switch (source.status) {
        case 'paid':
          return 'PAID';
        case 'sent':
          return 'DUE';
        case 'overdue':
          return 'OVERDUE';
        default:
          return 'PENDING';
      }
    })();

  return {
    ...meta,
    invoiceNumber: source.invoiceNumber,
    date: source.date,
    dueDate: source.dueDate,
    clientName: source.clientName,
    clientEmail: source.clientEmail,
    clientCompany: source.clientCompany,
    clientAddress: source.clientAddress || '',
    clientGST: source.clientGST,
    clientCurrency: source.clientCurrency || 'USD',
    items: source.items || [],
    notes: source.notes,
    terms: source.terms,
    subtotal: Number(source.subtotal || 0),
    taxAmount: Number(source.taxAmount || 0),
    discountAmount: Number(source.discountAmount || 0),
    amount: Number(source.amount || 0),
    taxRate: Number(source.taxRate || 0),
    discountRate: Number(source.discountRate || 0),
    paymentLink: source.paymentLink,
    paymentMethod: source.paymentMethod ?? meta.paymentMethod,
    paymentNotes: source.paymentNotes ?? meta.paymentNotes,
    companyName: source.companyName ?? meta.companyName ?? user?.company ?? user?.name ?? 'SmartInvoice',
    companyAddress: source.companyAddress ?? meta.companyAddress ?? user?.companyAddress ?? '',
    companyGST: source.companyGST ?? meta.companyGST ?? user?.companyGST ?? '',
    companyEmail: source.companyEmail ?? meta.companyEmail ?? user?.email ?? '',
    companyPhone: source.companyPhone ?? meta.companyPhone ?? user?.companyPhone ?? '',
    companyWebsite: source.companyWebsite ?? meta.companyWebsite ?? user?.companyWebsite ?? '',
    companyLogo: source.companyLogo ?? meta.companyLogo ?? undefined,
    whiteLabelMode: Boolean(source.whiteLabelMode ?? meta.whiteLabelMode),
    invoiceStatus,
    theme: (source.theme || 'ultra-luxury') as InvoiceData['theme'],
    invoiceType: (source.invoiceType || 'sales') as InvoiceData['invoiceType'],
    customColors: source.customColors || undefined,
  };
}
