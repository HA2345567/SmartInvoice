import {INVOICE_FONT_FILES} from './invoice-customize-config';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {midnightInvoiceHtml} from './midnight-invoice-html';
import {invoiceHeaderCover} from './invoice-header-cover';
import {invoiceAppearancePreset,isInvoiceDesign} from './invoice-appearance';
import {PremiumPDFGenerator,type InvoiceData} from './pdf-generator';

const cached=new Map<string,Promise<string>>();
function embedded(file:string,mime:string){
 let value=cached.get(file);if(!value){value=readFile(file).then(bytes=>`data:${mime};base64,${bytes.toString('base64')}`);cached.set(file,value);value.catch(()=>cached.delete(file));}return value;
}
async function asset(source:unknown):Promise<string|undefined>{
 if(!source)return undefined;const value=String(source);
 if(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=\s]+$/i.test(value)&&value.length<=3_000_000)return value;
 if(!/^\/(invoice-covers|landing|brand)\/[a-z0-9/_.-]+\.(svg|png|jpe?g|webp)$/i.test(value))throw new Error('Unsupported invoice image');
 const root=path.resolve(process.cwd(),'public'),file=path.resolve(root,'.'+value);
 const allowed=['invoice-covers','landing','brand'].some(folder=>file.startsWith(path.join(root,folder)+path.sep));
 if(!allowed)throw new Error('Unsupported invoice image path');
 const ext=path.extname(file).toLowerCase(),mime=ext==='.svg'?'image/svg+xml':ext==='.webp'?'image/webp':ext==='.png'?'image/png':'image/jpeg';
 return embedded(file,mime);
}
let active=0;const waiters:Array<()=>void>=[];
async function acquire(){if(active<2){active++;return;}if(waiters.length>=8)throw new Error('PDF renderer is busy. Please retry.');await new Promise<void>((resolve,reject)=>{const next=()=>{clearTimeout(timer);resolve();};const timer=setTimeout(()=>{const index=waiters.indexOf(next);if(index>=0)waiters.splice(index,1);reject(new Error('PDF renderer is busy. Please retry.'));},8000);waiters.push(next);});}
function release(){const next=waiters.shift();if(next)next();else active--;}
export async function generateInvoiceDocumentPdf(data:InvoiceData):Promise<Uint8Array>{
 if(!isInvoiceDesign((data as any).documentTemplate))return new PremiumPDFGenerator().generatePDF(data);
 data={...invoiceAppearancePreset((data as any).documentTemplate),...data};
 await acquire();
 try{
  const font=(data as any).documentFont||'Poppins';
  const fontDir=font==='Plus Jakarta Sans'?'plus-jakarta-sans':'poppins';
  const prefix=font==='Plus Jakarta Sans'?'plus-jakarta-sans-latin':'poppins-latin';
  const local=INVOICE_FONT_FILES[font as keyof typeof INVOICE_FONT_FILES];
  const useEmbedded=Boolean(local)||['Poppins','Plus Jakarta Sans'].includes(font);
  const [cover,logo,signatureFont,bodyFont,boldFont]=await Promise.all([
   asset(invoiceHeaderCover(data)),asset(data.companyLogo),embedded(path.join(process.cwd(),'public/fonts/great-vibes.ttf'),'font/ttf'),
   useEmbedded?embedded(path.join(process.cwd(),local?`public/fonts/invoice/${local}-400.woff2`:`node_modules/@fontsource/${fontDir}/files/${prefix}-400-normal.woff2`),'font/woff2'):undefined,
   useEmbedded?embedded(path.join(process.cwd(),local?`public/fonts/invoice/${local}-700.woff2`:`node_modules/@fontsource/${fontDir}/files/${prefix}-600-normal.woff2`),'font/woff2'):undefined,
  ]);
  const {renderTrustedInvoiceHtmlPdf}=await import('./pdf-chromium');
  return new Uint8Array(await renderTrustedInvoiceHtmlPdf(midnightInvoiceHtml(data,{cover,logo,signatureFont,bodyFont,boldFont}),!data.whiteLabelMode));
 }finally{release();}
}
