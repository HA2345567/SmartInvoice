'use client';

import { Check } from 'lucide-react';

import { useState } from 'react';
import { INVOICE_DESIGNS, COMPANY_DESIGNS, type InvoiceDesign } from './invoice-designs';


export function InvoiceTemplatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [group,setGroup]=useState('all');
  const [search,setSearch]=useState('');
  const designs=INVOICE_DESIGNS.filter(design=>(group==='all'||design.group===group)&&(design.name+' '+design.description).toLowerCase().includes(search.trim().toLowerCase()));
  return <div data-template-panel className="space-y-4">
    <p className="text-xs leading-5 text-zinc-400">Choose a design. Your invoice details and amounts stay in place.</p>
    <label className="invoice-design-search"><span className="sr-only">Search invoice templates</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search floral, minimal, classic…"/></label>
    <div role="group" aria-label="Template categories" className="invoice-design-categories">{[['all','All'],['company','Company inspired'],['modern','Modern'],['essential','Essentials']].map(([id,label])=><button key={id} type="button" aria-pressed={group===id} onClick={()=>setGroup(id)}>{label}</button>)}</div>
    <p className="text-[11px] leading-5 text-zinc-400">Company-inspired designs use your own business name and logo.</p>
    {!designs.length&&<p role="status" className="py-8 text-center text-xs text-zinc-400">No templates match. Try another name or category.</p>}
    <div className="grid grid-cols-2 gap-3">
      {designs.map(design => <button key={design.id} type="button" aria-pressed={value === design.id} onClick={() => onChange(design.id)} className="invoice-design-choice">
        {COMPANY_DESIGNS.some(preset=>preset.id===design.id) ? <CompanyDesignPreview design={design}/> : ['floral','landscape','meadow','midnight','editorial'].includes(design.id) ? <ModernDesignPreview design={design.id}/> : <svg viewBox="0 0 150 194" className="w-full rounded-md bg-white" aria-hidden="true">
          {design.id === 'classic' && <rect x="7" y="7" width="136" height="180" fill="none" stroke="#222" strokeWidth=".6" />}
          <text x="17" y="29" fill="#111" fontFamily="Arial" fontWeight="700" fontSize="10">INVOICE</text>
          {[37,41,45].map(y => <path key={y} d={`M17 ${y}h${y === 37 ? 30 : 40}`} stroke="#9ca3af" strokeWidth="1.4" />)}
          <text x="17" y="64" fill="#555" fontSize="3.8">BILL TO</text>
          {[70,74,78].map(y => <path key={y} d={`M17 ${y}h32`} stroke="#a1a1aa" strokeWidth="1.2" />)}
          {[64,70,76].map(y => <path key={y} d={`M100 ${y}h32`} stroke="#a1a1aa" strokeWidth="1.2" />)}
          <path d="M17 87h115" stroke="#222" strokeWidth=".5" />
          <path d="M17 96h115" stroke="#f0f1f3" strokeWidth="10" />
          <text x="19" y="97" fill="#222" fontSize="3.5">ITEM</text><text x="80" y="97" fill="#222" fontSize="3.5">QTY</text><text x="115" y="97" fill="#222" fontSize="3.5">TOTAL</text>
          {[109,123,137].map(y => <g key={y}><path d={`M19 ${y}h45M80 ${y}h4M115 ${y}h16`} stroke="#a1a1aa" strokeWidth="1.3"/><path d={`M17 ${y+7}h115`} stroke="#ddd" strokeWidth=".4"/></g>)}
          <path d="M91 153h41M91 160h41" stroke="#a1a1aa" strokeWidth="1.3"/><path d="M91 166h41" stroke="#111" strokeWidth="1"/>
          <text x="17" y="176" fill="#555" fontSize="3.5">NOTES</text>
        </svg>}
        <span className="mt-3 flex items-center justify-between text-xs font-semibold">{design.name}{value === design.id && <Check size={14}/>}</span>
        <span className="mt-1 block text-[10px] leading-4 text-zinc-400">{design.description}</span>
      </button>)}
    </div>
  </div>;
}

