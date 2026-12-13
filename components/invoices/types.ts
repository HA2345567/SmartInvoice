export interface InvoiceItem {
    description: string;
    qty: number;
    rate: number;
    amount: number;
}

export interface Address {
    name: string;
    company?: string;
    email?: string;
    address: string;
    city: string;
    logo?: string;
    phone?: string;
    gst?: string;
    logoUrl?: string;
}

export interface InvoiceData {
    invoiceNumber: string;
    issuedDate: string;
    dueDate: string;
    from: Address;
    to: Address;
    items: InvoiceItem[];
    subtotal: number;
    tax?: number;
    total: number;
    notes?: string;
    currencySymbol?: string;
    discount?: number;
    companyLogo?: string;
    whiteLabelMode?: boolean;

    // Specific fields
    proforma?: {
        validUntil: string;
        notForPayment: boolean;
    };
    interim?: {
        projectName: string;
        milestone: string;
        percentComplete: number;
        totalProject: number;
        invoicedToDate: number;
    };
    recurring?: {
        subscriptionPeriod: string;
        nextBillingDate: string;
        subscriptionDetails: string;
    };
}

export type InvoiceType =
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

export type InvoiceStyle =
    | 'ultra-luxury'
    | 'apple'
    | 'financial'
    | 'microsoft'
    | 'amazon'
    | 'aws'
    | 'oracle'
    | 'ibm'
    | 'adobe'
    | 'creative-agency'
    | 'professional-services'
    | 'stripe'
    | 'google'
    | 'salesforce'
    | 'shopify'
    | 'slack'
    | 'notion'
    | 'figma'
    | 'linear'
    | 'vercel'
    | 'editorial-dark'
    | 'swiss-editorial'
    | 'brutalist-mono'
    | 'bento-grid'
    | 'glass-dark'
    | 'nordic-minimal'
    | 'pastel-lavender'
    | 'pastel-sage'
    | 'pastel-sand'
    | 'pastel-rose'
    | 'pastel-slate';
