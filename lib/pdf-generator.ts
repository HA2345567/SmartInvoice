import jsPDF from 'jspdf';
import { format } from 'date-fns';
import { TEMPLATE_DESIGN_TOKENS } from '@/components/invoices/config/designTokens';
import type { InvoiceStyle } from '@/components/invoices/types';

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
  note?: string;
  category?: string;
}

export interface InvoiceData {
  invoiceTitle?: string;
  invoiceNumber: string;
  date: string;
  dueDate: string;
  clientName: string;
  clientEmail: string;
  clientCompany?: string;
  clientAddress: string;
  clientGST?: string;
  clientCurrency: string;
  items: InvoiceItem[];
  notes?: string;
  terms?: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  amount: number;
  taxRate: number;
  discountRate: number;
  shippingAmount?: number;
  withholdingRate?: number;
  withholdingAmount?: number;
  signatureName?: string;
  showSignature?: boolean;
  paymentLink?: string;
  paymentMethod?: string;
  paymentNotes?: string;
  companyName?: string;
  headerCoverPosition?: number;
  companyAddress?: string;
  companyGST?: string;
  companyEmail?: string;
  companyPhone?: string;
  companyWebsite?: string;
  companyLogo?: string;
  documentFont?: typeof import('./invoice-customize-config').INVOICE_FONTS[number];
  headerCover?: 'default' | 'none' | 'landscape' | 'midnight' | 'floral' | 'meadow' | 'custom';
  headerCoverImage?: string;
  logoSize?: number;
  pageBackground?: string;
  invoiceStatus?: 'PAID' | 'DUE' | 'OVERDUE' | 'PENDING';
  theme?: string;
  customColors?: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
  };
  whiteLabelMode?: boolean;
  invoiceType?:
    | 'sales'
    | 'proforma'
    | 'interim'
    | 'final'
    | 'recurring'
    | 'credit-note'
    | 'past-due'
    | 'commercial'
    | 'tax'
    | 'timesheet'
    | 'retainer'
    | 'expense';
  validityPeriod?: string;
  estimatedDelivery?: string;
  notForPaymentNote?: boolean;
  projectName?: string;
  projectId?: string;
  milestoneDescription?: string;
  percentComplete?: number;
  totalProjectValue?: number;
  previouslyInvoiced?: number;
  workPeriod?: string;
  projectStartDate?: string;
  projectEndDate?: string;
  allInterimPayments?: Array<{ invoiceNumber: string; date: string; amount: number }>;
  finalDeliverables?: string[];
  subscriptionPeriod?: string;
  billingCycle?: string;
  nextBillingDate?: string;
  subscriptionDetails?: string;
  autoRenewal?: boolean;
  cancellationPolicy?: string;
  originalInvoiceNumber?: string;
  originalInvoiceDate?: string;
  creditReason?: string;
  originalDueDate?: string;
  daysOverdue?: number;
  lateFeeAmount?: number;
  lateFeePercentage?: number;
  urgentNote?: string;
  hsCode?: string;
  countryOfOrigin?: string;
  totalWeight?: string;
  totalDimensions?: string;
  shippingTerms?: string;
  declaredValue?: number;
  exportLicenseNumber?: string;
  destinationCountry?: string;
  portOfLoading?: string;
  portOfDischarge?: string;
  sellerTaxId?: string;
  buyerTaxId?: string;
  taxBreakdown?: Array<{ description: string; rate: number; taxableAmount: number; taxAmount: number }>;
  totalTaxableAmount?: number;
  totalTaxAmount?: number;
  taxExemptItems?: Array<{ description: string; reason: string }>;
  timeEntries?: Array<{ date: string; task: string; hours: number; rate: number; amount: number }>;
  totalHours?: number;
  hourlyRate?: number;
  consultantName?: string;
  timesheetPeriodStart?: string;
  timesheetPeriodEnd?: string;
  retainerPeriodStart?: string;
  retainerPeriodEnd?: string;
  servicesIncluded?: string[];
  retainerAmount?: number;
  unusedHours?: number;
  carryoverPolicy?: string;
  retainerTerms?: string;
  expenses?: Array<{ date: string; category: string; description: string; amount: number; receiptAttached: boolean }>;
  totalExpenses?: number;
  reimbursementMethod?: string;
  employeeName?: string;
  employeeId?: string;
  approvedBy?: string;
  approvalDate?: string;
}

