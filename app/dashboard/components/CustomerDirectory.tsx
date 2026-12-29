'use client';

import { useState } from 'react';
import { Edit, LayoutGrid, List, Search, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import type { Client } from '@/lib/types';

function customerCurrency(value?: string) {
  const code = (value || '').trim().toUpperCase();
  return /^[A-Z]{3}$/.test(code) ? code : 'USD';
}

function customerInitials(name?: string | null) {
  return (name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?';
}

export function CustomerDirectory({clients, onEdit, onDelete, onCreate}: {clients: Client[]; onEdit: (client: Client) => void; onDelete: (client: Client) => void; onCreate: () => void}) {
  const [query, setQuery] = useState('');
  const [view, setView] = useState('grid');
  const [filters, setFilters] = useState(false);
  const [currency, setCurrency] = useState('all');
  const visible = clients.filter(c => `${c.name || ''} ${c.email || ''} ${c.company || ''} ${c.gstNumber || ''}`.toLowerCase().includes(query.toLowerCase()) && (currency === 'all' || customerCurrency(c.currency) === currency));
  return <section className="reference-panel customer-directory">
    <div className="reference-collection-toolbar"><div><h2>All customers</h2><p>{visible.length} of {clients.length} shown</p></div><div className="reference-collection-controls"><div className="reference-view-switch">{[['grid',LayoutGrid],['list',List]].map(([mode,Icon]) => {const Glyph=Icon as typeof List;return <button key={String(mode)} aria-label={`${mode} customer view`} aria-pressed={view===mode} onClick={()=>setView(String(mode))}><Glyph size={15}/></button>;})}</div><button className="reference-filter" aria-expanded={filters} onClick={()=>setFilters(!filters)}><SlidersHorizontal size={14}/>Filters</button><label className="reference-search"><Search size={15}/><input aria-label="Search customers" placeholder="Search…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div></div>
    {filters && <label className="reference-filter-options">Currency<select value={currency} onChange={e=>setCurrency(e.target.value)}><option value="all">All currencies</option>{Array.from(new Set(clients.map(c=>c.currency || 'USD'))).sort().map(code=><option key={code}>{code}</option>)}</select></label>}
    <div className={`reference-customer-cards ${view==='list'?'reference-customer-list':''}`}>{visible.map(client=><article key={client.id} className="reference-customer-card"><div className="reference-customer-card-top"><span className="reference-avatar">{customerInitials(client.name)}</span><span className="reference-status">{client.isActive === false ? 'Inactive' : 'Active'}</span></div><button className="reference-customer-open" onClick={()=>onEdit(client)}><h3>{client.name}</h3><p>{client.email}</p></button><div className="reference-customer-card-bottom"><strong>{new Intl.NumberFormat('en-US',{style:'currency',currency:customerCurrency(client.currency),maximumFractionDigits:2}).format(client.totalPaid||0)}</strong><span>{client.totalInvoices||0} invoices</span></div><div className="reference-card-actions"><button title="Edit Client" aria-label={`Edit ${client.name}`} onClick={()=>onEdit(client)}><Edit size={14}/></button><button title="Delete Client" aria-label={`Delete ${client.name}`} onClick={()=>onDelete(client)}><Trash2 size={14}/></button></div></article>)}</div>
    {!visible.length && <div className="runey-empty"><span className="runey-empty-icon"><Users/></span><h2>{clients.length?'No matching customers':'No customers yet'}</h2><p>{clients.length?'Try a different search or currency.':'Add your first customer to start invoicing and tracking their activity.'}</p>{!clients.length&&<button className="runey-primary" onClick={onCreate}>New Customer</button>}</div>}
  </section>;
}
