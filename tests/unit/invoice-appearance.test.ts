import {describe,test,expect} from 'bun:test';
import {DEFAULT_INVOICE_APPEARANCE,invoiceAppearancePreset,validAppearanceImage} from '../../lib/invoice-appearance';
import {invoiceHeaderCover} from '../../lib/invoice-header-cover';

describe('invoice appearance',()=>{
 test('reset restores matching light paper and template after dark selection',()=>{
  const dark={...DEFAULT_INVOICE_APPEARANCE,...invoiceAppearancePreset('midnight'),headerCover:'custom',headerCoverImage:'data:image/png;base64,AAAA',landscapeCover:'data:image/png;base64,BBBB',logoSize:90};
  const reset={...dark,...DEFAULT_INVOICE_APPEARANCE};
  expect(reset.documentTemplate).toBe('modern');expect(reset.paperColor).toBe('#ffffff');
  expect(reset.headerCover).toBe('none');expect(reset.logoSize).toBe(40);
  expect(invoiceHeaderCover(reset)).toBeNull();
  expect(invoiceHeaderCover({...reset,headerCover:'landscape'})).toBe('/invoice-covers/mountain-landscape.png');
 });
 test('presets pair legible paper and text, and fall back for unknown designs',()=>{
  expect(invoiceAppearancePreset('midnight').inkColor).toBe('#dedede');
  expect(invoiceAppearancePreset('midnight').paperColor).toBe('#000000');
  expect(invoiceAppearancePreset('unknown')).toEqual(invoiceAppearancePreset('modern'));
 });
 test('background uploads allow bounded raster images only',()=>{
  expect(validAppearanceImage({type:'image/png',size:1024})).toBe(true);
  expect(validAppearanceImage({type:'image/svg+xml',size:1024})).toBe(false);
  expect(validAppearanceImage({type:'image/jpeg',size:3*1024*1024+1})).toBe(false);
  expect(validAppearanceImage({type:'image/webp',size:0})).toBe(false);
 });
 test('all seven presets retain a cover, six default to white paper, and palettes differ',()=>{
  const inks=new Set<string>();
  for(const template of ['modern','apple','editorial','floral','meadow','midnight','classic']){
   const preset=invoiceAppearancePreset(template);expect(invoiceHeaderCover(preset)).toBeTruthy();
   expect(preset.paperColor).toBe(template==='midnight'?'#000000':'#ffffff');inks.add(preset.inkColor);
  }
  expect(inks.size).toBe(7);expect(DEFAULT_INVOICE_APPEARANCE.pageBackground).toContain('invoice-kolkata.png');
 });
});