function ModernDesignPreview({design}:{design:string}) {
 const dark=design==='midnight', editorial=design==='editorial';
 const ink=dark?'#ffffff':'#111111';
 return <svg viewBox="0 0 150 194" className="w-full rounded-md" aria-hidden="true">
   <rect width="150" height="194" fill={dark?'#000':editorial?'#e3e3e3':'#fff'}/>
   {!editorial&&<image href={dark?'/invoice-covers/midnight-ribbon.svg':design==='floral'?'/landing/backgrounds/hero-floral.webp':design==='meadow'?'/invoice-covers/meadow.webp':'/invoice-covers/landscape.svg'} x={dark?0:8} y={dark?0:8} width={dark?150:134} height={dark?51:32} preserveAspectRatio="xMidYMid slice"/>}
   {editorial&&<><path d="M10 10h130M10 48h130" stroke="#888" strokeWidth=".5"/><text x="10" y="22" fill="#111" fontSize="4">INVOICE TO</text><path d="M10 31h60M10 38h43M108 26h32M108 33h32" stroke="#555" strokeWidth="1.5"/></>}
   <text x="10" y={editorial?76:dark?78:66} fill={ink} fontFamily="Arial" fontWeight="700" fontSize={23}>INVOICE</text>
   {editorial?<><path d="M10 88h60M10 93h50M10 110h54M10 116h50M10 122h52" stroke="#777" strokeWidth="1"/><rect x="96" y="92" width="44" height="37" fill="none" stroke="#777" strokeWidth=".5"/><path d="M101 100h34M101 107h25M101 114h28M101 121h27" stroke="#777" strokeWidth="1"/><rect y="139" width="150" height="55" fill="#222"/></>:<><text x="10" y="92" fill="#888" fontSize="3.5">FROM</text><text x="65" y="92" fill="#888" fontSize="3.5">BILL TO</text><path d="M10 99h33M10 104h27M10 109h30M65 99h30M65 104h34M65 109h28M121 99h18M121 106h18" stroke={dark?'#777':'#bbb'} strokeWidth="1.3"/></>}
   {[0,1,2].map(row=><g key={row}><path d={'M10 '+(editorial?150+row*9:129+row*10)+'h130'} stroke={dark||editorial?'#555':'#ddd'} strokeWidth=".5"/><path d={'M10 '+(editorial?154+row*9:133+row*10)+'h55M92 '+(editorial?154+row*9:133+row*10)+'h10M119 '+(editorial?154+row*9:133+row*10)+'h21'} stroke={dark||editorial?'#888':'#aaa'} strokeWidth="1"/></g>)}
   <path d="M100 180h40" stroke={dark||editorial?'#eee':'#222'} strokeWidth="1.5"/>
 </svg>;
}

function CompanyDesignPreview({design}:{design:InvoiceDesign}) {
 const accent=design.accent||'#111';
 const summary=['stripe','google','shopify'].includes(design.id);
 return <svg viewBox="0 0 150 194" className="w-full rounded-md bg-white" aria-hidden="true">
  <rect width="150" height="194" fill="#fff"/>
  {design.id!=='apple'&&<rect width="150" height={design.id==='microsoft'?41:4} fill={accent}/>}
  <rect x="12" y="13" width="11" height="11" rx="3" fill={design.id==='microsoft'?'#ffffff':accent} opacity=".7"/>
  <text x="12" y={design.id==='microsoft'?35:46} fill={design.id==='microsoft'?'#fff':'#222'} fontFamily="Arial" fontWeight={design.id==='apple'?'400':'700'} fontSize={design.id==='apple'?14:12}>INVOICE</text>
  {summary&&<><rect x="12" y="54" width="126" height="29" rx="3" fill={design.id==='stripe'?'#f3f1ff':design.id==='google'?'#eaf2ff':'#edf8f0'}/><text x="18" y="64" fill={accent} fontSize="4">INVOICE TOTAL</text><text x="18" y="76" fill="#20242b" fontSize="10" fontWeight="600">$1,250.00</text></>}
  <g transform={summary?'translate(0 27)':''}><text x="12" y="66" fill="#737780" fontSize="4">FROM</text><text x="83" y="66" fill="#737780" fontSize="4">BILL TO</text><path d="M12 73h42M12 79h35M83 73h45M83 79h35" stroke="#b2b5bb" strokeWidth="1.5"/>
  <rect x="12" y="92" width="126" height="11" fill={design.id==='amazon'?'#f8edda':design.id==='shopify'?'#edf8f0':'#f3f4f6'}/><text x="15" y="99" fill="#454951" fontSize="3.7">DESCRIPTION</text><text x="119" y="99" fill="#454951" fontSize="3.7">TOTAL</text>
  {[114,125,136].map(y=><g key={y}><path d={'M15 '+y+'h52M116 '+y+'h19'} stroke="#b2b5bb" strokeWidth="1.2"/><path d={'M12 '+(y+5)+'h126'} stroke="#e1e3e6" strokeWidth=".5"/></g>)}<path d="M95 152h40" stroke={accent} strokeWidth="2"/></g>
  {!summary&&<path d="M12 176h64M12 181h46" stroke="#c5c7cc" strokeWidth="1"/>}
 </svg>;
}
