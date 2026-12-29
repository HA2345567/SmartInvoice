'use client';

import { useState, type ReactNode } from 'react';
import { Folder, PanelLeftClose, PanelLeftOpen, Plus } from 'lucide-react';

type Item = {id: string; name: string; initial?: string};
export function ResourceWorkspace({title, items, onCreate, onOpen, children}: {
  title: string; items: Item[]; onCreate: () => void; onOpen: (id: string) => void; children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(true);
  return <div className={`resource-workspace ${expanded ? '' : 'resource-workspace-collapsed'}`}>
    <aside className="resource-sidebar" aria-label={`${title} navigation`}>
      <div className="resource-sidebar-heading"><div><h2>{title}</h2><p>{items.length} {title.toLowerCase()}</p></div><button onClick={onCreate} aria-label={`Create ${title.toLowerCase().replace(/s$/, '')}`}><Plus size={18}/></button></div>
      <button className="resource-sidebar-all" onClick={() => document.querySelector('main h1')?.scrollIntoView({block:'start',behavior:'smooth'})}><Folder size={16}/>All {title.toLowerCase()}<span>{items.length}</span></button>
      <div className="resource-sidebar-items">{items.map(item => <button key={item.id} onClick={() => onOpen(item.id)}><span className="resource-initial">{item.initial || item.name.slice(0,1).toUpperCase() || '•'}</span><span>{item.name || 'Untitled'}</span></button>)}</div>
      {!items.length && <button className="resource-sidebar-create" onClick={onCreate}><Plus size={18}/>Create first {title.toLowerCase().replace(/s$/, '')}</button>}
    </aside>
    <div className="resource-main"><button className="resource-toggle" onClick={() => setExpanded(!expanded)} aria-label={expanded ? `Collapse ${title.toLowerCase()} panel` : `Expand ${title.toLowerCase()} panel`} aria-expanded={expanded}>{expanded ? <PanelLeftClose size={16}/> : <PanelLeftOpen size={16}/>}</button>{children}</div>
  </div>;
}
