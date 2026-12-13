'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles, Check, Download } from 'lucide-react';
import { DESIGN_STYLES, StyleDefinition } from '@/components/invoices/config/styleConfig';
import InvoiceRenderer from '@/components/invoices/templates/InvoiceRenderer';
import { InvoiceData, InvoiceStyle } from '@/components/invoices/types';

const SAMPLE_INVOICE_DATA: InvoiceData = {
  invoiceNumber: 'INV-2026-042',
  issuedDate: '2026-12-07',
  dueDate: '2027-01-06',
  currencySymbol: '$',
  from: {
    name: 'Acme Studio Inc.',
    email: 'billing@acmestudio.io',
    address: '548 Market St, Suite 41200',
    city: 'San Francisco, CA 94104',
    phone: '+1 (415) 555-0192',
    gst: 'US-EIN-94-3829104',
  },
  to: {
    name: 'Elena Rostova',
    company: 'Northstar Labs',
    email: 'accounts@northstarlabs.com',
    address: '2200 Western Ave, Floor 8',
    city: 'Seattle, WA 98121',
  },
  items: [
    {
      description: 'Product Design System & Component Library',
      qty: 1,
      rate: 4800,
      amount: 4800,
    },
    {
      description: 'Enterprise API & Webhook Architecture',
      qty: 24,
      rate: 175,
      amount: 4200,
    },
    {
      description: 'Automated PDF & Tax Compliance Setup',
      qty: 1,
      rate: 1200,
      amount: 1200,
    },
  ],
  subtotal: 10200,
  tax: 918,
  discount: 0,
  total: 11118,
  notes: 'Thank you for your business. Wire & ACH details attached. Net 30 — Please reference INV-2026-042 on remittance.',
};

const CATEGORIES: Array<{ id: 'all' | StyleDefinition['category']; label: string }> = [
  { id: 'all', label: `All (${DESIGN_STYLES.length})` },
  { id: 'pastel', label: 'Pastel & Editorial' },
  { id: 'tech', label: 'Tech' },
  { id: 'finance', label: 'Finance' },
  { id: 'ecommerce', label: 'E-commerce' },
  { id: 'productivity', label: 'Productivity' },
  { id: 'creative', label: 'Creative' },
];

export default function TemplateShowcase() {
  const [activeCategory, setActiveCategory] = useState<'all' | StyleDefinition['category']>('all');
  const [selectedId, setSelectedId] = useState<InvoiceStyle>('ultra-luxury');

  const filteredStyles = useMemo(() => {
    if (activeCategory === 'all') return DESIGN_STYLES;
    return DESIGN_STYLES.filter((s) => s.category === activeCategory);
  }, [activeCategory]);

  const selectedStyle = useMemo(
    () => DESIGN_STYLES.find((s) => s.id === selectedId) || DESIGN_STYLES[0],
    [selectedId]
  );

  return (
    <section id="templates" className="py-20 px-6" style={{ background: '#121212' }}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest mb-4"
            style={{ background: 'rgba(30, 215, 96, 0.12)', color: '#1ed760', border: '1px solid rgba(30, 215, 96, 0.25)' }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {DESIGN_STYLES.length} Enterprise &amp; Editorial Designs
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white tracking-tight mb-4">
            Styled after the world&apos;s top companies
          </h2>
          <p className="text-sm sm:text-base" style={{ color: '#b3b3b3' }}>
            Switch live between Apple, Amazon, Microsoft, Google Cloud, Stripe, Figma, Linear, Vercel, Goldman Sachs, and more. Customize &amp; download PDFs free — no sign-up required.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-10">
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  const nextList =
                    cat.id === 'all'
                      ? DESIGN_STYLES
                      : DESIGN_STYLES.filter((s) => s.category === cat.id);
                  if (nextList.length > 0 && !nextList.some((s) => s.id === selectedId)) {
                    setSelectedId(nextList[0].id);
                  }
                }}
                className="px-4 py-1.5 rounded-full text-xs font-semibold transition-all"
                style={{
                  background: active ? '#1ed760' : '#181818',
                  color: active ? '#000000' : '#b3b3b3',
                  border: active ? '1px solid #1ed760' : '1px solid #2e2e2e',
                }}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Split Showcase */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Company Selector List */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 max-h-[640px] overflow-y-auto pr-1">
            {filteredStyles.map((style) => {
              const isSelected = style.id === selectedStyle.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setSelectedId(style.id)}
                  className="text-left p-4 rounded-xl transition-all flex items-start justify-between gap-3"
                  style={{
                    background: isSelected ? '#1f1f1f' : '#181818',
                    border: isSelected ? '1px solid #1ed760' : '1px solid #2a2a2a',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-sm text-white truncate">{style.name}</span>
                      <span
                        className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-semibold"
                        style={{ background: '#262626', color: '#b3b3b3' }}
                      >
                        {style.category}
                      </span>
                    </div>
                    <p className="text-xs line-clamp-2" style={{ color: '#9a9a9a' }}>
                      {style.description}
                    </p>
                  </div>
                  {isSelected && (
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                      style={{ background: '#1ed760', color: '#000000' }}
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Live A4 Preview */}
          <div className="lg:col-span-7 rounded-2xl p-4 sm:p-6" style={{ background: '#181818', border: '1px solid #2a2a2a' }}>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-4" style={{ borderBottom: '1px solid #2a2a2a' }}>
              <div>
                <div className="text-white font-bold text-base">{selectedStyle.name}</div>
                <div className="text-xs" style={{ color: '#b3b3b3' }}>
                  Live A4 invoice preview • Instant PDF download
                </div>
              </div>
              <Link
                href={`/dashboard/create?theme=${selectedStyle.id}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-transform hover:scale-[1.02]"
                style={{ background: '#1ed760', color: '#000000' }}
              >
                <Download className="w-3.5 h-3.5" />
                Use This Template
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="rounded-xl overflow-hidden bg-neutral-100 shadow-2xl border border-neutral-800 max-h-[580px] overflow-y-auto overflow-x-hidden">
              <div className="origin-top-left scale-[0.54] sm:scale-[0.70] md:scale-[0.76] w-[185%] sm:w-[143%] md:w-[131.5%] pointer-events-none">
                <InvoiceRenderer
                  type="sales"
                  style={selectedStyle.id}
                  data={SAMPLE_INVOICE_DATA}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
