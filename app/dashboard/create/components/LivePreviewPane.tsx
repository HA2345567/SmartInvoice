'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Download, Eye, Palette } from 'lucide-react';
import { DESIGN_STYLES } from '@/components/invoices/config/styleConfig';

const InvoiceRenderer = dynamic(
  () => import('@/components/invoices/templates/InvoiceRenderer'),
  {
    ssr: false,
    loading: () => (
      <div className="h-[520px] w-full bg-zinc-900/50 animate-pulse rounded-lg" />
    ),
  }
);

const QUICK_THEMES = [
  { id: 'apple', label: 'Apple' },
  { id: 'amazon', label: 'Amazon' },
  { id: 'aws', label: 'AWS' },
  { id: 'microsoft', label: 'Microsoft' },
  { id: 'oracle', label: 'Oracle' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'google', label: 'Google' },
  { id: 'vercel', label: 'Vercel' },
  { id: 'swiss-editorial', label: 'Swiss' },
  { id: 'brutalist-mono', label: 'Brutalist' },
  { id: 'glass-dark', label: 'Obsidian' },
  { id: 'pastel-lavender', label: 'Lavender' },
] as const;

interface LivePreviewPaneProps {
  invoiceData: any;
  setInvoiceData: React.Dispatch<React.SetStateAction<any>>;
  themeSchemes: Record<string, any>;
  totals: { subtotal: number; discountAmount: number; taxAmount: number; total: number };
  user: any;
  onDownloadPdf: () => void;
  onOpenTemplates: () => void;
  previewLoading: boolean;
}

export const LivePreviewPane = React.memo(({
  invoiceData,
  setInvoiceData,
  themeSchemes,
  totals,
  user,
  onDownloadPdf,
  onOpenTemplates,
  previewLoading,
}: LivePreviewPaneProps) => {
  const deferredInvoiceData = React.useDeferredValue(invoiceData);
  const deferredTotals = React.useDeferredValue(totals);
  const activeStyle = DESIGN_STYLES.find((s) => s.id === invoiceData.theme);
  const currency = invoiceData.clientCurrency || '$';

  const previewPayload = React.useMemo(() => ({
    ...deferredInvoiceData,
    subtotal: deferredTotals.subtotal,
    tax: deferredTotals.taxAmount,
    discount: deferredTotals.discountAmount,
    total: deferredTotals.total,
    companyName: deferredInvoiceData.companyName || user?.company || user?.name || 'Your Business Name',
    companyEmail: deferredInvoiceData.companyEmail || user?.email || '',
    companyAddress: deferredInvoiceData.companyAddress || user?.companyAddress || '',
    companyGST: deferredInvoiceData.companyGST || user?.companyGST || '',
    companyPhone: deferredInvoiceData.companyPhone || user?.companyPhone || '',
  }), [deferredInvoiceData, deferredTotals, user]);

  return (
    <div className="rounded-xl bg-dashboard-surface border border-zinc-800/80 overflow-hidden">
      {/* Studio Toolbar (macOS Window Chrome) */}
      <div className="px-4 py-3 border-b border-zinc-800/80 flex flex-wrap items-center justify-between gap-2 bg-[#16161A]">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 mr-1" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57] border border-black/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E] border border-black/20" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28C840] border border-black/20" />
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
            <Eye className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
            Live A4 Preview
          </span>
          <span className="text-[11px] text-zinc-500">•</span>
          <span className="text-[11px] font-medium text-zinc-400">
            {activeStyle?.name || invoiceData.theme}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-white tabular-nums px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">
            {currency}
            {totals.total.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenTemplates}
            className="h-7 px-2.5 text-[11px] border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 rounded-md"
          >
            <Palette className="w-3 h-3 mr-1" />
            All {DESIGN_STYLES.length}
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onDownloadPdf}
            disabled={previewLoading}
            className="h-7 px-2.5 text-[11px] bg-white text-zinc-950 hover:bg-zinc-200 rounded-md font-medium"
          >
            <Download className="w-3 h-3 mr-1" />
            {previewLoading ? 'Generating...' : 'PDF'}
          </Button>
        </div>
      </div>

      {/* Quick Theme Switcher Strip */}
      <div className="px-4 py-2 border-b border-zinc-800/70 bg-[#0C0C0E] flex items-center gap-1.5 overflow-x-auto">
        {QUICK_THEMES.map((t) => {
          const active = invoiceData.theme === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                setInvoiceData((prev: any) => ({
                  ...prev,
                  theme: t.id,
                  customColors: themeSchemes[t.id] || prev.customColors,
                }))
              }
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-white text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800/80'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Scaled A4 Canvas */}
      <div className="p-3 sm:p-4 bg-[#08090a] max-h-[720px] overflow-y-auto overflow-x-hidden">
        <div className="rounded-lg overflow-hidden shadow-2xl border border-zinc-800/80 bg-white">
          <div className="origin-top-left scale-[0.50] sm:scale-[0.65] xl:scale-[0.68] w-[200%] sm:w-[153.8%] xl:w-[147%] pointer-events-none">
            <InvoiceRenderer
              type={invoiceData.invoiceType}
              style={invoiceData.theme}
              data={previewPayload}
            />
          </div>
        </div>
      </div>
    </div>
  );
});

LivePreviewPane.displayName = 'LivePreviewPane';
