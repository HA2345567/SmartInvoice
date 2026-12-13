import React from 'react';
import { InvoiceData, InvoiceStyle, InvoiceType } from '../types';
import { TEMPLATE_DESIGN_TOKENS, TemplateDesignToken } from '../config/designTokens';
import unifiedStyles from './styles/unified.module.css';

interface UnifiedInvoiceTemplateProps {
  data: InvoiceData;
  styleId?: InvoiceStyle;
  invoiceType?: InvoiceType;
}

const formatMoney = (currency: string, val: number) =>
  `${currency}${(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const TYPE_META: Record<
  InvoiceType,
  {
    title: string;
    serifTitle: string;
    totalLabel: string;
    headers: [string, string, string, string];
  }
> = {
  sales: {
    title: 'INVOICE',
    serifTitle: 'Statement of Invoice',
    totalLabel: 'Total',
    headers: ['DESCRIPTION', 'QTY', 'RATE', 'AMOUNT'],
  },
  proforma: {
    title: 'PROFORMA INVOICE',
    serifTitle: 'Proforma Estimate',
    totalLabel: 'Estimated Total',
    headers: ['ESTIMATED ITEM', 'QTY', 'UNIT RATE', 'ESTIMATE'],
  },
  interim: {
    title: 'PROGRESS INVOICE',
    serifTitle: 'Interim Progress Statement',
    totalLabel: 'Milestone Due',
    headers: ['MILESTONE / DELIVERABLE', 'QTY', 'RATE', 'AMOUNT'],
  },
  final: {
    title: 'FINAL INVOICE',
    serifTitle: 'Final Settlement Statement',
    totalLabel: 'Final Balance Due',
    headers: ['FINAL DELIVERABLE', 'QTY', 'RATE', 'AMOUNT'],
  },
  recurring: {
    title: 'RECURRING INVOICE',
    serifTitle: 'Subscription Statement',
    totalLabel: 'Period Total',
    headers: ['SUBSCRIPTION / PLAN', 'QTY', 'RATE', 'AMOUNT'],
  },
  'credit-note': {
    title: 'CREDIT NOTE',
    serifTitle: 'Credit Memorandum',
    totalLabel: 'Credit Total',
    headers: ['CREDITED ITEM', 'QTY', 'UNIT RATE', 'CREDIT'],
  },
  'past-due': {
    title: 'PAST DUE NOTICE',
    serifTitle: 'Overdue Payment Notice',
    totalLabel: 'Total Overdue',
    headers: ['OVERDUE ITEM', 'QTY', 'RATE', 'AMOUNT'],
  },
  commercial: {
    title: 'COMMERCIAL INVOICE',
    serifTitle: 'International Commercial Invoice',
    totalLabel: 'Declared Total',
    headers: ['GOODS DESCRIPTION', 'QTY', 'UNIT VALUE', 'TOTAL'],
  },
  tax: {
    title: 'TAX INVOICE',
    serifTitle: 'Official Tax Invoice',
    totalLabel: 'Total Incl. Tax',
    headers: ['TAXABLE ITEM', 'QTY', 'UNIT PRICE', 'AMOUNT'],
  },
  timesheet: {
    title: 'TIMESHEET INVOICE',
    serifTitle: 'Time & Materials Statement',
    totalLabel: 'Total Billable',
    headers: ['TASK / DESCRIPTION', 'HOURS', 'RATE / HR', 'AMOUNT'],
  },
  retainer: {
    title: 'RETAINER INVOICE',
    serifTitle: 'Retainer Advisory Statement',
    totalLabel: 'Retainer Due',
    headers: ['RETAINER SCOPE', 'QTY / HRS', 'RATE', 'AMOUNT'],
  },
  expense: {
    title: 'EXPENSE REPORT',
    serifTitle: 'Reimbursement Statement',
    totalLabel: 'Total Reimbursable',
    headers: ['EXPENSE ITEM', 'QTY', 'UNIT COST', 'AMOUNT'],
  },
};

const BrandMark: React.FC<{
  styleId?: InvoiceStyle;
  token: TemplateDesignToken;
  fromName: string;
  logoUrl?: string;
}> = ({ styleId, token, fromName, logoUrl }) => {
  const companyLabel = fromName || 'Your Company';
  const initial = companyLabel.charAt(0).toUpperCase();

  if (logoUrl) {
    return (
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
        <img
          src={logoUrl}
          alt={`${companyLabel} Logo`}
          style={{ height: '32px', width: 'auto', maxWidth: '140px', objectFit: 'contain' }}
        />
        <span style={{ fontSize: '15px', fontWeight: 700, color: token.textPrimary, letterSpacing: '-0.01em' }}>
          {companyLabel}
        </span>
      </div>
    );
  }

  // Theme-styled geometric emblem paired with the actual billing company's name
  const renderEmblem = () => {
    switch (styleId) {
      case 'microsoft':
        return (
          <svg width="20" height="20" viewBox="0 0 22 22" aria-hidden="true">
            <rect x="0" y="0" width="10" height="10" rx="1" fill="#F25022" />
            <rect x="12" y="0" width="10" height="10" rx="1" fill="#7FBA00" />
            <rect x="0" y="12" width="10" height="10" rx="1" fill="#00A4EF" />
            <rect x="12" y="12" width="10" height="10" rx="1" fill="#FFB900" />
          </svg>
        );
      case 'oracle':
        return (
          <span
            style={{
              width: '26px',
              height: '12px',
              borderRadius: '999px',
              border: `3px solid ${token.accent}`,
              display: 'inline-block',
            }}
          />
        );
      case 'google':
        return (
          <div style={{ display: 'inline-flex', gap: '3px', alignItems: 'center' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#4285F4' }} />
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#EA4335' }} />
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#FBBC05' }} />
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#34A853' }} />
          </div>
        );
      case 'figma':
        return (
          <div style={{ display: 'inline-flex', gap: '3px', alignItems: 'center' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F24E1E' }} />
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#A259FF' }} />
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0ACF83' }} />
          </div>
        );
      case 'vercel':
        return (
          <svg width="16" height="14" viewBox="0 0 76 65" fill={token.textPrimary} aria-hidden="true">
            <path d="M37.5274 0L75.0548 65H0L37.5274 0Z" />
          </svg>
        );
      case 'aws':
        return (
          <span
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: '#232F3E',
              color: '#FF9900',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '13px',
              borderBottom: '2px solid #FF9900',
            }}
          >
            {initial}
          </span>
        );
      default:
        return (
          <span
            style={{
              width: '30px',
              height: '30px',
              borderRadius: token.borderRadius === '0px' ? '0px' : '9px',
              backgroundColor: token.isDark ? '#FFFFFF' : token.accent,
              color: token.isDark ? '#09090B' : '#FFFFFF',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '13px',
            }}
          >
            {initial}
          </span>
        );
    }
  };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
      {renderEmblem()}
      <span
        style={{
          fontSize: '15px',
          fontWeight: 700,
          letterSpacing: styleId === 'oracle' ? '0.04em' : '-0.02em',
          color: token.textPrimary,
        }}
      >
        {companyLabel}
      </span>
    </div>
  );
};

const UnifiedInvoiceTemplate: React.FC<UnifiedInvoiceTemplateProps> = ({
  data,
  styleId = 'ultra-luxury',
  invoiceType = 'sales',
}) => {
  const currency = data.currencySymbol || '$';
  const typeMeta = TYPE_META[invoiceType] || TYPE_META.sales;
  const effectiveTaxRate =
    data.subtotal > 0 && data.tax ? Math.round((data.tax / data.subtotal) * 1000) / 10 : 0;

  // 1. Dedicated Authentic Amazon Business Tax Invoice / Bill of Supply / Cash Memo
  if (styleId === 'amazon') {
    return (
      <div
        className={unifiedStyles.sheet}
        style={{
          fontFamily: 'Arial, Helvetica, sans-serif',
          color: '#111827',
          backgroundColor: '#ffffff',
          padding: '28px 32px',
          fontSize: '10.5px',
          lineHeight: 1.45,
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '22px' }}>
          <div>
            {data?.from?.logoUrl ? (
              <img src={data.from.logoUrl} alt="Company Logo" style={{ height: '38px', width: 'auto', objectFit: 'contain' }} />
            ) : (
              <div style={{ display: 'inline-flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.03em', color: '#111111', lineHeight: 1.05 }}>
                  {data?.from?.name || 'Your Company'}
                </span>
                <svg width="92" height="14" viewBox="0 0 92 14" fill="none" style={{ marginTop: '2px' }}>
                  <path d="M4 4C26 13 60 13 84 4" stroke="#FF9900" strokeWidth="2.6" strokeLinecap="round" />
                  <path d="M78 2L85 4L81 10" stroke="#FF9900" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: '#111111' }}>
              {invoiceType === 'sales' ? 'Tax Invoice/Bill of Supply/Cash Memo' : typeMeta.title}
            </div>
            <div style={{ fontSize: '11px', color: '#374151' }}>(Original for Recipient)</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '24px', marginBottom: '18px' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: '2px' }}>Sold By :</div>
            <div style={{ fontWeight: 600 }}>{data?.from?.name || 'Seller Name'}</div>
            <div>{data?.from?.address}</div>
            <div>{data?.from?.city}</div>
            {data?.from?.email && <div>{data.from.email}</div>}
            <div style={{ marginTop: '10px' }}>
              <span style={{ fontWeight: 700 }}>PAN / Tax ID:</span> {data?.from?.gst ? data.from.gst.slice(0, 10) : 'N/A'}
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>GST Registration No:</span> {data?.from?.gst || 'N/A'}
            </div>
          </div>

          <div style={{ flex: 1, textAlign: 'right' }}>
            <div style={{ fontWeight: 700, marginBottom: '2px' }}>Billing Address :</div>
            <div style={{ fontWeight: 600 }}>{data?.to?.name || 'Recipient Name'}</div>
            {data?.to?.company && <div>{data.to.company}</div>}
            <div>{data?.to?.address}</div>
            <div>{data?.to?.city}</div>
            {data?.to?.gst && (
              <div>
                <span style={{ fontWeight: 700 }}>GSTIN:</span> {data.to.gst}
              </div>
            )}

            <div style={{ fontWeight: 700, marginTop: '12px', marginBottom: '2px' }}>Shipping Address :</div>
            <div style={{ fontWeight: 600 }}>{data?.to?.name || 'Recipient Name'}</div>
            {data?.to?.company && <div>{data.to.company}</div>}
            <div>{data?.to?.address}</div>
            <div>{data?.to?.city}</div>
            <div style={{ marginTop: '4px' }}>
              <span style={{ fontWeight: 700 }}>Place of supply:</span> {data?.to?.city || 'As per billing'}
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>Place of delivery:</span> {data?.to?.city || 'As per shipping'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '14px', paddingTop: '8px' }}>
          <div>
            <div>
              <span style={{ fontWeight: 700 }}>Order Number:</span> ORD-{data.invoiceNumber}
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>Order Date:</span> {data.issuedDate}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div>
              <span style={{ fontWeight: 700 }}>Invoice Number :</span> {data.invoiceNumber}
            </div>
            <div>
              <span style={{ fontWeight: 700 }}>Invoice Date :</span> {data.issuedDate}
            </div>
            {data.dueDate && (
              <div>
                <span style={{ fontWeight: 700 }}>Due Date :</span> {data.dueDate}
              </div>
            )}
          </div>
        </div>

        <table className={unifiedStyles.table} style={{ border: '1px solid #374151', fontSize: '10px' }}>
          <thead>
            <tr style={{ backgroundColor: '#e5e7eb', fontWeight: 700 }}>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center', width: '36px' }}>Sl. No</th>
              <th style={{ border: '1px solid #374151', padding: '6px 6px', textAlign: 'left' }}>Description</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right', width: '74px' }}>Unit Price</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center', width: '40px' }}>Qty</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right', width: '76px' }}>Net Amount</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center', width: '54px' }}>Tax Rate</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center', width: '64px' }}>Tax Type</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right', width: '72px' }}>Tax Amount</th>
              <th style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right', width: '80px' }}>Total Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item, idx) => {
              const rowNet = item.amount || item.qty * item.rate;
              const rowTax = (rowNet * effectiveTaxRate) / 100;
              const rowTotal = rowNet + rowTax;
              return (
                <tr key={idx}>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center' }}>{idx + 1}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 6px', textAlign: 'left', fontWeight: 500, wordBreak: 'break-word' }}>{item.description}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right' }}>{formatMoney(currency, item.rate)}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center' }}>{item.qty}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right' }}>{formatMoney(currency, rowNet)}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center' }}>{effectiveTaxRate > 0 ? `${effectiveTaxRate}%` : '0%'}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'center' }}>{effectiveTaxRate > 0 ? 'IGST / TAX' : '—'}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right' }}>{formatMoney(currency, rowTax)}</td>
                  <td style={{ border: '1px solid #374151', padding: '6px 5px', textAlign: 'right', fontWeight: 700 }}>{formatMoney(currency, rowTotal)}</td>
                </tr>
              );
            })}
            <tr style={{ backgroundColor: '#f3f4f6', fontWeight: 700 }}>
              <td colSpan={7} style={{ border: '1px solid #374151', padding: '7px 8px', textAlign: 'left' }}>{typeMeta.totalLabel.toUpperCase()}:</td>
              <td style={{ border: '1px solid #374151', padding: '7px 5px', textAlign: 'right' }}>{formatMoney(currency, data.tax || 0)}</td>
              <td style={{ border: '1px solid #374151', padding: '7px 5px', textAlign: 'right', fontSize: '11.5px' }}>{formatMoney(currency, data.total || 0)}</td>
            </tr>
          </tbody>
        </table>

        <div style={{ border: '1px solid #374151', borderTop: 'none', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ maxWidth: '60%', fontSize: '9.5px', color: '#4b5563' }}>
            {data.notes || 'Whether tax is payable under reverse charge - No. Thank you for your business.'}
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 700, fontSize: '10.5px', marginBottom: '26px' }}>For {data?.from?.name || 'Seller'}:</div>
            <div style={{ borderTop: '1px solid #9ca3af', paddingTop: '3px', fontSize: '9.5px', fontWeight: 600 }}>Authorized Signatory</div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Unified Pixel-Aligned Token + Archetype System for All Other 30 Templates
  const token = TEMPLATE_DESIGN_TOKENS[styleId] || TEMPLATE_DESIGN_TOKENS['ultra-luxury'];
  const radius = token.borderRadius ?? '16px';
  const borderWidth = token.borderWidth ?? '1px';
  const pad = token.density === 'compact' ? '24px 28px' : token.density === 'spacious' ? '36px 40px' : '32px 36px';
  const cellPad = token.density === 'compact' ? '10px 10px' : token.tableHeaderBg === 'transparent' ? '14px 0' : '14px 12px';

  return (
    <div
      className={unifiedStyles.canvas}
      style={{
        fontFamily: token.fontFamily,
        backgroundColor: token.outerBg,
        padding: token.density === 'compact' ? '20px' : '28px',
        maxWidth: '210mm',
        margin: '0 auto',
        minHeight: '297mm',
      }}
    >
      <div
        className={unifiedStyles.sheet}
        style={{
          backgroundColor: token.cardBg,
          border: `${borderWidth} solid ${token.cardBorder}`,
          borderRadius: radius,
          overflow: 'hidden',
          boxShadow: token.isDark
            ? '0 24px 60px rgba(0, 0, 0, 0.45)'
            : borderWidth === '2px'
              ? '6px 6px 0px rgba(0, 0, 0, 0.9)'
              : '0 16px 40px rgba(15, 23, 42, 0.06)',
        }}
      >
        {token.headerVariant === 'accent-bar' && (
          <div style={{ height: '5px', width: '100%', backgroundColor: token.accent }} />
        )}

        {token.headerVariant === 'gradient-hero' && (
          <div
            style={{
              background: token.bannerGradient,
              padding: '28px 36px',
              color: '#FFFFFF',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.12em', opacity: 0.85, marginBottom: '6px' }}>
                {invoiceType === 'sales' ? (token.badgeText || typeMeta.title) : typeMeta.title}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                {data?.from?.name || 'Company Name'}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', opacity: 0.8, marginBottom: '4px' }}>Invoice Number</div>
              <div style={{ fontSize: '16px', fontWeight: 700, letterSpacing: '0.02em' }}>{data.invoiceNumber}</div>
            </div>
          </div>
        )}

        <div style={{ padding: pad, flex: 1 }}>
          {token.headerVariant === 'editorial-banner' && (
            <div
              style={{
                position: 'relative',
                height: '112px',
                borderRadius: '12px',
                overflow: 'hidden',
                background: token.bannerGradient,
                marginBottom: '24px',
              }}
            >
              <svg viewBox="0 0 800 160" preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
                <path d="M0,115 C180,30 340,145 520,65 C650,10 730,75 800,45 L800,160 L0,160 Z" fill={token.wave1} />
                <path d="M0,135 C220,75 410,15 610,95 C710,135 760,105 800,90 L800,160 L0,160 Z" fill={token.wave2} />
              </svg>
            </div>
          )}

          {token.headerVariant !== 'gradient-hero' && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <BrandMark styleId={styleId} token={token} fromName={data?.from?.name} logoUrl={data?.from?.logoUrl} />
                <div style={{ textAlign: 'right' }}>
                  {token.badgeText && (
                    <div
                      style={{
                        display: 'inline-block',
                        fontSize: '9px',
                        fontWeight: 700,
                        letterSpacing: '0.1em',
                        color: token.accent,
                        backgroundColor: token.accentSoft,
                        padding: '3px 8px',
                        borderRadius: radius === '0px' ? '0px' : '999px',
                        marginBottom: '4px',
                      }}
                    >
                      {token.badgeText}
                    </div>
                  )}
                  <div style={{ fontSize: '12px', fontWeight: 600, color: token.textPrimary, letterSpacing: '0.02em' }}>
                    {data.invoiceNumber}
                  </div>
                </div>
              </div>

              <h1
                style={{
                  fontSize: token.headerVariant === 'executive-serif' ? '32px' : '36px',
                  fontWeight: token.headerVariant === 'executive-serif' ? 700 : 800,
                  letterSpacing: token.headerVariant === 'executive-serif' ? '0.01em' : '-0.03em',
                  color: token.textPrimary,
                  margin: '0 0 24px 0',
                  lineHeight: 1.05,
                }}
              >
                {token.headerVariant === 'executive-serif' ? typeMeta.serifTitle : typeMeta.title}
              </h1>
            </>
          )}

          {(token.headerVariant === 'merchant-card' || token.headerVariant === 'bento-cards' || token.headerVariant === 'enterprise-grid') && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, 1fr)',
                gap: '12px',
                backgroundColor: token.accentSoft,
                border: `1px solid ${token.divider}`,
                borderRadius: radius === '0px' ? '0px' : '10px',
                padding: '12px 16px',
                marginBottom: '22px',
              }}
            >
              <div>
                <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: token.textMuted }}>ACCOUNT</div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: token.textPrimary, marginTop: '2px' }}>
                  {data?.to?.company || data?.to?.name}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: token.textMuted }}>DOCUMENT</div>
                <div style={{ fontSize: '11.5px', fontWeight: 700, color: token.accent, marginTop: '2px' }}>{typeMeta.title}</div>
              </div>
              <div>
                <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: token.textMuted }}>TERMS</div>
                <div style={{ fontSize: '11.5px', fontWeight: 600, color: token.textPrimary, marginTop: '2px' }}>
                  {data.dueDate ? `Due ${data.dueDate}` : 'Net 30'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', color: token.textMuted }}>
                  {typeMeta.totalLabel.toUpperCase()}
                </div>
                <div style={{ fontSize: '13px', fontWeight: 800, color: token.textPrimary, marginTop: '2px' }}>
                  {formatMoney(currency, data.total)}
                </div>
              </div>
            </div>
          )}

          {token.headerVariant === 'gradient-hero' && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '14px 18px',
                borderRadius: '10px',
                backgroundColor: token.accentSoft,
                border: `1px solid ${token.divider}`,
                marginBottom: '22px',
              }}
            >
              <div>
                <div style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.08em', color: token.textMuted, textTransform: 'uppercase' }}>
                  {typeMeta.totalLabel}
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, color: token.textPrimary, marginTop: '2px' }}>
                  {formatMoney(currency, data.total)}{' '}
                  <span style={{ fontSize: '12px', fontWeight: 500, color: token.textSecondary }}>
                    due {data.dueDate || 'on receipt'}
                  </span>
                </div>
              </div>
              <div style={{ textAlign: 'right', fontSize: '11px', color: token.textSecondary }}>
                <div style={{ fontWeight: 600, color: token.accent }}>{typeMeta.title}</div>
                <div>Issued {data.issuedDate}</div>
              </div>
            </div>
          )}

          {/* Type-specific Callout Banners */}
          {invoiceType === 'proforma' && (
            <div
              className={unifiedStyles.detailsCard}
              style={{
                marginBottom: '20px',
                padding: '10px 14px',
                borderRadius: radius === '0px' ? '0px' : '8px',
                backgroundColor: token.accentSoft,
                border: `1px solid ${token.divider}`,
                fontSize: '11px',
                color: token.textPrimary,
              }}
            >
              <strong>Not for Payment:</strong> This proforma invoice is an estimate of charges{data.proforma?.validUntil ? ` valid until ${data.proforma.validUntil}` : ''}.
            </div>
          )}

          {invoiceType === 'past-due' && (
            <div
              className={unifiedStyles.detailsCard}
              style={{
                marginBottom: '20px',
                padding: '10px 14px',
                borderRadius: radius === '0px' ? '0px' : '8px',
                backgroundColor: token.isDark ? 'rgba(239, 68, 68, 0.16)' : '#FEF2F2',
                border: '1px solid #FCA5A5',
                fontSize: '11px',
                color: token.isDark ? '#FCA5A5' : '#991B1B',
              }}
            >
              <strong>Payment Overdue:</strong> Please remit payment immediately to avoid service interruption or additional late fees.
            </div>
          )}

          {invoiceType === 'interim' && data.interim && (
            <div
              className={unifiedStyles.detailsCard}
              style={{
                marginBottom: '20px',
                padding: '12px 14px',
                borderRadius: radius === '0px' ? '0px' : '8px',
                backgroundColor: token.accentSoft,
                border: `1px solid ${token.divider}`,
                fontSize: '11px',
                color: token.textPrimary,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, marginBottom: '6px' }}>
                <span>{data.interim.projectName} — {data.interim.milestone}</span>
                <span>{data.interim.percentComplete}% Complete</span>
              </div>
              <div style={{ height: '6px', borderRadius: '999px', backgroundColor: token.divider, overflow: 'hidden' }}>
                <div style={{ width: `${Math.min(100, Math.max(0, data.interim.percentComplete))}%`, height: '100%', backgroundColor: token.accent }} />
              </div>
            </div>
          )}

          {invoiceType === 'recurring' && data.recurring && (
            <div
              className={unifiedStyles.detailsCard}
              style={{
                marginBottom: '20px',
                padding: '10px 14px',
                borderRadius: radius === '0px' ? '0px' : '8px',
                backgroundColor: token.accentSoft,
                border: `1px solid ${token.divider}`,
                fontSize: '11px',
                color: token.textPrimary,
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span><strong>Cycle:</strong> {data.recurring.subscriptionPeriod} ({data.recurring.subscriptionDetails})</span>
              <span><strong>Next Billing:</strong> {data.recurring.nextBillingDate}</span>
            </div>
          )}

          {/* 3-Column Metadata Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1.2fr 1.2fr 0.8fr',
              gap: '24px',
              paddingBottom: '22px',
              marginBottom: '22px',
              borderBottom: `1px solid ${token.divider}`,
              fontSize: '11px',
              lineHeight: 1.55,
            }}
          >
            <div style={{ wordBreak: 'break-word' }}>
              <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.textMuted, marginBottom: '6px' }}>
                FROM
              </div>
              <div style={{ fontWeight: 700, color: token.textPrimary }}>{data?.from?.name}</div>
              {data?.from?.email && <div style={{ color: token.textSecondary }}>{data.from.email}</div>}
              {data?.from?.address && <div style={{ color: token.textSecondary }}>{data.from.address}</div>}
              {data?.from?.city && <div style={{ color: token.textSecondary }}>{data.from.city}</div>}
              {data?.from?.phone && <div style={{ color: token.textSecondary }}>{data.from.phone}</div>}
              {data?.from?.gst && <div style={{ color: token.textMuted, marginTop: '2px' }}>{data.from.gst}</div>}
            </div>

            <div style={{ wordBreak: 'break-word' }}>
              <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.textMuted, marginBottom: '6px' }}>
                BILL TO
              </div>
              <div style={{ fontWeight: 700, color: token.textPrimary }}>{data?.to?.name}</div>
              {data?.to?.company && <div style={{ color: token.textSecondary }}>{data.to.company}</div>}
              {data?.to?.email && <div style={{ color: token.textSecondary }}>{data.to.email}</div>}
              {data?.to?.address && <div style={{ color: token.textSecondary }}>{data.to.address}</div>}
              {data?.to?.city && <div style={{ color: token.textSecondary }}>{data.to.city}</div>}
              {data?.to?.gst && <div style={{ color: token.textMuted, marginTop: '2px' }}>{data.to.gst}</div>}
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.textMuted, marginBottom: '4px' }}>
                ISSUED
              </div>
              <div style={{ fontWeight: 600, color: token.textPrimary, marginBottom: '12px' }}>{data.issuedDate}</div>

              <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.textMuted, marginBottom: '4px' }}>
                DUE
              </div>
              <div style={{ fontWeight: 600, color: token.textPrimary }}>{data.dueDate || 'On Receipt'}</div>
            </div>
          </div>

          {/* Items Table */}
          <table className={unifiedStyles.table} style={{ marginBottom: '24px' }}>
            <thead>
              <tr style={{ backgroundColor: token.tableHeaderBg, borderBottom: `1px solid ${token.divider}` }}>
                <th style={{ textAlign: 'left', fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.tableHeaderText, padding: cellPad, width: '52%' }}>
                  {typeMeta.headers[0]}
                </th>
                <th style={{ textAlign: 'right', fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.tableHeaderText, padding: cellPad, width: '12%' }}>
                  {typeMeta.headers[1]}
                </th>
                <th style={{ textAlign: 'right', fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.tableHeaderText, padding: cellPad, width: '18%' }}>
                  {typeMeta.headers[2]}
                </th>
                <th style={{ textAlign: 'right', fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.tableHeaderText, padding: cellPad, width: '18%' }}>
                  {typeMeta.headers[3]}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, idx) => (
                <tr key={idx} style={{ borderBottom: `1px solid ${token.divider}` }}>
                  <td style={{ padding: cellPad, fontSize: '12px', color: token.textPrimary, fontWeight: 500, wordBreak: 'break-word' }}>{item.description}</td>
                  <td style={{ padding: cellPad, fontSize: '12px', color: token.textSecondary, textAlign: 'right' }}>{item.qty}</td>
                  <td style={{ padding: cellPad, fontSize: '12px', color: token.textSecondary, textAlign: 'right' }}>{formatMoney(currency, item.rate)}</td>
                  <td style={{ padding: cellPad, fontSize: '12px', color: token.textPrimary, fontWeight: 700, textAlign: 'right' }}>
                    {formatMoney(currency, item.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Flush-Right Totals Block */}
          <div className={unifiedStyles.totalsBlock} style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '32px' }}>
            <div style={{ width: '250px', fontSize: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: token.textSecondary }}>
                <span>Subtotal</span>
                <span>{formatMoney(currency, data.subtotal)}</span>
              </div>
              {data.tax ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: token.textSecondary }}>
                  <span>Tax{effectiveTaxRate > 0 ? ` (${effectiveTaxRate}%)` : ''}</span>
                  <span>{formatMoney(currency, data.tax)}</span>
                </div>
              ) : null}
              {data.discount ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', color: token.textSecondary }}>
                  <span>Discount</span>
                  <span>-{formatMoney(currency, data.discount)}</span>
                </div>
              ) : null}
              {Number((data as any).shippingAmount) > 0 && <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0'}}><span>Shipping</span><span>{formatMoney(currency,(data as any).shippingAmount)}</span></div>}
              {Number((data as any).withholdingAmount) > 0 && <div style={{display:'flex',justifyContent:'space-between',padding:'6px 0'}}><span>Withholding</span><span>−{formatMoney(currency,(data as any).withholdingAmount)}</span></div>}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '12px 0 0',
                  marginTop: '6px',
                  borderTop: `1px solid ${token.divider}`,
                  fontSize: '15px',
                  fontWeight: 800,
                  color: token.textPrimary,
                }}
              >
                <span>{typeMeta.totalLabel}</span>
                <span>{formatMoney(currency, data.total)}</span>
              </div>
            </div>
          </div>

          {(data as any).showSignature && (data as any).signatureName && <section style={{margin:'12px 0 28px auto',width:'250px',textAlign:'right',breakInside:'avoid'}}><div style={{fontFamily:"'Segoe Script', 'Brush Script MT', 'Apple Chancery', cursive",fontSize:'30px',lineHeight:1.7,overflowWrap:'anywhere'}}>{(data as any).signatureName}</div><div style={{borderTop:`1px solid ${token.divider}`,paddingTop:'8px',fontSize:'10px'}}>Authorized signature · {(data as any).signatureName}</div></section>}
          {/* Notes & Terms Compliance Footer */}
          <div
            style={{
              fontSize: '10.5px',
              lineHeight: 1.6,
              color: token.textSecondary,
              borderTop: `1px solid ${token.divider}`,
              paddingTop: '18px',
              display: 'grid',
              gridTemplateColumns: (data as any).terms ? '1fr 1fr' : '1fr',
              gap: '20px',
            }}
          >
            <div>
              <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.textMuted, marginBottom: '4px' }}>
                MEMO / NOTES
              </div>
              <div>{data.notes || 'Thank you for your business!'}</div>
            </div>
            {(data as any).terms && (
              <div>
                <div style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: token.textMuted, marginBottom: '4px' }}>
                  PAYMENT TERMS &amp; REMITTANCE
                </div>
                <div>{(data as any).terms}</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UnifiedInvoiceTemplate;