type RGB = [number, number, number];
interface ColorScheme {
  primary: RGB;
  secondary: RGB;
  accent: RGB;
  dark: RGB;
  medium: RGB;
  light: RGB;
  bg: RGB;
  white: RGB;
  serif?: boolean;
}

const THEME_SCHEMES: Record<string, ColorScheme> = {
  professional: { primary: [13, 60, 97], secondary: [14, 165, 233], accent: [16, 185, 129], dark: [15, 23, 42], medium: [71, 85, 105], light: [203, 213, 225], bg: [248, 250, 252], white: [255, 255, 255] },
  'ultra-luxury': { primary: [29, 29, 31], secondary: [134, 134, 139], accent: [29, 29, 31], dark: [29, 29, 31], medium: [81, 81, 84], light: [210, 210, 215], bg: [245, 245, 247], white: [255, 255, 255] },
  stripe: { primary: [99, 91, 255], secondary: [10, 37, 64], accent: [0, 212, 182], dark: [10, 37, 64], medium: [66, 84, 102], light: [227, 232, 238], bg: [246, 249, 252], white: [255, 255, 255] },
  google: { primary: [26, 115, 232], secondary: [52, 168, 83], accent: [251, 188, 5], dark: [32, 33, 36], medium: [95, 99, 104], light: [218, 220, 224], bg: [248, 249, 250], white: [255, 255, 255] },
  microsoft: { primary: [0, 120, 212], secondary: [96, 94, 92], accent: [0, 120, 212], dark: [50, 49, 48], medium: [96, 94, 92], light: [225, 223, 221], bg: [243, 242, 241], white: [255, 255, 255] },
  salesforce: { primary: [0, 161, 224], secondary: [3, 45, 96], accent: [0, 161, 224], dark: [3, 45, 96], medium: [68, 68, 68], light: [221, 219, 218], bg: [243, 243, 243], white: [255, 255, 255] },
  shopify: { primary: [0, 128, 96], secondary: [0, 76, 63], accent: [149, 191, 71], dark: [33, 43, 54], medium: [69, 79, 91], light: [223, 227, 232], bg: [244, 246, 248], white: [255, 255, 255] },
  slack: { primary: [74, 21, 75], secondary: [54, 197, 240], accent: [46, 182, 125], dark: [29, 28, 29], medium: [74, 73, 74], light: [229, 220, 229], bg: [248, 246, 248], white: [255, 255, 255] },
  notion: { primary: [55, 53, 47], secondary: [120, 119, 116], accent: [55, 53, 47], dark: [55, 53, 47], medium: [90, 88, 82], light: [227, 226, 222], bg: [247, 246, 243], white: [255, 255, 255] },
  amazon: { primary: [35, 47, 62], secondary: [255, 153, 0], accent: [255, 153, 0], dark: [17, 24, 39], medium: [55, 65, 81], light: [209, 213, 219], bg: [243, 244, 246], white: [255, 255, 255] },
  financial: { primary: [30, 58, 95], secondary: [55, 65, 81], accent: [30, 58, 95], dark: [17, 24, 39], medium: [75, 85, 99], light: [209, 213, 219], bg: [249, 250, 251], white: [255, 255, 255], serif: true },
  'professional-services': { primary: [0, 33, 71], secondary: [98, 125, 152], accent: [0, 33, 71], dark: [0, 33, 71], medium: [51, 78, 104], light: [217, 226, 236], bg: [240, 244, 248], white: [255, 255, 255], serif: true },
  'creative-agency': { primary: [236, 0, 140], secondary: [17, 24, 39], accent: [236, 0, 140], dark: [17, 24, 39], medium: [75, 85, 99], light: [243, 232, 255], bg: [253, 242, 248], white: [255, 255, 255] },
  figma: { primary: [162, 89, 255], secondary: [26, 188, 254], accent: [10, 207, 131], dark: [30, 30, 30], medium: [75, 85, 99], light: [233, 229, 255], bg: [249, 248, 255], white: [255, 255, 255] },
  linear: { primary: [94, 106, 210], secondary: [100, 116, 139], accent: [94, 106, 210], dark: [15, 23, 42], medium: [71, 85, 105], light: [226, 232, 240], bg: [248, 250, 252], white: [255, 255, 255] },
  vercel: { primary: [0, 0, 0], secondary: [102, 102, 102], accent: [0, 0, 0], dark: [0, 0, 0], medium: [68, 68, 68], light: [234, 234, 234], bg: [250, 250, 250], white: [255, 255, 255] },
  'editorial-dark': { primary: [24, 24, 28], secondary: [249, 115, 22], accent: [99, 102, 241], dark: [15, 15, 18], medium: [113, 113, 122], light: [228, 228, 231], bg: [244, 244, 245], white: [255, 255, 255] },
  'pastel-lavender': { primary: [110, 116, 168], secondary: [165, 172, 214], accent: [110, 116, 168], dark: [17, 24, 39], medium: [75, 85, 99], light: [226, 230, 243], bg: [236, 239, 249], white: [255, 255, 255] },
  'pastel-sage': { primary: [91, 122, 99], secondary: [154, 180, 160], accent: [91, 122, 99], dark: [20, 32, 24], medium: [74, 93, 80], light: [224, 232, 226], bg: [232, 239, 233], white: [255, 255, 255] },
  'pastel-sand': { primary: [140, 114, 88], secondary: [194, 172, 148], accent: [140, 114, 88], dark: [31, 26, 21], medium: [92, 82, 72], light: [235, 226, 216], bg: [243, 236, 228], white: [255, 255, 255] },
  'pastel-rose': { primary: [155, 106, 117], secondary: [208, 168, 177], accent: [155, 106, 117], dark: [33, 21, 24], medium: [94, 73, 78], light: [237, 224, 228], bg: [244, 233, 236], white: [255, 255, 255] },
  'pastel-slate': { primary: [84, 110, 133], secondary: [152, 174, 194], accent: [84, 110, 133], dark: [16, 27, 38], medium: [71, 89, 107], light: [222, 230, 238], bg: [230, 236, 242], white: [255, 255, 255] },
};

