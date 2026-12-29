import { describe, expect, test } from 'bun:test';
import { EMPTY_INVOICE_COVER, invoiceHeaderCover, invoiceCoverPosition, MAX_INVOICE_COVER_BYTES } from '../../lib/invoice-header-cover';
import { DEFAULT_INVOICE_APPEARANCE } from '../../lib/invoice-appearance';
import { extractInvoiceMetadata, mapInvoiceToPdfData } from '../../lib/invoice-pdf-mapper';
import { storedInvoicePresentation } from '../../lib/invoice-presentation';

const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jB9kAAAAASUVORK5CYII=';
describe('invoice header image', () => {
  test('legacy landscape selections use the replacement photo', () => {
    expect(invoiceHeaderCover({headerCover:'custom',headerCoverImage:'/invoice-covers/landscape.svg'})).toBe('/invoice-covers/mountain-landscape.png');
  });
  test('cover positioning defaults safely and persists through save, reload and PDF mapping', () => {
    expect(invoiceCoverPosition({})).toBe(50);
    expect(invoiceCoverPosition({headerCoverPosition:NaN})).toBe(50);
    expect(invoiceCoverPosition({headerCoverPosition:-20})).toBe(0);
    expect(invoiceCoverPosition({headerCoverPosition:120})).toBe(100);
    for(const headerCoverPosition of [0,38,100]) {
      const metadata=extractInvoiceMetadata({headerCover:'custom',headerCoverImage:image,headerCoverPosition});
      expect(storedInvoicePresentation(metadata).headerCoverPosition).toBe(headerCoverPosition);
      expect(mapInvoiceToPdfData({metadata},{}).headerCoverPosition).toBe(headerCoverPosition);
    }
    for(const headerCoverPosition of [-1,101,Infinity,NaN])expect(()=>extractInvoiceMetadata({headerCoverPosition})).toThrow();
    expect(EMPTY_INVOICE_COVER.headerCoverPosition).toBe(50);
  });
  test('the cover is optional and respects explicit removal', () => {
    for (const documentTemplate of ['modern', 'classic', 'apple', 'floral', 'meadow', 'midnight', 'editorial']) {
      expect(invoiceHeaderCover({ documentTemplate })).toBeNull();
      expect(invoiceHeaderCover({ ...DEFAULT_INVOICE_APPEARANCE, documentTemplate })).toBeNull();
    }
    expect(DEFAULT_INVOICE_APPEARANCE.pageBackground).toContain('invoice-kolkata.png');
    expect(invoiceHeaderCover({ documentTemplate: 'floral', headerCover: 'none', headerCoverImage: image })).toBeNull();
    expect(invoiceHeaderCover({ headerCover: 'custom' })).toBeNull();
    expect(MAX_INVOICE_COVER_BYTES).toBe(2 * 1024 * 1024);
  });
  test('custom images work across every invoice design', () => {
    for (const documentTemplate of ['modern', 'classic', 'apple', 'floral', 'meadow', 'midnight', 'editorial']) {
      expect(invoiceHeaderCover({ documentTemplate, headerCover: 'custom', headerCoverImage: image })).toBe(image);
    }
  });
  test('built-in selection wins over a previously uploaded image and supports old covers', () => {
    expect(invoiceHeaderCover({ headerCover: 'meadow', headerCoverImage: image })).toBe('/invoice-covers/approved/serenox-051.webp');
    expect(invoiceHeaderCover({ documentTemplate: 'floral', floralCover: image })).toBe(image);
    expect(invoiceHeaderCover({ documentTemplate: 'midnight', headerCover: 'midnight' })).toBe('/invoice-covers/approved/surrealis-2-015.webp');
  });
  test('removing a cover does not replace it with another preset or clear a separately chosen background', () => {
    const current = { documentTemplate: 'floral', headerCover: 'custom', headerCoverImage: image, floralCover: image, pageBackground: `url(${image})` };
    const removed = { ...current, ...EMPTY_INVOICE_COVER };
    expect(invoiceHeaderCover(removed)).toBeNull();
    expect(removed.headerCoverImage).toBe('');
    expect(removed.floralCover).toBe('');
    expect(removed.pageBackground).toBe(current.pageBackground);
  });
  test('custom cover and matching workspace survive persistence and PDF mapping', () => {
    const appearance = { headerCover: 'custom', headerCoverImage: image, pageBackground: `url(${image})` };
    const metadata = extractInvoiceMetadata(appearance);
    expect(storedInvoicePresentation(metadata)).toEqual(appearance);
    expect(mapInvoiceToPdfData({ metadata }, {}).headerCoverImage).toBe(image);
    expect(extractInvoiceMetadata({ headerCover: 'none', headerCoverImage: '' }).headerCoverImage).toBe('');
    for (const headerCoverImage of ['javascript:alert(1)', 'https://example.com/image.png', 'data:image/svg+xml;base64,PHN2Zz4=']) {
      expect(() => extractInvoiceMetadata({ headerCoverImage })).toThrow();
    }
  });
});
