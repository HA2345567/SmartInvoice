'use client';

import {
  FileText,
  FileCheck,
  TrendingUp,
  CheckCircle,
  RefreshCw,
  DollarSign,
  AlertTriangle,
  Globe,
  Receipt,
  Clock,
  Wallet,
  FileSpreadsheet,
  Check,
  type LucideIcon,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { MacIcon } from '@/components/ui/mac-icon';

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

type MacTint = 'blue' | 'indigo' | 'purple' | 'green' | 'amber' | 'slate';

interface InvoiceTypeOption {
  type: InvoiceType;
  label: string;
  icon: LucideIcon;
  tint: MacTint;
  description: string;
  bestFor: string[];
}

const invoiceTypes: InvoiceTypeOption[] = [
  {
    type: 'sales',
    label: 'Sales Invoice',
    icon: FileText,
    tint: 'blue',
    description: 'Standard invoice for completed sales, products, and services',
    bestFor: ['Product sales', 'Service delivery', 'One-time transactions'],
  },
  {
    type: 'proforma',
    label: 'Proforma Invoice',
    icon: FileCheck,
    tint: 'purple',
    description: 'Preliminary quote or estimate before final delivery',
    bestFor: ['Price estimates', 'International trade', 'Customs documentation'],
  },
  {
    type: 'interim',
    label: 'Interim Invoice',
    icon: TrendingUp,
    tint: 'amber',
    description: 'Progress billing for ongoing projects at key milestones',
    bestFor: ['Construction', 'Long-term projects', 'Milestone payments'],
  },
  {
    type: 'final',
    label: 'Final Invoice',
    icon: CheckCircle,
    tint: 'green',
    description: 'Final payment request upon complete project delivery',
    bestFor: ['Project completion', 'Contract closeout', 'Final deliverables'],
  },
  {
    type: 'recurring',
    label: 'Recurring Invoice',
    icon: RefreshCw,
    tint: 'indigo',
    description: 'Automated billing for subscriptions and retainer services',
    bestFor: ['SaaS subscriptions', 'Monthly retainers', 'Recurring services'],
  },
  {
    type: 'credit-note',
    label: 'Credit Note',
    icon: DollarSign,
    tint: 'slate',
    description: 'Issue refunds, price adjustments, or account credits',
    bestFor: ['Product returns', 'Billing corrections', 'Discounts'],
  },
  {
    type: 'past-due',
    label: 'Past Due Invoice',
    icon: AlertTriangle,
    tint: 'amber',
    description: 'Formatted payment demand notice for overdue balances',
    bestFor: ['Overdue payments', 'Late fee notices', 'Payment reminders'],
  },
  {
    type: 'commercial',
    label: 'Commercial Invoice',
    icon: Globe,
    tint: 'blue',
    description: 'Cross-border trade and international customs clearance',
    bestFor: ['Import/export', 'Customs clearance', 'Global shipping'],
  },
  {
    type: 'tax',
    label: 'Tax Invoice',
    icon: Receipt,
    tint: 'green',
    description: 'GST / VAT compliant invoice with statutory breakdowns',
    bestFor: ['VAT-registered businesses', 'Tax compliance', 'Audit reporting'],
  },
  {
    type: 'timesheet',
    label: 'Timesheet Invoice',
    icon: Clock,
    tint: 'purple',
    description: 'Detailed hourly billing with tracked time logs',
    bestFor: ['Consultants', 'Freelancers', 'Agencies & Lawyers'],
  },
  {
    type: 'retainer',
    label: 'Retainer Invoice',
    icon: Wallet,
    tint: 'indigo',
    description: 'Advance deposit billing for upcoming work hours',
    bestFor: ['Law firms', 'Agencies', 'Prepaid service retainers'],
  },
  {
    type: 'expense',
    label: 'Expense Report',
    icon: FileSpreadsheet,
    tint: 'slate',
    description: 'Reimbursement invoice for out-of-pocket business costs',
    bestFor: ['Employee claims', 'Travel expenses', 'Vendor costs'],
  },
];

interface InvoiceTypeSelectorProps {
  selected: InvoiceType;
  onChange: (type: InvoiceType) => void;
}

export function InvoiceTypeSelector({ selected, onChange }: InvoiceTypeSelectorProps) {
  const selectedOption = invoiceTypes.find((t) => t.type === selected) || invoiceTypes[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-zinc-800/80 pb-4">
        <div>
          <h3 className="text-base font-semibold text-white tracking-tight">Select Document Format</h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Choose a tailored document schema designed for your billing workflow
          </p>
        </div>
        <Badge className="bg-zinc-900 text-zinc-200 border border-zinc-800 px-3 py-1 text-xs font-medium rounded-lg">
          {selectedOption.label} Selected
        </Badge>
      </div>

      {/* 12 Invoice Types Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {invoiceTypes.map((invoiceType) => {
          const isSelected = selected === invoiceType.type;

          return (
            <button
              type="button"
              key={invoiceType.type}
              onClick={() => onChange(invoiceType.type)}
              className={`group text-left rounded-xl p-4 border transition-all ${
                isSelected
                  ? 'bg-zinc-900/90 border-white ring-1 ring-white/20'
                  : 'bg-zinc-900/40 border-zinc-800/80 hover:border-zinc-700 hover:bg-zinc-900/70'
              }`}
            >
              <div className="flex items-start justify-between mb-3.5">
                <MacIcon icon={invoiceType.icon} tint={invoiceType.tint} size="md" />
                {isSelected ? (
                  <span className="w-5 h-5 rounded-full bg-white text-zinc-950 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                  </span>
                ) : (
                  <span className="w-5 h-5 rounded-full border border-zinc-700 group-hover:border-zinc-500 transition-colors" />
                )}
              </div>

              <h4 className="font-semibold text-white text-sm mb-1">{invoiceType.label}</h4>
              <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed mb-3">
                {invoiceType.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {invoiceType.bestFor.slice(0, 2).map((use, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-zinc-950/80 text-zinc-400 border border-zinc-800"
                  >
                    {use}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Preset Summary */}
      {selectedOption && (
        <div className="rounded-xl p-5 border border-zinc-800/80 bg-zinc-900/50">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            <MacIcon icon={selectedOption.icon} tint={selectedOption.tint} size="lg" />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="text-sm font-semibold text-white">
                  {selectedOption.label} Configuration
                </h4>
                <Badge className="bg-zinc-800 text-zinc-200 border-0 text-[10px] font-medium">
                  Active Preset
                </Badge>
              </div>
              <p className="text-xs text-zinc-400 mb-3">{selectedOption.description}</p>
              <div className="flex flex-wrap gap-2">
                {selectedOption.bestFor.map((use, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-medium px-2.5 py-1 rounded-lg bg-zinc-950/70 text-zinc-300 border border-zinc-800 flex items-center gap-1.5"
                  >
                    <Check className="w-3 h-3 text-zinc-400" strokeWidth={2} />
                    {use}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
