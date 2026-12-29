export type InvoiceDesign = { id:string; name:string; description:string; group:'modern'|'essential'|'company'; accent?:string };

export const INVOICE_DESIGNS: InvoiceDesign[] = [
  {id:'apple',name:'Apple-inspired Minimal',description:'Ultramarine winter landscape, charcoal text and the shared invoice structure.',group:'company',accent:'#31343a'},
  {id:'floral',name:'Floral',description:'A painterly floral cover, compact title and an airy white page.',group:'modern'},
  {id:'meadow',name:'Meadow',description:'The Serenox waterfall above a clean, spacious invoice.',group:'modern'},
  {id:'midnight',name:'Midnight',description:'Surrealis black silk above a crisp black invoice.',group:'modern'},
  {id:'editorial',name:'Editorial',description:'Floating lanterns, espresso text and the shared invoice structure.',group:'modern'},
  {id:'modern',name:'Modern',description:'White paper, a landscape cover and deep blue text.',group:'essential'},
  {id:'classic',name:'Classic',description:'White paper, a cloud cover and slate text.',group:'essential'},
];
export const COMPANY_DESIGNS = INVOICE_DESIGNS.filter(design=>design.group==='company');
export const INVOICE_DESIGN_NAMES: Record<string,string> = Object.fromEntries(INVOICE_DESIGNS.map(design=>[design.id,design.name]));
export const MODERN_DESIGNS = INVOICE_DESIGNS.filter(design=>!['modern','classic'].includes(design.id)).map(design=>design.id);
