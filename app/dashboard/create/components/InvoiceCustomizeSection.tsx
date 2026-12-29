'use client';
import './invoice-customize.css';
import './invoice-customize-drawer.css';
import './invoice-fonts.css';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,Check,ChevronRight,Palette,Upload,X} from 'lucide-react';
import {InvoiceBackgroundPicker} from './InvoiceBackgroundPicker';
import {DEFAULT_INVOICE_APPEARANCE,selectedInvoicePreset,validAppearanceImage} from '@/lib/invoice-appearance';
import {EMPTY_INVOICE_COVER,invoiceHeaderCover,invoiceCoverPosition,selectedInvoiceCover} from '@/lib/invoice-header-cover';
import {INVOICE_COVER_CATALOG} from '@/lib/invoice-cover-catalog';
import {currentInvoiceTheme,invoiceFontFamily,INVOICE_FONTS,INVOICE_LAYOUTS,INVOICE_THEMES,INVOICE_VIDEO_BACKGROUNDS,WORKSPACE_COLORS} from '@/lib/invoice-customize-config';
type Data=Record<string,any>;
type View='main'|'Theme'|'Layout'|'Font'|'Page Background'|'Header Cover';
const backgrounds=[{name:'City',value:'url(/landing/backgrounds/invoice-kolkata.png)'},...INVOICE_COVER_CATALOG.map(c=>({name:c.name,value:`url(${c.source})`})),{name:'None',value:''}];
const legacy=[['modern','Modern'],['apple','Minimal'],['editorial','Editorial'],['floral','Floral'],['meadow','Meadow'],['midnight','Midnight'],['classic','Classic']];
function MiniInvoice({data,cover=false}:{data:Data;cover?:boolean}){
 const source=cover?invoiceHeaderCover(data):null,l=data.documentLayout;
 return <span className={`customize-mini ${l==='Centered'?'mini-centered':''} ${l==='Classic'?'mini-classic':''} ${l==='Brutalist'?'mini-brutalist':''}`} style={{backgroundColor:data.paperColor||'#fff',color:data.inkColor||'#1a1a1a',fontFamily:invoiceFontFamily(data.documentFont||'Inter')}} aria-hidden="true">{source&&<img src={source} alt="" style={{objectPosition:`50% ${invoiceCoverPosition(data)}%`}}/>}<span className="mini-brand"><i/><i/></span><b style={{fontSize:l==='Bold Header'?22:17}}>INVOICE</b><span className="mini-parties"><i/><i/></span><span className="mini-lines"><i/><i/><i/></span><span className="mini-total"><i/></span></span>;
}
export function InvoiceCustomizeSection({data,set,update,onClose}:{data:Data;set:(key:string,value:any)=>void;update:(values:Data)=>void;onClose:()=>void}){
 const [view,setView]=useState<View>('main'),[tab,setTab]=useState<'Color'|'Image'|'Video'>(()=>data.pageBackgroundVideo?'Video':String(data.pageBackground||'').startsWith('#')?'Color':'Image');
 const [error,setError]=useState(''),[busy,setBusy]=useState(false),[drag,setDrag]=useState(false);
 const request=useRef(0),input=useRef<HTMLInputElement>(null),heading=useRef<HTMLHeadingElement>(null),returnRow=useRef<View>('main');
 useEffect(()=>()=>{request.current++;},[]);
 useEffect(()=>{if(view==='main'&&returnRow.current!=='main'){document.getElementById(`customize-row-${returnRow.current.replaceAll(' ','-')}`)?.focus();returnRow.current='main';}else if(view!=='main')heading.current?.focus();},[view]);
 const apply=(values:Data)=>{request.current++;setBusy(false);setError('');update(values);};
 const cover=invoiceHeaderCover(data),paper=data.paperColor||(data.documentTemplate==='midnight'?'#000000':'#ffffff'),ink=data.inkColor||'#1a1a1a';
 const theme=currentInvoiceTheme(data),font=data.documentFont||'Inter',layout=data.documentLayout||'Left Aligned',size=Number(data.logoSize)||40;
 const background=String(data.pageBackground||''),video=String(data.pageBackgroundVideo||'');
 const backgroundName=video?(INVOICE_VIDEO_BACKGROUNDS.find(v=>v.source===video)?.name||'Uploaded video'):background.startsWith('#')?background.toUpperCase():backgrounds.find(b=>b.value===background)?.name||(background?'Uploaded image':'None');
 const coverName=cover?(INVOICE_COVER_CATALOG.find(c=>c.source===cover)?.name||'Uploaded image'):'None';
 const chooseBackground=(value:string)=>apply({pageBackground:value,pageBackgroundVideo:''});
 const open=(next:View)=>{request.current++;setBusy(false);setError('');if(next!=='main')returnRow.current=next;setView(next);};
 async function upload(file?:File){
  if(!file)return;
  const isCover=view==='Header Cover',isVideo=!isCover&&tab==='Video',limit=isCover||isVideo?2:3;
  if(file.size===0||file.size>limit*1024*1024||(isVideo?!['video/mp4','video/webm'].includes(file.type):!validAppearanceImage(file))||(isCover&&!['image/png','image/jpeg'].includes(file.type))){setError(`Choose ${isVideo?'an MP4 or WebM video':isCover?'a PNG or JPG image':'a PNG, JPG or WebP image'} up to ${limit} MB.`);return;}
  const token=++request.current;setError('');setBusy(true);
  try{
   let source=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error('Read failed'));r.readAsDataURL(file);});
   if(isVideo){const media=document.createElement('video');media.preload='metadata';media.src=source;await new Promise<void>((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Timed out')),10000);media.onloadedmetadata=()=>{clearTimeout(timer);resolve();};media.onerror=()=>{clearTimeout(timer);reject(Error('Unsupported'));};});media.removeAttribute('src');media.load();}
   else{const image=new Image();image.src=source;await image.decode();if(source.length>600_000||image.width>1800||image.height>1200){const canvas=document.createElement('canvas'),scale=Math.min(1,1800/image.width,1200/image.height);canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));canvas.getContext('2d')!.drawImage(image,0,0,canvas.width,canvas.height);source=canvas.toDataURL('image/webp',.86);if(source.length>900_000)source=canvas.toDataURL('image/webp',.72);if(source.length>2_500_000)throw Error('Too large');}}
   if(token!==request.current)return;
   apply(isCover?{...selectedInvoiceCover(source),pageBackgroundVideo:''}:isVideo?{pageBackgroundVideo:source}:{pageBackground:`url(${source})`,pageBackgroundVideo:''});
  }catch{if(token===request.current)setError('This file could not be opened. Please choose another file.');}finally{if(token===request.current)setBusy(false);}
 }
 const range=(label:string,key:string,max:number,unit:string)=><label className="customize-range"><span>{label}<output>{key==='headerCoverPosition'?invoiceCoverPosition(data):Number(data[key])||0}{unit}</output></span><input aria-label={label} type="range" min={0} max={max} value={key==='headerCoverPosition'?invoiceCoverPosition(data):Number(data[key])||0} onChange={e=>set(key,Number(e.target.value))}/></label>;
 const checked=(yes:boolean)=>yes?<Check size={13} className="customize-selected" aria-hidden="true"/>:null;
 const color=(label:string,key:string,value:string)=><label className="customize-color"><span className="customize-color-chip" style={{background:value}}/><span>{label}<small>{value.toUpperCase()}</small></span><input aria-label={`${label} color`} type="color" value={value} onChange={e=>set(key,e.target.value)}/></label>;
 return <div className="invoice-customize runey-customize">
  <div className="customize-view-header">{view==='main'?<Palette size={16} aria-hidden="true"/>:<button type="button" aria-label="Back to Customize" onClick={()=>open('main')}><ArrowLeft size={17}/></button>}<h2 ref={heading} tabIndex={-1}>{view==='main'?'Customize':view}</h2><button type="button" aria-label="Close invoice panel" onClick={onClose}><X size={17}/></button></div>
  <div className="customize-view-body" key={view}>
   {view==='main'?<>
    <div className="customize-preview-strip"><div className="customize-preview-media" aria-hidden="true" style={{backgroundColor:background.startsWith('#')?background:'#343638',backgroundImage:!video&&background&&!background.startsWith('#')?background:undefined,filter:`blur(${video||background.startsWith('url(')?Number(data.pageBackgroundBlur)||0:0}px)`}}>{video&&<video src={video} poster={INVOICE_VIDEO_BACKGROUNDS.find(v=>v.source===video)?.poster} muted playsInline preload="metadata"/>}</div><div className="customize-preview-shade" aria-hidden="true" style={{backgroundColor:`rgba(0,0,0,${(video||background.startsWith('url('))?(Number(data.pageBackgroundDarken)||0)/100:0})`}}/><MiniInvoice data={data} cover/><span><strong>Your invoice, your style</strong><small>Changes appear instantly</small></span></div>
    <div className="customize-rows">{(['Theme','Layout','Font','Page Background','Header Cover'] as const).map((name,index)=><button type="button" className="customize-row" id={`customize-row-${name.replaceAll(' ','-')}`} key={name} onClick={()=>open(name)}><span>{name}</span><small>{[theme,layout,font==='system-ui'?'System Sans':font,backgroundName,coverName][index]}</small><ChevronRight size={14}/></button>)}</div>
    <div className="customize-color-grid">{color('Font','inkColor',ink)}{color('Background','paperColor',paper)}</div>
    <label className="customize-range"><span>Logo Size<output>{size} px</output></span><input type="range" aria-label="Logo size" min={20} max={80} value={Math.min(80,Math.max(20,size))} onChange={e=>set('logoSize',Number(e.target.value))}/></label>
    <p className="customize-help">Save your invoice to keep your style.</p><button type="button" className="customize-text-button" onClick={()=>apply(DEFAULT_INVOICE_APPEARANCE)}>Reset appearance</button>
   </>:view==='Theme'?<><p className="customize-help">A coordinated palette, font and layout.</p><div className="customize-card-grid">{INVOICE_THEMES.map(t=><button type="button" className="customize-option-card" key={t.name} aria-label={`Theme ${t.name}`} aria-pressed={theme===t.name} onClick={()=>apply(t.values)}><MiniInvoice data={t.values}/><span>{t.name}{checked(theme===t.name)}</span></button>)}</div><h3 className="customize-subtitle">Existing designs</h3><div className="customize-card-grid">{legacy.map(([id,name])=><button type="button" className="customize-option-card" aria-label={`Design ${name}`} aria-pressed={!data.appearanceTheme&&data.documentTemplate===id} key={id} onClick={()=>apply({...selectedInvoicePreset(data,id),appearanceTheme:'',pageBackgroundVideo:''})}><MiniInvoice data={{...data,...selectedInvoicePreset(data,id)}} cover/><span>{name}{checked(!data.appearanceTheme&&data.documentTemplate===id)}</span></button>)}</div></>
   :view==='Layout'?<div className="customize-card-grid">{INVOICE_LAYOUTS.map(l=><button type="button" className="customize-option-card" aria-label={`Layout ${l}`} aria-pressed={layout===l} key={l} onClick={()=>set('documentLayout',l)}><MiniInvoice data={{...data,documentLayout:l}}/><span>{l}{checked(layout===l)}</span></button>)}</div>
   :view==='Font'?<div className="customize-font-list">{INVOICE_FONTS.map(f=><button type="button" key={f} aria-pressed={font===f} style={{fontFamily:invoiceFontFamily(f)}} onClick={()=>set('documentFont',f)}><span>{f==='system-ui'?'System Sans':f}</span>{checked(font===f)}</button>)}</div>
   :view==='Header Cover'?<>
    <button type="button" className="customize-row" aria-pressed={!cover} onClick={()=>apply(EMPTY_INVOICE_COVER)}><span>None</span>{checked(!cover)}</button>
    <button type="button" className="customize-dropzone" data-dragging={drag} disabled={busy} onClick={()=>input.current?.click()} onDragOver={e=>{e.preventDefault();setDrag(true);}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);void upload(e.dataTransfer.files[0]);}}><Upload size={22}/><strong>{busy?'Opening image…':'Upload a header cover'}</strong><small>Drop an image or click to browse</small><small>PNG or JPG · up to 2 MB</small></button>
    {cover&&<><img className="customize-cover-thumbnail" src={cover} alt="Current header cover" style={{objectPosition:`50% ${invoiceCoverPosition(data)}%`}}/>{range('Cover vertical position','headerCoverPosition',100,'%')}<button className="customize-text-button" type="button" onClick={()=>set('headerCoverPosition',50)}>Reset cover position</button></>}
    <h3 className="customize-subtitle">Your cover collection</h3><div className="customize-media-grid">{INVOICE_COVER_CATALOG.map(c=><button type="button" aria-label={`Cover ${c.name}`} aria-pressed={cover===c.source} key={c.id} onClick={()=>apply({...selectedInvoiceCover(c.source,c.position),pageBackgroundVideo:''})}><img loading="lazy" src={c.source} alt=""/><span>{c.name}</span>{checked(cover===c.source)}</button>)}</div>
   </>:<>
    <div className="customize-tabs" role="tablist" aria-label="Background type">{(['Color','Image','Video'] as const).map(t=><button key={t} type="button" role="tab" aria-selected={tab===t} aria-controls="customize-background-content" id={`background-tab-${t}`} tabIndex={tab===t?0:-1} onKeyDown={e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();const tabs=['Color','Image','Video'] as const,index=e.key==='Home'?0:e.key==='End'?2:(tabs.indexOf(t)+(e.key==='ArrowRight'?1:2))%3;setTab(tabs[index]);document.getElementById(`background-tab-${tabs[index]}`)?.focus();}}} onClick={()=>{request.current++;setBusy(false);setError('');setTab(t);}}>{t}</button>)}</div>
    <div id="customize-background-content" role="tabpanel" aria-labelledby={`background-tab-${tab}`} className="customize-background-content">
     {tab==='Color'?<><div className="customize-swatches">{WORKSPACE_COLORS.map(c=><button key={c} type="button" aria-label={`Workspace color ${c}`} aria-pressed={!video&&background.toLowerCase()===c} style={{background:c}} onClick={()=>chooseBackground(c)}>{checked(!video&&background.toLowerCase()===c)}</button>)}</div><label className="customize-custom-color">Custom color<input type="color" aria-label="Custom workspace color" value={background.startsWith('#')?background:'#e8ebff'} onChange={e=>chooseBackground(e.target.value)}/><output>{background.startsWith('#')?background.toUpperCase():'Choose'}</output></label><button className="customize-text-button" type="button" onClick={()=>chooseBackground('')}>Remove workspace background</button></>
     :tab==='Image'?<><InvoiceBackgroundPicker choices={backgrounds} value={video||background.startsWith('#')?'':background} onChange={index=>chooseBackground(backgrounds[Number(index)].value)}/><button type="button" className="customize-button" disabled={busy} onClick={()=>input.current?.click()}><Upload size={16}/>{busy?'Opening…':'Upload background'}</button><p className="customize-help">PNG, JPG or WebP · up to 3 MB</p>{cover&&<button type="button" className="customize-button" onClick={()=>chooseBackground(`url(${cover})`)}>Use cover as background</button>}</>
     :<><div className="customize-media-grid">{INVOICE_VIDEO_BACKGROUNDS.map(v=><button key={v.source} type="button" aria-label={v.name} aria-pressed={video===v.source} onClick={()=>apply({pageBackgroundVideo:v.source})}><img src={v.poster} alt=""/><span>{v.name}</span>{checked(video===v.source)}</button>)}</div>{video&&<button type="button" className="customize-text-button" onClick={()=>set('pageBackgroundVideo','')}>Remove video</button>}<button type="button" className="customize-button" disabled={busy} onClick={()=>input.current?.click()}><Upload size={16}/>{busy?'Opening…':'Upload video'}</button><p className="customize-help">MP4 or WebM · up to 2 MB. Silent looping playback.</p></>}
    </div>
    {(video||background.startsWith('url(')||background.startsWith('linear-gradient'))&&<div className="customize-effects">{range('Blur','pageBackgroundBlur',24,' px')}{range('Darken','pageBackgroundDarken',80,'%')}</div>}<p className="customize-help">Workspace only. Your invoice paper and PDF stay clear.</p>
   </>}
   <input ref={input} type="file" tabIndex={-1} className="sr-only" aria-label={view==='Header Cover'?'Upload header cover image':tab==='Video'?'Upload workspace video':'Upload workspace background'} accept={view==='Header Cover'?'image/png,image/jpeg':tab==='Video'?'video/mp4,video/webm':'image/png,image/jpeg,image/webp'} onChange={e=>{void upload(e.target.files?.[0]);e.target.value='';}}/>
   {error&&<p className="customize-error" role="alert">{error}</p>}
  </div>
 </div>;
}