const TYPE_LABELS: Record<string, string> = {
  sales: 'INVOICE',
  proforma: 'PROFORMA INVOICE',
  interim: 'INTERIM INVOICE',
  final: 'FINAL INVOICE',
  recurring: 'RECURRING INVOICE',
  'credit-note': 'CREDIT NOTE',
  'past-due': 'PAST DUE NOTICE',
  commercial: 'COMMERCIAL INVOICE',
  tax: 'TAX INVOICE',
  timesheet: 'TIMESHEET INVOICE',
  retainer: 'RETAINER INVOICE',
  expense: 'EXPENSE REPORT',
};

const HEADERS_BY_TYPE: Record<string, [string, string, string, string]> = {
  timesheet: ['Task / Description', 'Hours', 'Rate/Hr', 'Amount'],
  expense: ['Expense Item', 'Qty', 'Unit Cost', 'Amount'],
  commercial: ['Goods Description', 'Qty', 'Unit Value', 'Total'],
  tax: ['Taxable Item', 'Qty', 'Unit Price', 'Amount'],
  retainer: ['Retainer Scope', 'Qty / Hrs', 'Rate', 'Amount'],
};

export class PremiumPDFGenerator {
  private doc: jsPDF;
  private pageWidth: number;
  private pageHeight: number;
  private margin = 16;
  private colors: ColorScheme;

