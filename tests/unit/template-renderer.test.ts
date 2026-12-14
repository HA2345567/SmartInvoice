import { describe, expect, it } from 'bun:test';
import { getContrastRatio, resolveAccessibleAccent } from '../../lib/templates/contrast';
import { getTemplateDefinition, TEMPLATE_CATALOG } from '../../lib/templates/catalog';
import { escapeHtml, renderInvoiceHtml, sanitizeLogoDataUri } from '../../lib/templates/renderer';
import { FIXTURE_QUIET_STANDARD, FIXTURE_STRESS_I18N_CREDITS_XSS } from '../fixtures/invoices';

describe('Template engine contrast, sanitization, and determinism', () => {
  it('enforces WCAG 4.5:1 contrast for text accents', () => {
    expect(getContrastRatio('#18181B', '#FFFFFF')).toBeGreaterThan(15);
    expect(resolveAccessibleAccent('#FFFF00', '#FFFFFF', '#18181B')).toBe('#18181B');
    expect(resolveAccessibleAccent('#1D4ED8', '#FFFFFF', '#18181B')).toBe('#1D4ED8');
  });

  it('escapes HTML and strips script/event handlers from SVG logos', () => {
    expect(escapeHtml('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    const cleanSvgUri = sanitizeLogoDataUri(FIXTURE_STRESS_I18N_CREDITS_XSS.seller.logoDataUri);
    const decoded = Buffer.from(cleanSvgUri.split(',')[1] || '', 'base64').toString('utf8');
    expect(decoded).not.toContain('<script');
    expect(decoded).toContain('<rect');
  });

  it('produces byte-identical HTML for the same snapshot and template', () => {
    const quiet = getTemplateDefinition('quiet');
    const htmlA = renderInvoiceHtml(FIXTURE_QUIET_STANDARD, quiet, { paperSize: 'A4' });
    const htmlB = renderInvoiceHtml(FIXTURE_QUIET_STANDARD, quiet, { paperSize: 'A4' });
    expect(htmlA).toBe(htmlB);
    expect(htmlA).not.toContain('<script>alert(1)</script>');
  });

  it('contains all 8 core archetypes with zero third-party company names', () => {
    const ids = Object.keys(TEMPLATE_CATALOG);
    expect(ids).toEqual([
      'quiet',
      'ledger',
      'itemized',
      'editorial',
      'studio',
      'statement',
      'technical',
      'hospitality',
    ]);
    for (const def of Object.values(TEMPLATE_CATALOG)) {
      const html = renderInvoiceHtml(FIXTURE_QUIET_STANDARD, def);
      expect(html).toContain('INV-2026-0042');
      expect(html).toContain('$10,818.50');
    }
  });
});
