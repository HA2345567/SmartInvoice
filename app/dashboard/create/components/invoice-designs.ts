export type InvoiceDesign = { id:string; name:string; description:string; group:'modern'|'essential'|'company'; accent?:string };

export const INVOICE_DESIGNS: InvoiceDesign[] = [
  {id:'apple',name:'Apple-inspired Minimal',description:'Quiet typography, generous whitespace and fine gray rules.',group:'company',accent:'#31343a'},
  {id:'floral',name:'Floral',description:'A painterly floral cover, compact title and an airy white page.',group:'modern'},
  {id:'meadow',name:'Meadow',description:'A sunset meadow and solitary tree above a clean, spacious invoice.',group:'modern'},
  {id:'midnight',name:'Midnight',description:'A flowing blue and ember ribbon over a crisp black invoice.',group:'modern'},
  {id:'editorial',name:'Editorial',description:'Bold typography, a silver header and a dark item section.',group:'modern'},
  {id:'modern',name:'Modern',description:'Open layout with side-by-side contact details.',group:'essential'},
  {id:'classic',name:'Classic',description:'Framed page, compact business header and a clean item table.',group:'essential'},
];
export const COMPANY_DESIGNS = INVOICE_DESIGNS.filter(design=>design.group==='company');
export const INVOICE_DESIGN_NAMES: Record<string,string> = Object.fromEntries(INVOICE_DESIGNS.map(design=>[design.id,design.name]));
export const MODERN_DESIGNS = INVOICE_DESIGNS.filter(design=>!['modern','classic'].includes(design.id)).map(design=>design.id);