  constructor() {
    this.doc = new jsPDF('p', 'mm', 'a4');
    this.pageWidth = this.doc.internal.pageSize.getWidth();
    this.pageHeight = this.doc.internal.pageSize.getHeight();
    this.colors = THEME_SCHEMES.professional;
  }

  private hexToRgb(hex: string): RGB {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [15, 23, 42];
  }

  private resolveColors(theme?: string, custom?: InvoiceData['customColors']): ColorScheme {
    const tokenKey = (theme && theme in TEMPLATE_DESIGN_TOKENS ? theme : undefined) as InvoiceStyle | undefined;
    const token = tokenKey ? TEMPLATE_DESIGN_TOKENS[tokenKey] : undefined;
    const base: ColorScheme = token
      ? {
          primary: this.hexToRgb(token.accent),
          secondary: this.hexToRgb(token.textSecondary),
          accent: this.hexToRgb(token.accent),
          dark: token.isDark ? [15, 23, 42] : this.hexToRgb(token.textPrimary),
          medium: token.isDark ? [71, 85, 105] : this.hexToRgb(token.textSecondary),
          light: this.hexToRgb(token.divider.startsWith('#') ? token.divider : '#E2E8F0'),
          bg: token.isDark ? [248, 250, 252] : this.hexToRgb(token.outerBg.startsWith('#') ? token.outerBg : '#F8FAFC'),
          white: [255, 255, 255],
          serif: Boolean(token.isSerif || token.headerVariant === 'executive-serif'),
        }
      : THEME_SCHEMES[theme || 'ultra-luxury'] || THEME_SCHEMES['ultra-luxury'];

    if (!custom) return base;
    return {
      ...base,
      primary: this.hexToRgb(custom.primary),
      secondary: this.hexToRgb(custom.secondary),
      accent: this.hexToRgb(custom.accent),
      bg: custom.background ? this.hexToRgb(custom.background) : base.bg,
    };
  }

  private formatDateSafe(val?: string): string {
    if (!val) return '—';
    const d = new Date(val);
    return isNaN(d.getTime()) ? val : format(d, 'MMM dd, yyyy');
  }

  private safeCurrencySymbol(raw?: string): string {
    const c = raw || '$';
    // Built-in jsPDF Type1 fonts (Helvetica/Times) use WinAnsiEncoding and cannot render ₹
    return c.replace(/₹/g, 'INR ');
  }

  private drawLogo(logoUrl: string | undefined, x: number, y: number, maxW = 34, maxH = 14): boolean {
    if (!logoUrl || !logoUrl.startsWith('data:image')) return false;
    try {
      const imgFormat = logoUrl.includes('image/png')
        ? 'PNG'
        : logoUrl.includes('image/webp')
        ? 'WEBP'
        : 'JPEG';
      const props = this.doc.getImageProperties(logoUrl);
      const ratio = Math.min(maxW / props.width, maxH / props.height);
      this.doc.addImage(logoUrl, imgFormat, x, y, props.width * ratio, props.height * ratio);
      return true;
    } catch {
      return false;
    }
  }

