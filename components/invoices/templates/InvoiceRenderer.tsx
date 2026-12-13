import React from 'react';
import { InvoiceData, InvoiceType, InvoiceStyle } from '../types';
import UnifiedInvoiceTemplate from './UnifiedInvoiceTemplate';

interface InvoiceRendererProps {
  type: InvoiceType;
  style: InvoiceStyle;
  data: InvoiceData;
}

const InvoiceRenderer: React.FC<InvoiceRendererProps> = ({ type, style, data }) => {
  const logoUrl = (data as any)?.companyLogo || data?.from?.logoUrl || '';

  const safeFrom = data?.from
    ? {
        name: data.from.name || (data as any)?.companyName || 'Your Company Name',
        email: data.from.email || (data as any)?.companyEmail || '',
        address: data.from.address || (data as any)?.companyAddress || '',
        city: data.from.city || '',
        phone: data.from.phone || (data as any)?.companyPhone || '',
        gst: data.from.gst || (data as any)?.companyGST || '',
        logoUrl,
      }
    : {
        name: (data as any)?.companyName || 'Your Company Name',
        email: (data as any)?.companyEmail || '',
        address: (data as any)?.companyAddress || '',
        city: '',
        phone: (data as any)?.companyPhone || '',
        gst: (data as any)?.companyGST || '',
        logoUrl,
      };

  const safeTo = data?.to
    ? {
        name: data.to.name || (data as any)?.clientName || 'Client Name',
        email: data.to.email || (data as any)?.clientEmail || '',
        address: data.to.address || (data as any)?.clientAddress || '',
        city: data.to.city || '',
        company: data.to.company || (data as any)?.clientCompany || '',
        gst: data.to.gst || (data as any)?.clientGST || '',
      }
    : {
        name: (data as any)?.clientName || 'Client Name',
        email: (data as any)?.clientEmail || '',
        address: (data as any)?.clientAddress || '',
        city: '',
        company: (data as any)?.clientCompany || '',
        gst: (data as any)?.clientGST || '',
      };

  const normalizedData: InvoiceData = {
    ...data,
    from: safeFrom,
    to: safeTo,
    invoiceNumber: data?.invoiceNumber || 'INV-0001',
    issuedDate: data?.issuedDate || (data as any)?.date || new Date().toISOString().split('T')[0],
    dueDate: data?.dueDate || '',
    currencySymbol: data?.currencySymbol || (data as any)?.clientCurrency || '$',
    items: data?.items || [],
    subtotal: data?.subtotal || 0,
    tax: data?.tax || 0,
    discount: data?.discount || 0,
    total: data?.total || (data as any)?.amount || 0,
    whiteLabelMode: (data as any)?.whiteLabelMode || false,
  };

  const phase2Fields: Record<string, Array<{ label: string; value: unknown }>> = {
    commercial: [
      { label: 'HS Code', value: (data as any)?.hsCode },
      { label: 'Country of Origin', value: (data as any)?.countryOfOrigin },
      { label: 'Destination', value: (data as any)?.destinationCountry },
      { label: 'Incoterms', value: (data as any)?.shippingTerms },
      { label: 'Total Weight', value: (data as any)?.totalWeight },
      { label: 'Export License', value: (data as any)?.exportLicenseNumber },
    ],
    tax: [
      { label: 'Seller Tax ID', value: (data as any)?.sellerTaxId || safeFrom.gst },
      { label: 'Buyer Tax ID', value: (data as any)?.buyerTaxId || safeTo.gst },
    ],
    timesheet: [
      { label: 'Consultant', value: (data as any)?.consultantName },
      {
        label: 'Period',
        value: (data as any)?.timesheetPeriodStart
          ? `${(data as any).timesheetPeriodStart} to ${(data as any).timesheetPeriodEnd || ''}`
          : undefined,
      },
      { label: 'Total Hours', value: (data as any)?.totalHours },
      {
        label: 'Hourly Rate',
        value: (data as any)?.hourlyRate ? `${normalizedData.currencySymbol}${(data as any).hourlyRate}/hr` : undefined,
      },
    ],
    retainer: [
      {
        label: 'Retainer Amount',
        value: (data as any)?.retainerAmount ? `${normalizedData.currencySymbol}${(data as any).retainerAmount}` : undefined,
      },
      {
        label: 'Period',
        value: (data as any)?.retainerPeriodStart
          ? `${(data as any).retainerPeriodStart} to ${(data as any).retainerPeriodEnd || ''}`
          : undefined,
      },
      { label: 'Unused Hours', value: (data as any)?.unusedHours },
      { label: 'Terms', value: (data as any)?.retainerTerms },
    ],
    expense: [
      { label: 'Employee', value: (data as any)?.employeeName },
      { label: 'Employee ID', value: (data as any)?.employeeId },
      { label: 'Reimbursement Method', value: (data as any)?.reimbursementMethod },
      { label: 'Approved By', value: (data as any)?.approvedBy },
    ],
  };

  const activeSpecializedFields = (phase2Fields[type] || []).filter(
    (f) => f.value !== undefined && f.value !== '' && f.value !== null
  );

  return (
    <div>
      <UnifiedInvoiceTemplate data={normalizedData} styleId={style} invoiceType={type} />
      {activeSpecializedFields.length > 0 && (
        <div className="mx-8 mb-8 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <div className="mb-2 font-semibold uppercase tracking-wider text-slate-900">
            {type.replace('-', ' ')} Details
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
            {activeSpecializedFields.map((field) => (
              <div key={field.label} className="flex justify-between gap-2">
                <span className="font-medium text-slate-500">{field.label}:</span>
                <span className="font-semibold text-slate-900">{String(field.value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default InvoiceRenderer;
