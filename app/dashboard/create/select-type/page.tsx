'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { InvoiceTypeSelector, InvoiceType } from '@/components/invoices/InvoiceTypeSelector';
import { Button } from '@/components/ui/button';
import { MacIcon } from '@/components/ui/mac-icon';
import { ArrowLeft, ArrowRight, Sparkles, ShieldCheck, Zap, Layers, CheckCircle2 } from 'lucide-react';

export default function SelectInvoiceTypePage() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<InvoiceType>('sales');

  const handleContinue = () => {
    sessionStorage.setItem('invoiceType', selectedType);
    router.push('/dashboard/create');
  };

  return (
    <div className="workspace-page min-w-0 text-white">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between pt-1">
          <Link
            href="/dashboard/create"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors bg-dashboard-surface hover:bg-zinc-900 text-zinc-300 hover:text-white border border-zinc-800"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Back to Invoice Studio</span>
          </Link>
          <span className="text-xs font-medium text-zinc-500 uppercase tracking-wider hidden sm:inline-block">
            Step 1 of 3
          </span>
        </div>

        {/* Header */}
        <div className="text-center space-y-3 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-dashboard-surface border border-zinc-800 text-zinc-300 text-[11px] font-medium">
            <Sparkles className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
            <span>Smart Format Engine</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white">
            Choose Document Format
          </h1>

          <p className="text-zinc-400 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed">
            Select the billing schema tailored to your workflow. Taxes, line-item columns, and compliance fields adapt automatically.
          </p>

          {/* Clean 3-Step Indicator */}
          <div className="flex items-center justify-center gap-2 sm:gap-3 pt-2">
            <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-700 px-3.5 py-1.5 rounded-lg">
              <span className="w-4 h-4 rounded-full bg-white text-zinc-950 text-[10px] font-bold flex items-center justify-center">
                1
              </span>
              <span className="text-xs font-medium text-white">Select Format</span>
            </div>

            <div className="w-6 h-px bg-zinc-800" />

            <div className="flex items-center gap-2 bg-dashboard-surface border border-zinc-800/80 px-3 py-1.5 rounded-lg text-zinc-500">
              <span className="w-4 h-4 rounded-full bg-zinc-800 text-zinc-400 text-[10px] font-semibold flex items-center justify-center">
                2
              </span>
              <span className="text-xs">Fill Details</span>
            </div>

            <div className="w-6 h-px bg-zinc-800" />

            <div className="flex items-center gap-2 bg-dashboard-surface border border-zinc-800/80 px-3 py-1.5 rounded-lg text-zinc-500">
              <span className="w-4 h-4 rounded-full bg-zinc-800 text-zinc-400 text-[10px] font-semibold flex items-center justify-center">
                3
              </span>
              <span className="text-xs">Export PDF</span>
            </div>
          </div>
        </div>

        {/* Main Content Selector Card */}
        <div className="rounded-lg border border-zinc-800/80 bg-dashboard-surface p-5 md:p-7">
          <InvoiceTypeSelector selected={selectedType} onChange={setSelectedType} />

          {/* Action Footer */}
          <div className="mt-8 pt-5 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-zinc-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-zinc-400 flex-shrink-0" strokeWidth={1.75} />
              <span>You can switch document formats anytime inside the studio</span>
            </div>

            <Button
              onClick={handleContinue}
              className="w-full sm:w-auto bg-white text-zinc-950 hover:bg-zinc-200 font-medium px-6 h-10 text-xs sm:text-sm rounded-lg"
            >
              <span>Continue with Selection</span>
              <ArrowRight className="w-4 h-4 ml-2" strokeWidth={2} />
            </Button>
          </div>
        </div>

        {/* Platform Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pb-10">
          <div className="rounded-xl border border-zinc-800/80 bg-dashboard-surface p-4 flex items-start gap-3.5">
            <MacIcon icon={Layers} tint="blue" size="md" />
            <div>
              <h4 className="text-sm font-semibold text-white mb-0.5">12 Specialized Schemas</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Tailored fields for Sales, Proforma, Retainers, Timesheets, Taxes, and Expense claims.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-dashboard-surface p-4 flex items-start gap-3.5">
            <MacIcon icon={Zap} tint="amber" size="md" />
            <div>
              <h4 className="text-sm font-semibold text-white mb-0.5">AI Smart Line Items</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Autocomplete descriptions and AI-enhanced notes &amp; terms built directly into the editor.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800/80 bg-dashboard-surface p-4 flex items-start gap-3.5">
            <MacIcon icon={ShieldCheck} tint="green" size="md" />
            <div>
              <h4 className="text-sm font-semibold text-white mb-0.5">Global Tax Compliance</h4>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Formatted for international GST/VAT compliance, Incoterms, and multi-page PDF exports.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