  private renderSpecializedDetails(data: InvoiceData, startY: number): number {
    if (!data.invoiceType || data.invoiceType === 'sales') return startY;
    const c = data.clientCurrency || '$';
    const fields: Array<{ label: string; value?: string | number }> = [];

    if (data.invoiceType === 'proforma') {
      fields.push({ label: 'Validity', value: data.validityPeriod }, { label: 'Est. Delivery', value: data.estimatedDelivery });
    } else if (data.invoiceType === 'interim' || data.invoiceType === 'final') {
      fields.push({ label: 'Project', value: data.projectName }, { label: 'Milestone', value: data.milestoneDescription }, { label: 'Progress', value: data.percentComplete ? `${data.percentComplete}%` : undefined });
    } else if (data.invoiceType === 'recurring') {
      fields.push({ label: 'Billing Cycle', value: data.billingCycle }, { label: 'Next Billing', value: data.nextBillingDate });
    } else if (data.invoiceType === 'credit-note') {
      fields.push({ label: 'Original Inv #', value: data.originalInvoiceNumber }, { label: 'Credit Reason', value: data.creditReason });
    } else if (data.invoiceType === 'past-due') {
      fields.push({ label: 'Original Due', value: data.originalDueDate }, { label: 'Late Fee', value: data.lateFeeAmount ? `${c}${data.lateFeeAmount}` : undefined });
    } else if (data.invoiceType === 'commercial') {
      fields.push({ label: 'HS Code', value: data.hsCode }, { label: 'Origin', value: data.countryOfOrigin }, { label: 'Destination', value: data.destinationCountry }, { label: 'Incoterms', value: data.shippingTerms }, { label: 'Weight', value: data.totalWeight }, { label: 'Exp License', value: data.exportLicenseNumber });
    } else if (data.invoiceType === 'tax') {
      fields.push({ label: 'Seller Tax ID', value: data.sellerTaxId || data.companyGST }, { label: 'Buyer Tax ID', value: data.buyerTaxId || data.clientGST });
    } else if (data.invoiceType === 'timesheet') {
      fields.push({ label: 'Consultant', value: data.consultantName }, { label: 'Period', value: data.timesheetPeriodStart ? `${data.timesheetPeriodStart} to ${data.timesheetPeriodEnd || ''}` : undefined }, { label: 'Total Hours', value: data.totalHours }, { label: 'Hourly Rate', value: data.hourlyRate ? `${c}${data.hourlyRate}/hr` : undefined });
    } else if (data.invoiceType === 'retainer') {
      fields.push({ label: 'Retainer Amt', value: data.retainerAmount ? `${c}${data.retainerAmount}` : undefined }, { label: 'Period', value: data.retainerPeriodStart ? `${data.retainerPeriodStart} to ${data.retainerPeriodEnd || ''}` : undefined }, { label: 'Unused Hours', value: data.unusedHours }, { label: 'Terms', value: data.retainerTerms });
    } else if (data.invoiceType === 'expense') {
      fields.push({ label: 'Employee', value: data.employeeName }, { label: 'Employee ID', value: data.employeeId }, { label: 'Reimb. Method', value: data.reimbursementMethod }, { label: 'Approved By', value: data.approvedBy });
    }

    const visible = fields.filter((f) => f.value !== undefined && f.value !== '');
    if (visible.length === 0) return startY;

    const font = this.colors.serif ? 'times' : 'helvetica';
    const contentW = this.pageWidth - this.margin * 2;
    const rows = Math.ceil(visible.length / 2);
    const boxH = 12 + rows * 6;

    this.doc.setFillColor(...this.colors.bg);
    this.doc.setDrawColor(...this.colors.light);
    this.doc.roundedRect(this.margin, startY, contentW, boxH, 2, 2, 'FD');

    this.doc.setFont(font, 'bold');
    this.doc.setFontSize(8);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text(`${TYPE_LABELS[data.invoiceType] || 'INVOICE'} DETAILS`, this.margin + 4, startY + 6);

    let y = startY + 12;
    visible.forEach((f, idx) => {
      const x = idx % 2 === 0 ? this.margin + 4 : this.margin + contentW / 2 + 2;
      this.doc.setFont(font, 'bold');
      const label = `${f.label}:`;
      this.doc.setTextColor(...this.colors.medium);
      this.doc.text(label, x, y);
      const w = this.doc.getTextWidth(label);
      this.doc.setFont(font, 'normal');
      this.doc.setTextColor(...this.colors.dark);
      this.doc.text(String(f.value), x + Math.max(24, w + 3), y);
      if (idx % 2 === 1 || idx === visible.length - 1) y += 6;
    });

    return startY + boxH + 6;
  }

