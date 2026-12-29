'use client';

import {invoiceAppearancePreset} from '@/lib/invoice-appearance';
import {invoiceHeaderCover} from '@/lib/invoice-header-cover';
import { Check } from 'lucide-react';

import { useState } from 'react';
import { INVOICE_DESIGNS } from './invoice-designs';


export function InvoiceTemplatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [group,setGroup]=useState('all');
  const [search,setSearch]=useState('');
  const designs=INVOICE_DESIGNS.filter(design=>(group==='all'||design.group===group)&&(design.name+' '+design.description).toLowerCase().includes(search.trim().toLowerCase()));
  return <div data-template-panel className="space-y-4">
    <p className="text-xs leading-5 text-zinc-400">Choose a design. For a black invoice, choose Midnight. Your invoice details and amounts stay in place.</p>
    <label className="invoice-design-search"><span className="sr-only">Search invoice templates</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search black, floral, classic…"/></label>
    <div role="group" aria-label="Template categories" className="invoice-design-categories">{[['all','All'],['company','Company inspired'],['modern','Modern'],['essential','Essentials']].map(([id,label])=><button key={id} type="button" aria-pressed={group===id} onClick={()=>setGroup(id)}>{label}</button>)}</div>
    <p className="text-[11px] leading-5 text-zinc-400">Company-inspired designs use your own business name and logo.</p>
    {!designs.length&&<p role="status" className="py-8 text-center text-xs text-zinc-400">No templates match. Try another name or category.</p>}
    <div className="grid grid-cols-2 gap-3">
      {designs.map(design => <button key={design.id} type="button" aria-pressed={value === design.id} onClick={() => onChange(design.id)} className="invoice-design-choice">
        <SharedDesignPreview design={design.id}/>
        <span className="mt-3 flex items-center justify-between text-xs font-semibold">{design.name}{value === design.id && <Check size={14}/>}</span>
        <span className="mt-1 block text-[10px] leading-4 text-zinc-400">{design.description}</span>
      </button>)}
    </div>
  </div>;
}


function SharedDesignPreview({design}:{design:string}) {
 const preset=invoiceAppearancePreset(design),cover=invoiceHeaderCover(preset),ink=preset.inkColor,dark=design==='midnight';
 const clip='invoice-cover-preview-'+design;
 return <svg viewBox="0 0 150 194" className="w-full rounded-md" aria-hidden="true">
  <defs><clipPath id={clip}><rect x={dark?0:10} y={dark?0:8} width={dark?150:130} height={dark?44:31} rx={dark?0:4}/></clipPath></defs>
  <rect width="150" height="194" fill={preset.paperColor}/>
  {cover&&<image href={cover} x={dark?0:10} y={dark?0:8} width={dark?150:130} height={dark?44:31} clipPath={'url(#'+clip+')'} preserveAspectRatio="xMidYMid slice"/>}
  {!dark&&<><rect x="10" y="48" width="7" height="7" rx="2" fill={ink}/><path d="M113 50h27" stroke={ink} strokeWidth="1" opacity=".65"/></>}
  <text x="10" y={dark?62:80} fill={ink} fontFamily="Arial" fontWeight="600" fontSize={dark?10:23}>INVOICE</text>
  {dark&&<path d="M10 68h28" stroke={ink} strokeWidth="1" opacity=".65"/>}
  <g transform={dark?'':'translate(0 13)'}>
   <text x="10" y="81" fill={ink} fontSize="3.5" opacity=".76">FROM</text><text x="65" y="81" fill={ink} fontSize="3.5" opacity=".76">BILL TO</text>
   <path d="M10 88h33M10 93h27M10 98h30M65 88h30M65 93h34M65 98h28M121 88h18M121 95h18" stroke={ink} opacity=".55" strokeWidth="1"/>
  </g>
  {[dark?116:124,dark?129:135,dark?142:146].map(y=><g key={y}><path d={'M10 '+y+'h130'} stroke={ink} opacity=".2" strokeWidth=".5"/><path d={'M10 '+(y+5)+'h50M94 '+(y+5)+'h8M122 '+(y+5)+'h18'} stroke={ink} opacity=".6" strokeWidth="1"/></g>)}
  <text x="10" y="163" fill={ink} fontSize="3.5" opacity=".76">PAYMENT DETAILS</text><path d="M10 168h48M10 173h36M102 160h38M102 166h38" stroke={ink} strokeWidth="1" opacity=".65"/>
  <path d="M10 180h130" stroke={ink} opacity=".2" strokeWidth=".5"/><text x="10" y="187" fill={ink} fontSize="3.5" opacity=".76">NOTES</text>
 </svg>;
}
