import {describe, expect, test} from 'bun:test';
import {invoiceLogo} from '../../lib/invoice-logo';

describe('invoice logo formats', () => {
  test('keeps supported invoice images', () => {
    expect(invoiceLogo('data:image/png;base64,YWJj')).toBe('data:image/png;base64,YWJj');
    expect(invoiceLogo('/brand/logo.png')).toBe('/brand/logo.png');
  });
  test('falls back for unsupported account images and oversized uploads', () => {
    expect(invoiceLogo('https://example.com/avatar.png')).toBe('');
    expect(invoiceLogo(null)).toBe('');
    expect(invoiceLogo('x'.repeat(3_000_001))).toBe('');
  });
});
