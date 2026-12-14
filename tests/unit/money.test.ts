import { describe, expect, it } from 'bun:test';
import {
  calculateInvoiceTotals,
  calculateLineAmountMinor,
  formatMoney,
  fromMinorUnits,
  getCurrencyDecimals,
  halfToEven,
  toMinorUnits,
} from '../../lib/money';

describe('lib/money integer minor-unit arithmetic', () => {
  it('uses banker rounding (half-to-even) symmetrically', () => {
    expect(halfToEven(2.5)).toBe(2);
    expect(halfToEven(3.5)).toBe(4);
    expect(halfToEven(-2.5)).toBe(-2);
    expect(halfToEven(-3.5)).toBe(-4);
    expect(halfToEven(10.50000000001)).toBe(11);
  });

  it('resolves ISO currency decimals for 0, 2, and 3 decimal currencies', () => {
    expect(getCurrencyDecimals('USD')).toBe(2);
    expect(getCurrencyDecimals('JPY')).toBe(0);
    expect(getCurrencyDecimals('KWD')).toBe(3);
  });

  it('avoids IEEE-754 float drift on classic decimal cases (0.1 + 0.2)', () => {
    const a = toMinorUnits(0.1, 'USD');
    const b = toMinorUnits(0.2, 'USD');
    expect(a + b).toBe(30);
    expect(fromMinorUnits(a + b, 'USD')).toBe(0.3);
  });

  it('supports 4-decimal unit prices via unitPriceScale', () => {
    // $0.0025/unit * 1001 units = $2.5025 -> rounds to 250 cents ($2.50)
    const line = calculateLineAmountMinor(1001, 25, 100);
    expect(line).toBe(250);
  });

  it('handles zero-value and negative (credit) line items', () => {
    const result = calculateInvoiceTotals({
      currency: 'USD',
      items: [
        { quantity: 2, unitPriceMinor: 15000 }, // +$300.00
        { quantity: 1, unitPriceMinor: 0 },     // $0.00
        { quantity: 1, unitPriceMinor: -5000 }, // -$50.00 credit
      ],
      taxBasisPoints: 1000, // 10%
    });

    expect(result.subtotalMinor).toBe(25000);
    expect(result.taxMinor).toBe(2500);
    expect(result.totalMinor).toBe(27500);
    expect(formatMoney(result.totalMinor, 'USD', 'en-US')).toBe('$275.00');
  });

  it('handles JPY (0-decimal) and very large enterprise totals cleanly', () => {
    const result = calculateInvoiceTotals({
      currency: 'JPY',
      items: [{ quantity: 3, unitPriceMinor: 50000000 }], // 150,000,000 JPY
      taxBasisPoints: 1000,
    });
    expect(result.totalMinor).toBe(165000000);
    expect(formatMoney(result.totalMinor, 'JPY', 'ja-JP')).toContain('165,000,000');
  });

  it('property test: subtotalMinor always equals sum of lineAmountsMinor and all outputs are safe integers', () => {
    for (let i = 0; i < 250; i++) {
      const items = Array.from({ length: (i % 7) + 1 }, (_, idx) => ({
        quantity: Number(((idx + 1) * 0.37 + (i % 5) * 0.5).toFixed(2)),
        unitPriceMinor: ((i * 97 + idx * 31) % 50000) - (idx === 3 ? 2000 : 0),
        taxable: idx % 4 !== 0,
      }));
      const res = calculateInvoiceTotals({
        currency: 'USD',
        items,
        discountBasisPoints: (i * 150) % 2500,
        taxBasisPoints: (i * 250) % 2000,
      });

      const sumLines = res.lineAmountsMinor.reduce((a, b) => a + b, 0);
      expect(res.subtotalMinor).toBe(sumLines);
      expect(Number.isSafeInteger(res.subtotalMinor)).toBe(true);
      expect(Number.isSafeInteger(res.discountMinor)).toBe(true);
      expect(Number.isSafeInteger(res.taxMinor)).toBe(true);
      expect(Number.isSafeInteger(res.totalMinor)).toBe(true);
      expect(res.totalMinor).toBe(res.subtotalMinor - res.discountMinor + res.taxMinor);
    }
  });
});
