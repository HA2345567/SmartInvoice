import {test,expect} from 'bun:test';
import {existsSync} from 'node:fs';
import {INVOICE_COVER_CATALOG} from '../../lib/invoice-cover-catalog';
import {DEFAULT_INVOICE_APPEARANCE,invoiceAppearancePreset,selectedInvoicePreset} from '../../lib/invoice-appearance';
import {invoiceHeaderCover,selectedInvoiceCover} from '../../lib/invoice-header-cover';
import {extractInvoiceMetadata,mapInvoiceToPdfData} from '../../lib/invoice-pdf-mapper';
import {storedInvoicePresentation} from '../../lib/invoice-presentation';
test('cover choices contain only the three retained images and eleven supplied images',()=>{
 expect(INVOICE_COVER_CATALOG.length).toBe(14);
 expect(new Set(INVOICE_COVER_CATALOG.map(item=>item.source)).size).toBe(14);
 for(const item of INVOICE_COVER_CATALOG)expect(existsSync('public'+item.source)).toBe(true);
 for(const name of ['blue-glass','amber-dunes','midnight-ribbon','/meadow.webp'])expect(INVOICE_COVER_CATALOG.some(item=>item.source.includes(name))).toBe(false);
 for(const design of ['modern','apple','editorial','floral','meadow','midnight','classic'])expect(INVOICE_COVER_CATALOG.some(item=>item.source===invoiceHeaderCover(invoiceAppearancePreset(design)))).toBe(true);
});
test('default paper and city wallpaper remain unchanged until an explicit cover change',()=>{
 expect(DEFAULT_INVOICE_APPEARANCE.paperColor).toBe('#ffffff');expect(DEFAULT_INVOICE_APPEARANCE.pageBackground).toBe('url(/landing/backgrounds/invoice-kolkata.png)');
 expect(selectedInvoicePreset(DEFAULT_INVOICE_APPEARANCE,'modern').pageBackground).toBe('url(/invoice-covers/mountain-landscape.png)');
 const next={...DEFAULT_INVOICE_APPEARANCE,...selectedInvoicePreset(DEFAULT_INVOICE_APPEARANCE,'apple')};expect(next.pageBackground).toBe(`url(${invoiceHeaderCover(next)})`);
 const legacy={...next,meadowCover:'data:image/png;base64,AAAA'};const meadow={...legacy,...selectedInvoicePreset(legacy,'meadow')};expect(meadow.meadowCover).toBe('');expect(meadow.pageBackground).toBe(`url(${invoiceHeaderCover(meadow)})`);
});
test('every explicit cover selection persists its matching wallpaper and crop through save/reload and PDF mapping',()=>{
 for(const item of INVOICE_COVER_CATALOG){
  const selected=selectedInvoiceCover(item.source,item.position);expect(invoiceHeaderCover(selected)).toBe(item.source);expect(selected.pageBackground).toBe(`url(${item.source})`);
  const metadata=extractInvoiceMetadata(selected),restored=storedInvoicePresentation(metadata),pdf=mapInvoiceToPdfData({metadata},{});
  expect(restored.pageBackground).toBe(selected.pageBackground);expect(restored.headerCoverPosition).toBe(item.position);expect(pdf.headerCoverImage).toBe(item.source);
 }
});