  generatePDF(invoiceData: InvoiceData): Uint8Array {
    this.doc = new jsPDF('p', 'mm', 'a4');
    this.colors = this.resolveColors(invoiceData.theme, invoiceData.customColors);

    const font = this.colors.serif ? 'times' : 'helvetica';
    const contentW = this.pageWidth - this.margin * 2;
    const currency = this.safeCurrencySymbol(invoiceData.clientCurrency);
    const typeLabel = invoiceData.invoiceTitle || TYPE_LABELS[invoiceData.invoiceType || 'sales'] || 'INVOICE';
    const isAmazon = invoiceData.theme === 'amazon';

    // Top Accent Strip
    this.doc.setFillColor(...this.colors.primary);
    this.doc.rect(0, 0, this.pageWidth, isAmazon ? 3 : 4, 'F');

    let y = 16;

    // Header: Logo / Brand Name + Invoice Label & Number
    const hasLogo = this.drawLogo(invoiceData.companyLogo, this.margin, y - 2);
    if (!hasLogo) {
      this.doc.setFont(font, 'bold');
      this.doc.setFontSize(isAmazon ? 16 : 18);
      this.doc.setTextColor(...this.colors.dark);
      this.doc.text(invoiceData.companyName || 'SmartInvoice', this.margin, y + 5);
    }

    this.doc.setFont(font, 'bold');
    this.doc.setFontSize(isAmazon ? 11 : 18);
    this.doc.setTextColor(...this.colors.primary);
    this.doc.text(isAmazon ? 'Tax Invoice / Bill of Supply / Cash Memo' : typeLabel, this.pageWidth - this.margin, y + 3, { align: 'right' });

    this.doc.setFont(font, 'normal');
    this.doc.setFontSize(9);
    this.doc.setTextColor(...this.colors.medium);
    this.doc.text(isAmazon ? '(Original for Recipient)' : `#${invoiceData.invoiceNumber || 'INV-0001'}`, this.pageWidth - this.margin, y + 9, { align: 'right' });

    if (invoiceData.invoiceStatus) {
      this.doc.setFont(font, 'bold');
      this.doc.setFontSize(7.5);
      this.doc.setTextColor(...this.colors.primary);
      this.doc.text(`STATUS: ${invoiceData.invoiceStatus}`, this.pageWidth - this.margin, y + 14, { align: 'right' });
    }

    y += 22;
    this.doc.setDrawColor(...this.colors.light);
    this.doc.setLineWidth(0.3);
    this.doc.line(this.margin, y, this.pageWidth - this.margin, y);
    y += 8;

    // 3-Column Metadata: FROM | BILL TO | DATES
    const col1 = this.margin;
    const col2 = this.margin + contentW * 0.36;
    const col3 = this.pageWidth - this.margin;

    this.doc.setFont(font, 'bold');
    this.doc.setFontSize(8);
    this.doc.setTextColor(...this.colors.medium);
    this.doc.text(isAmazon ? 'SOLD BY' : 'FROM', col1, y);
    this.doc.text('BILL TO', col2, y);
    this.doc.text('ISSUED / DUE', col3, y, { align: 'right' });

    y += 5;
    this.doc.setFont(font, 'bold');
    this.doc.setFontSize(9.5);
    this.doc.setTextColor(...this.colors.dark);
    this.doc.text(invoiceData.companyName || 'Your Business', col1, y);
    this.doc.text(invoiceData.clientName || 'Client', col2, y);
    this.doc.text(this.formatDateSafe(invoiceData.date), col3, y, { align: 'right' });

    this.doc.setFont(font, 'normal');
    this.doc.setFontSize(8.5);
    this.doc.setTextColor(...this.colors.medium);

    const fromLines = [invoiceData.companyEmail, invoiceData.companyAddress, invoiceData.companyPhone, invoiceData.companyGST ? `Tax/GST: ${invoiceData.companyGST}` : ''].filter(Boolean) as string[];
    const toLines = [invoiceData.clientCompany, invoiceData.clientEmail, invoiceData.clientAddress, invoiceData.clientGST ? `Tax/GST: ${invoiceData.clientGST}` : ''].filter(Boolean) as string[];

    const wrappedFrom = fromLines.flatMap((l) => this.doc.splitTextToSize(l, contentW * 0.33));
    const wrappedTo = toLines.flatMap((l) => this.doc.splitTextToSize(l, contentW * 0.33));

    wrappedFrom.forEach((line, i) => this.doc.text(line, col1, y + 5 + i * 4.2));
    wrappedTo.forEach((line, i) => this.doc.text(line, col2, y + 5 + i * 4.2));
    this.doc.text(`Due: ${this.formatDateSafe(invoiceData.dueDate)}`, col3, y + 5, { align: 'right' });
    if (isAmazon) {
      this.doc.text(`Inv: ${invoiceData.invoiceNumber || 'INV-0001'}`, col3, y + 10, { align: 'right' });
    }

    y += Math.max(wrappedFrom.length, wrappedTo.length, 2) * 4.2 + 12;

    // Phase 1 / Phase 2 Specialized Details Block
    y = this.renderSpecializedDetails(invoiceData, y);

    // Items Table
    const items: InvoiceItem[] = Array.isArray(invoiceData.items) ? invoiceData.items : [];
    const headers = HEADERS_BY_TYPE[invoiceData.invoiceType || 'sales'] || ['Description', 'Qty', 'Rate', 'Amount'];
    const colW = [contentW * 0.52, contentW * 0.12, contentW * 0.18, contentW * 0.18];

    const drawTableHeader = (headerY: number) => {
      this.doc.setFillColor(...this.colors.primary);
      this.doc.rect(this.margin, headerY, contentW, 9, 'F');
      this.doc.setFont(font, 'bold');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...this.colors.white);

      let cx = this.margin;
      headers.forEach((h, idx) => {
        const tx = idx === 0 ? cx + 3 : cx + colW[idx] - 3;
        this.doc.text(h, tx, headerY + 6, { align: idx === 0 ? 'left' : 'right' });
        cx += colW[idx];
      });
      return headerY + 9;
    };

