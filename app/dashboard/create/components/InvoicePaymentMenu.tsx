'use client';

import { Banknote, Bitcoin, Check, ChevronDown, CreditCard, FileText, Landmark, Wallet } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

const methods = [
  { name: 'Bank Transfer', icon: Landmark, tint: 'payment-icon-bank' },
  { name: 'Stripe', icon: Wallet, mark: 'stripe' },
  { name: 'Credit Card', icon: CreditCard, tint: 'payment-icon-card' },
  { name: 'PayPal', icon: Wallet, mark: 'paypal' },
  { name: 'Cash', icon: Banknote, tint: 'payment-icon-cash' },
  { name: 'Check', icon: FileText, tint: 'payment-icon-check' },
  { name: 'Cryptocurrency', icon: Bitcoin, mark: 'bitcoin' },
  { name: 'Wise', icon: Wallet, mark: 'wise' },
  { name: 'Revolut', icon: Wallet, mark: 'revolut' },
];

function PaymentMark({ method }: { method: typeof methods[number] }) {
  const Icon = method.icon;
  return <span className={`invoice-payment-mark ${method.mark ? `payment-brand-${method.mark}` : method.tint || ''}`} aria-hidden="true">
    {method.mark ? <img src={`/payment-marks/${method.mark}.svg`} alt="" width={19} height={19} /> : <Icon size={14} strokeWidth={1.9} />}
  </span>;
}

export function InvoicePaymentMenu({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const current = methods.find(method => method.name === value) || { name: value, icon: Landmark, tint: 'payment-icon-bank' };
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <button type="button" aria-label="Payment method" className="invoice-payment-trigger">
        <PaymentMark method={current} /><span>{value}</span><ChevronDown size={12} />
      </button>
    </DropdownMenuTrigger>
    <DropdownMenuContent
      align="start" side="bottom" sideOffset={8} avoidCollisions
      collisionPadding={{ top: 76, right: 12, bottom: 16, left: 12 }}
      sticky="always" className="invoice-payment-glass"
    >
      {methods.map(method => <DropdownMenuItem
        key={method.name} onSelect={() => onChange(method.name)}
        className="invoice-payment-option" data-selected={value === method.name}
      >
        <PaymentMark method={method} /><span className="flex-1">{method.name}</span>
        {value === method.name && <Check size={13} strokeWidth={2} aria-hidden="true" />}
      </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>;
}
