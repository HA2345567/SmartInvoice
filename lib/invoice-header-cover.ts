const covers: Record<string, string> = {
  landscape: '/invoice-covers/mountain-landscape.png',
  midnight: '/invoice-covers/approved/surrealis-2-015.webp',
  floral: '/landing/backgrounds/hero-floral.webp',
  meadow: '/invoice-covers/approved/serenox-051.webp',
};

export const EMPTY_INVOICE_COVER = { headerCover: 'none', headerCoverImage: '', headerCoverPosition:50, landscapeCover: '', floralCover: '', meadowCover: '', midnightCover: '' };
const currentCover=(source:string|null|undefined)=>source==='/invoice-covers/landscape.svg'?covers.landscape:source||null;

export function invoiceCoverPosition(data:Record<string,unknown>):number {
 const raw=data.headerCoverPosition;
 if(raw===undefined||raw===null||raw==='')return 50;
 const value=Number(raw);return Number.isFinite(value)?Math.max(0,Math.min(100,value)):50;
}

/** Resolve the same cover in the paper and Customize preview, including saved legacy uploads. */
export function invoiceHeaderCover(data: Record<string, any>): string | null {
  const choice = String(data.headerCover || 'default');
  if (choice === 'none') return null;
  if (choice === 'custom') return currentCover(data.headerCoverImage);
  if (choice === 'default') return currentCover(data[`${data.documentTemplate}Cover`]);
  const selected = choice;
  return covers[selected] ? currentCover(data[`${selected}Cover`] || covers[selected]) : null;
}

export const MAX_INVOICE_COVER_BYTES = 2 * 1024 * 1024;

/** Explicit user selections link cover and workspace; initial defaults never call this. */
export function selectedInvoiceCover(source:string,position=50){
 return {...EMPTY_INVOICE_COVER,headerCover:'custom',headerCoverImage:source,headerCoverPosition:position,pageBackground:`url(${source})`};
}