    y = drawTableHeader(y);

    this.doc.setFont(font, 'normal');
    this.doc.setFontSize(9);

    items.forEach((item) => {
      const descLines = this.doc.splitTextToSize(item.description || 'Item', colW[0] - 6);
      const rowH = Math.max(9, descLines.length * 4.5 + 4);
      if (y + rowH > this.pageHeight - 45) {
        this.doc.addPage();
        y = drawTableHeader(18);
        this.doc.setFont(font, 'normal');
        this.doc.setFontSize(9);
      }

      this.doc.setTextColor(...this.colors.dark);
      this.doc.text(descLines, this.margin + 3, y + 5.5);

      const midY = y + rowH / 2 + 1.5;
      this.doc.setTextColor(...this.colors.medium);
      this.doc.text(String(item.quantity ?? 1), this.margin + colW[0] + colW[1] - 3, midY, { align: 'right' });
      this.doc.text(`${currency}${Number(item.rate || 0).toFixed(2)}`, this.margin + colW[0] + colW[1] + colW[2] - 3, midY, { align: 'right' });

      this.doc.setFont(font, 'bold');
      this.doc.setTextColor(...this.colors.dark);
      this.doc.text(`${currency}${Number(item.amount || 0).toFixed(2)}`, this.pageWidth - this.margin - 3, midY, { align: 'right' });
      this.doc.setFont(font, 'normal');

      this.doc.setDrawColor(...this.colors.light);
      this.doc.line(this.margin, y + rowH, this.pageWidth - this.margin, y + rowH);
      y += rowH;
    });

    y += 8;
    if (y + 42 > this.pageHeight - 18) {
      this.doc.addPage();
      y = 20;
    }

    // Totals Block (Flush Right)
    const totX = this.pageWidth - this.margin - 65;
    const valX = this.pageWidth - this.margin;

