'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { useWorkspaceCollection } from '@/hooks/useWorkspaceCollection';
import { documentMoney } from '@/lib/document-currency';
import { invoiceCatalogItem } from '@/lib/invoice-catalog-item';

type Props = { data: any; set: (key: string, value: any) => void; onClose: () => void; userId?: string };
type Product = { id: string; name: string; details?: string; quantity: number; price: number; archived?: boolean };

export function InvoiceCatalogPicker(props: Props) {
  const [attempt, setAttempt] = useState(0);
  return props.userId ? <SavedProducts key={attempt} {...props} onRetry={() => setAttempt(value => value + 1)} /> : <p className="invoice-catalog-message">Sign in to use saved products. You can still add line items directly on your invoice.</p>;
}

function SavedProducts({ data, set, onClose, onRetry }: Props & { onRetry: () => void }) {
  const { items, loading, error } = useWorkspaceCollection<Product>('products');
  const [query, setQuery] = useState(''), [selectionError, setSelectionError] = useState('');
  const visible = items.filter(item => !item.archived && `${item.name} ${item.details || ''}`.toLowerCase().includes(query.toLowerCase()));
  function add(product: Product) {
    try {
      const item = invoiceCatalogItem(product, crypto.randomUUID());
      const current = data.items || [];
      const blank = current.length === 1 && !current[0].description?.trim() && !Number(current[0].rate);
      if (!blank && current.length >= 100) { setSelectionError('An invoice can contain at most 100 line items. Remove an item before adding another.'); return; }
      set('items', blank ? [item] : [...current, item]);
      onClose();
    } catch {
      setSelectionError('This product has invalid quantities or prices. Edit it in your catalog before adding it.');
    }
  }
  return <section className="invoice-catalog-picker">
    <label className="invoice-catalog-search"><Search size={15} aria-hidden="true" /><input aria-label="Search catalog products" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products or services" /></label>
    {loading && <p role="status" className="invoice-catalog-message">Loading your catalog…</p>}
    {(error || selectionError) && <p role="alert" className="invoice-catalog-error">{error || selectionError}</p>}
    {error && <button type="button" className="customize-reset" onClick={onRetry}>Try again</button>}
    {!loading && !error && !visible.length && <p className="invoice-catalog-message">{query ? 'No matching products.' : 'Your catalog is empty. Save products to reuse them here.'}</p>}
    {visible.map(item => <button key={item.id} type="button" className="invoice-catalog-product" onClick={() => add(item)} aria-label={`Add ${item.name} to invoice`}><span><strong>{item.name}</strong>{item.details && <small>{item.details}</small>}<small>{item.quantity} × {documentMoney(item.price, data.clientCurrency)}</small></span><Plus size={16} aria-hidden="true" /></button>)}
    <p className="invoice-catalog-message">Prices use your invoice currency.</p>
    <Link href="/dashboard/products" target="_blank" rel="noreferrer" className="invoice-catalog-manage">Manage catalog ↗</Link>
  </section>;
}
