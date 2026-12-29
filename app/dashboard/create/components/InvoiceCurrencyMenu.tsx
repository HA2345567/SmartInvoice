'use client';

import {
  Check,
  ChevronDown,
  DollarSign,
  Euro,
  IndianRupee,
  JapaneseYen,
  PoundSterling,
  type LucideIcon,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export interface CurrencyOption {
  code: string;
  symbol: string;
  name: string;
  icon?: LucideIcon;
  badgeClass: string;
}

export const CURRENCY_OPTIONS: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'US Dollar', icon: DollarSign, badgeClass: 'currency-usd' },
  { code: 'EUR', symbol: '€', name: 'Euro', icon: Euro, badgeClass: 'currency-eur' },
  { code: 'GBP', symbol: '£', name: 'British Pound', icon: PoundSterling, badgeClass: 'currency-gbp' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', icon: IndianRupee, badgeClass: 'currency-inr' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', badgeClass: 'currency-cad' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', badgeClass: 'currency-aud' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', icon: JapaneseYen, badgeClass: 'currency-jpy' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', badgeClass: 'currency-sgd' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham', badgeClass: 'currency-aed' },
  { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc', badgeClass: 'currency-chf' },
];

const SYMBOL_MAP: Record<string, string> = {
  $: 'USD',
  '€': 'EUR',
  '£': 'GBP',
  '₹': 'INR',
  '¥': 'JPY',
  C$: 'CAD',
  A$: 'AUD',
  S$: 'SGD',
};

function normalizeCurrencyCode(raw?: string | null): string {
  const value = (raw || 'USD').trim();
  if (CURRENCY_OPTIONS.some((c) => c.code === value)) return value;
  return SYMBOL_MAP[value] || 'USD';
}

function CurrencyBadge({ currency }: { currency: CurrencyOption }) {
  const Icon = currency.icon;
  return (
    <span className={`invoice-currency-badge ${currency.badgeClass}`} aria-hidden="true">
      {Icon ? <Icon size={12} strokeWidth={2.2} /> : currency.symbol}
    </span>
  );
}

export function InvoiceCurrencyMenu({
  value,
  onChange,
}: {
  value?: string;
  onChange: (code: string) => void;
}) {
  const code = normalizeCurrencyCode(value);
  const current = CURRENCY_OPTIONS.find((c) => c.code === code) || CURRENCY_OPTIONS[0];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          data-pdf-hide
          aria-label="Invoice currency"
          className="invoice-payment-trigger invoice-currency-trigger"
        >
          <CurrencyBadge currency={current} />
          <span className="font-medium">{current.code}</span>
          <ChevronDown size={12} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        side="bottom"
        sideOffset={8}
        avoidCollisions
        collisionPadding={{ top: 76, right: 12, bottom: 16, left: 12 }}
        sticky="always"
        className="invoice-payment-glass invoice-currency-glass"
      >
        {CURRENCY_OPTIONS.map((currency) => (
          <DropdownMenuItem
            key={currency.code}
            onSelect={() => onChange(currency.code)}
            className="invoice-payment-option"
            data-selected={currency.code === current.code}
          >
            <CurrencyBadge currency={currency} />
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <strong className="text-[12px] font-semibold text-white">{currency.code}</strong>
              <span className="truncate text-[11px] text-zinc-400">{currency.name}</span>
            </span>
            {currency.code === current.code && (
              <Check size={13} strokeWidth={2.2} aria-hidden="true" className="text-emerald-400" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