    const addTotalRow = (label: string, val: string, bold = false) => {
      this.doc.setFont(font, bold ? 'bold' : 'normal');
      this.doc.setFontSize(bold ? 11 : 9);
      this.doc.setTextColor(...(bold ? this.colors.primary : this.colors.medium));
      this.doc.text(label, totX, y);
      this.doc.setTextColor(...(bold ? this.colors.dark : this.colors.dark));
      this.doc.text(val, valX, y, { align: 'right' });
      y += bold ? 8 : 5.5;
    };

    addTotalRow('Subtotal', `${currency}${Number(invoiceData.subtotal || 0).toFixed(2)}`);
    if (invoiceData.discountAmount > 0) {
      addTotalRow(`Discount (${invoiceData.discountRate || 0}%)`, `-${currency}${Number(invoiceData.discountAmount).toFixed(2)}`);
    }
    if (invoiceData.taxAmount > 0) {
      addTotalRow(`Tax (${invoiceData.taxRate || 0}%)`, `${currency}${Number(invoiceData.taxAmount).toFixed(2)}`);
    }
    if (Number(invoiceData.shippingAmount) > 0) addTotalRow('Shipping', `${currency}${Number(invoiceData.shippingAmount).toFixed(2)}`);
    if (Number(invoiceData.withholdingAmount) > 0) addTotalRow(`Withholding (${invoiceData.withholdingRate || 0}%)`, `-${currency}${Number(invoiceData.withholdingAmount).toFixed(2)}`);
    this.doc.setDrawColor(...this.colors.light);
    this.doc.line(totX, y - 2, valX, y - 2);
    y += 3;
    addTotalRow('Total Due', `${currency}${Number(invoiceData.amount || 0).toFixed(2)}`, true);

    if (invoiceData.showSignature && invoiceData.signatureName) {
      if (y + 30 > this.pageHeight - 25) { this.doc.addPage(); y = this.margin; }
      y += 10;
      this.doc.setFont('times', 'italic');
      this.doc.setFontSize(20);
      this.doc.text(invoiceData.signatureName, valX, y, { align: 'right', maxWidth: 75 });
      y += 8;
      this.doc.setFont(font, 'normal');
      this.doc.setFontSize(8);
      this.doc.text('Authorized signature', valX, y, { align: 'right' });
      y += 8;
    }
    // Notes & Terms
    if (invoiceData.notes || invoiceData.terms) {
      y += 6;
      this.doc.setFont(font, 'bold');
      this.doc.setFontSize(8.5);
      this.doc.setTextColor(...this.colors.medium);
      if (invoiceData.notes) {
        this.doc.text('NOTES', this.margin, y);
        this.doc.setFont(font, 'normal');
        const noteLines = this.doc.splitTextToSize(invoiceData.notes, contentW);
        this.doc.text(noteLines, this.margin, y + 4.5);
        y += 6 + noteLines.length * 4;
      }
      if (invoiceData.terms) {
        this.doc.setFont(font, 'bold');
        this.doc.text('TERMS', this.margin, y);
        this.doc.setFont(font, 'normal');
        const termLines = this.doc.splitTextToSize(invoiceData.terms, contentW);
        this.doc.text(termLines, this.margin, y + 4.5);
      }
    }

    // Footer & Page Numbers
    const totalPages = this.doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      this.doc.setPage(p);
      this.doc.setFont(font, 'normal');
      this.doc.setFontSize(7.5);
      this.doc.setTextColor(...this.colors.medium);
      if (!invoiceData.whiteLabelMode) {
        this.doc.text('Generated with SmartInvoice', this.pageWidth / 2, this.pageHeight - 10, { align: 'center' });
      }
      if (totalPages > 1) {
        this.doc.text(`Page ${p} of ${totalPages}`, this.pageWidth - this.margin, this.pageHeight - 10, { align: 'right' });
      }
    }

    return new Uint8Array(this.doc.output('arraybuffer'));
  }
}
