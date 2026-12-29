import {EMPTY_INVOICE_COVER,invoiceHeaderCover} from './invoice-header-cover';

export const INVOICE_DESIGN_IDS=['modern','apple','editorial','floral','meadow','midnight','classic'] as const;
type InvoiceDesignId=typeof INVOICE_DESIGN_IDS[number];
type PresetCover='landscape'|'midnight'|'floral'|'meadow'|'custom';
export const DEFAULT_INVOICE_BACKGROUND='url(/landing/backgrounds/invoice-kolkata.png)';
export const isInvoiceDesign=(value:unknown):value is InvoiceDesignId=>INVOICE_DESIGN_IDS.includes(String(value) as InvoiceDesignId);
const combinations:Record<InvoiceDesignId,{inkColor:string;headerCover:PresetCover;headerCoverImage:string;headerCoverPosition?:number}>={
 modern:{inkColor:'#18344a',headerCover:'landscape',headerCoverImage:''},
 apple:{inkColor:'#27272a',headerCover:'custom',headerCoverImage:'/invoice-covers/approved/ultramarine-002.webp',headerCoverPosition:90},
 editorial:{inkColor:'#543b2e',headerCover:'custom',headerCoverImage:'/invoice-covers/approved/lanterns.webp'},
 floral:{inkColor:'#3d294b',headerCover:'floral',headerCoverImage:''},
 meadow:{inkColor:'#244237',headerCover:'meadow',headerCoverImage:'',headerCoverPosition:65},
 midnight:{inkColor:'#dedede',headerCover:'midnight',headerCoverImage:'',headerCoverPosition:45},
 classic:{inkColor:'#343847',headerCover:'custom',headerCoverImage:'/landing/backgrounds/cloud-trails.webp'},
};

export function invoiceAppearancePreset(template:string){
 const selected=isInvoiceDesign(template)?template:'modern';
 return {documentTemplate:selected,paperColor:selected==='midnight'?'#000000':'#ffffff',...combinations[selected],headerCoverPosition:combinations[selected].headerCoverPosition??50,logoSize:40};
}

export function selectedInvoicePreset(current:Record<string,unknown>,template:string){
 const preset=invoiceAppearancePreset(template),source=invoiceHeaderCover(preset);
 return {...EMPTY_INVOICE_COVER,...preset,...(source&&source!==invoiceHeaderCover(current)?{pageBackground:`url(${source})`}:{})};
}

export const LEGACY_INVOICE_APPEARANCE={...EMPTY_INVOICE_COVER,...invoiceAppearancePreset('modern'),documentLayout:'Left Aligned',documentFont:'Poppins',pageBackground:DEFAULT_INVOICE_BACKGROUND};
export const DEFAULT_INVOICE_APPEARANCE={...LEGACY_INVOICE_APPEARANCE,...EMPTY_INVOICE_COVER,appearanceTheme:'Clean',documentFont:'Inter',inkColor:'#1a1a1a',paperColor:'#ffffff',logoSize:40,pageBackgroundVideo:'',pageBackgroundBlur:0,pageBackgroundDarken:0};

export function validAppearanceImage(file:{type:string;size:number}){
 return ['image/png','image/jpeg','image/webp'].includes(file.type)&&file.size>0&&file.size<=3*1024*1024;
}
