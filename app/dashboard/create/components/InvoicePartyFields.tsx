'use client';
import {InvoiceTextarea} from './InvoiceTextarea';

import { CalendarDays, Plus, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type ExtraField = { id: string; label: string; value: string };
type Props = {
  side: 'company' | 'client';
  data: Record<string, any>;
  set: (key: string, value: any) => void;
  name: React.ReactNode;
  defaultEmail?: string;
};

export function InvoicePartyFields({ side, data, set, name, defaultEmail = '' }: Props) {
  const business = side === 'company';
  const prefix = business ? 'Business' : 'Client';
  const extraKey = `${side}ExtraFields`;
  const extras: ExtraField[] = data[extraKey] || [];
  const updateExtra = (id: string, key: 'label' | 'value', value: string) =>
    set(extraKey, extras.map(field => field.id === id ? { ...field, [key]: value } : field));

  return <section className="invoice-party-column">
    <p className="invoice-section-label">{business ? 'From' : 'Bill to'}</p>
    {name}
    <input aria-label={`${prefix} email`} type="email" value={data[`${side}Email`] ?? defaultEmail} onChange={e => set(`${side}Email`, e.target.value)} placeholder={business ? 'email@company.com' : 'client@email.com'} />
    {!business && data.clientCompany && <input aria-label="Client company" value={data.clientCompany} onChange={e => set('clientCompany', e.target.value)} />}
    <InvoiceTextarea aria-label={`${prefix} address`} value={data[`${side}Address`] || ''} onChange={e => set(`${side}Address`, e.target.value)} placeholder={`${business ? 'Street address' : 'Client address'}\nCity, State, ZIP`} rows={2} />
    <input aria-label={`${prefix} phone`} value={data[`${side}Phone`] || ''} onChange={e => set(`${side}Phone`, e.target.value)} placeholder={business ? 'Phone' : 'Phone number'} />
    <input aria-label={`${prefix} website`} value={data[`${side}Website`] || ''} onChange={e => set(`${side}Website`, e.target.value)} placeholder="Website" />
    <input aria-label={`${prefix} tax ID`} value={data[`${side}GST`] || ''} onChange={e => set(`${side}GST`, e.target.value)} placeholder="Tax ID / VAT" />
    {extras.map(field => <div key={field.id} className="invoice-extra-field">
      <input aria-label={`${prefix} additional field label`} value={field.label} onChange={e => updateExtra(field.id, 'label', e.target.value)} placeholder="Field name" />
      <input aria-label={`${prefix} ${field.label || 'additional field'} value`} value={field.value} onChange={e => updateExtra(field.id, 'value', e.target.value)} placeholder="Value" />
      <button type="button" aria-label={`Remove ${prefix.toLowerCase()} ${field.label || 'field'}`} onClick={() => set(extraKey, extras.filter(item => item.id !== field.id))}><X size={12} /></button>
    </div>)}
    <DropdownMenu><DropdownMenuTrigger asChild><button type="button" className="invoice-add-field"><Plus size={12} />Add field</button></DropdownMenuTrigger><DropdownMenuContent align="start" className="border-zinc-200 bg-white text-zinc-800">
      <DropdownMenuItem onSelect={() => set(extraKey, [...extras, { id: crypto.randomUUID(), label: '', value: '' }])}>Additional field</DropdownMenuItem>
      {!business && !data.clientCompany && <DropdownMenuItem onSelect={() => set(extraKey, [...extras, { id: crypto.randomUUID(), label: 'Company', value: '' }])}>Company</DropdownMenuItem>}
    </DropdownMenuContent></DropdownMenu>
  </section>;
}

export function InvoiceDateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00`) : null;
  const formatted = date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Choose date';
  return <label className="invoice-date-field"><span className="invoice-section-label">{label}</span><span className="invoice-date-value"><CalendarDays size={14} /><span>{formatted}</span><input aria-label={label} type="date" value={value} onClick={e => { try { e.currentTarget.showPicker?.(); } catch { /* Native date input remains keyboard accessible. */ } }} onChange={e => onChange(e.target.value)} /></span></label>;
}
