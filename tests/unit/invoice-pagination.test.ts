import { describe, expect, it } from 'bun:test';
import { invoicePageSlices } from '../../lib/invoice-pagination';
import { sanitizePdfFilename } from '../../lib/invoice-canvas-pdf';

describe('invoicePageSlices pagination', () => {
  it('handles empty blocks array cleanly', () => {
    const slices = invoicePageSlices(2500, 1000, []);
    expect(slices).toEqual([
      { top: 0, height: 1000 },
      { top: 1000, height: 1000 },
      { top: 2000, height: 500 },
    ]);
  });

  it('handles a block taller than a single page without infinite loop', () => {
    const slices = invoicePageSlices(2400, 1000, [{ top: 100, bottom: 1600 }]);
    expect(slices.length).toBe(3);
    expect(slices.reduce((sum, s) => sum + s.height, 0)).toBe(2400);
  });

  it('keeps a block sitting across a page boundary intact on the next page', () => {
    const slices = invoicePageSlices(1400, 1000, [{ top: 920, bottom: 1060 }]);
    expect(slices).toEqual([
      { top: 0, height: 920 },
      { top: 920, height: 480 },
    ]);
  });

  it('handles a block ending exactly on a page boundary', () => {
    const slices = invoicePageSlices(1400, 1000, [{ top: 850, bottom: 1000 }]);
    expect(slices).toEqual([
      { top: 0, height: 1000 },
      { top: 1000, height: 400 },
    ]);
  });
});

describe('sanitizePdfFilename', () => {
  it('strips unsafe path separators and colons and guarantees .pdf extension', () => {
    expect(sanitizePdfFilename('INV/2026:001*draft')).toBe('INV-2026-001-draft.pdf');
    expect(sanitizePdfFilename('invoice-01.pdf')).toBe('invoice-01.pdf');
    expect(sanitizePdfFilename('')).toBe('invoice.pdf');
  });
});
