// lib/money.ts
// Integer minor-unit money arithmetic and Intl formatting.
// Rounding rule: PER-LINE banker's rounding (half-to-even) on `quantity * unitPriceMinor`,
// followed by invoice-level discount and tax in integer minor units using half-to-even.

export interface MoneyLineInput {
  quantity: number;
  unitPriceMinor: number; // integer minor units (e.g. cents), or scaled if unitPriceScale > 1
  unitPriceScale?: number; // e.g. 100 for 4-decimal unit prices when currency has 2 decimals
  taxable?: boolean;
}

export interface InvoiceCalculationInput {
  currency: string;
  items: MoneyLineInput[];
  discountBasisPoints?: number; // 100 bps = 1%, 10000 bps = 100%
  discountMinor?: number;       // explicit fixed discount in minor units (takes precedence if provided)
  taxBasisPoints?: number;      // 100 bps = 1%
}

export interface InvoiceCalculationResult {
  currency: string;
  decimals: number;
  lineAmountsMinor: number[];
  subtotalMinor: number;
  discountMinor: number;
  taxableBaseMinor: number;
  taxMinor: number;
  totalMinor: number;
}

const decimalsCache = new Map<string, number>();

export function getCurrencyDecimals(currency: string): number {
  const code = (currency || 'USD').toUpperCase().trim();
  const cached = decimalsCache.get(code);
  if (cached !== undefined) return cached;

  try {
    const resolved = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: code,
    }).resolvedOptions().maximumFractionDigits;
    const decimals = typeof resolved === 'number' ? resolved : 2;
    decimalsCache.set(code, decimals);
    return decimals;
  } catch {
    return 2;
  }
}

/**
 * IEEE 754 round-half-to-even (banker's rounding) to eliminate upward rounding bias.
 * Works symmetrically for negative numbers (credit lines).
 */
export function halfToEven(value: number): number {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Cannot round non-finite money value: ${value}`);
  }
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  const floor = Math.floor(abs);
  const frac = abs - floor;
  const EPS = 1e-12;

  if (Math.abs(frac - 0.5) <= EPS) {
    return sign * (floor % 2 === 0 ? floor : floor + 1);
  }
  return sign * Math.round(abs);
}

export function toMinorUnits(majorAmount: number | string, currency: string): number {
  const decimals = getCurrencyDecimals(currency);
  const num = typeof majorAmount === 'string' ? Number(majorAmount) : majorAmount;
  if (!Number.isFinite(num)) {
    throw new RangeError(`Invalid monetary amount: ${majorAmount}`);
  }
  return halfToEven(num * Math.pow(10, decimals));
}

export function fromMinorUnits(minorUnits: number, currency: string): number {
  const decimals = getCurrencyDecimals(currency);
  return minorUnits / Math.pow(10, decimals);
}

/**
 * Computes a single line's integer minor-unit amount.
 * Supports negative quantities/prices (credit lines), zero values, and high-precision unitPriceScale.
 */
export function calculateLineAmountMinor(
  quantity: number,
  unitPriceMinor: number,
  unitPriceScale = 1
): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPriceMinor) || !Number.isFinite(unitPriceScale) || unitPriceScale <= 0) {
    throw new RangeError('Invalid line item numeric inputs');
  }
  const raw = (quantity * unitPriceMinor) / unitPriceScale;
  const rounded = halfToEven(raw);
  if (!Number.isSafeInteger(rounded)) {
    throw new RangeError('Line amount exceeds safe integer range');
  }
  return rounded;
}

/**
 * Deterministic server-side invoice calculation in integer minor units.
 */
export function calculateInvoiceTotals(input: InvoiceCalculationInput): InvoiceCalculationResult {
  const currency = (input.currency || 'USD').toUpperCase().trim();
  const decimals = getCurrencyDecimals(currency);

  const lineAmountsMinor = input.items.map((item) =>
    calculateLineAmountMinor(item.quantity, item.unitPriceMinor, item.unitPriceScale ?? 1)
  );

  const subtotalMinor = lineAmountsMinor.reduce((acc, v) => acc + v, 0);

  let discountMinor = 0;
  if (typeof input.discountMinor === 'number' && Number.isFinite(input.discountMinor)) {
    discountMinor = halfToEven(input.discountMinor);
  } else if (typeof input.discountBasisPoints === 'number' && Number.isFinite(input.discountBasisPoints)) {
    const bps = Math.max(0, Math.min(10000, input.discountBasisPoints));
    discountMinor = halfToEven((subtotalMinor * bps) / 10000);
  }

  // Clamp positive discounts so discount never exceeds positive subtotal
  if (subtotalMinor >= 0) {
    discountMinor = Math.max(0, Math.min(subtotalMinor, discountMinor));
  }

  const afterDiscount = subtotalMinor - discountMinor;

  // Compute taxable base proportionally if any items are explicitly marked taxable: false
  let taxableBaseMinor = afterDiscount;
  const hasNonTaxable = input.items.some((i) => i.taxable === false);
  if (hasNonTaxable && subtotalMinor > 0) {
    const taxableSubtotal = lineAmountsMinor.reduce(
      (sum, lineAmt, idx) => (input.items[idx]?.taxable === false ? sum : sum + lineAmt),
      0
    );
    const taxableAfterDiscount = taxableSubtotal - halfToEven((discountMinor * taxableSubtotal) / subtotalMinor);
    taxableBaseMinor = Math.max(0, taxableAfterDiscount);
  }

  const taxBps = Math.max(0, input.taxBasisPoints ?? 0);
  const taxMinor = halfToEven((taxableBaseMinor * taxBps) / 10000);
  const totalMinor = afterDiscount + taxMinor;

  if (!Number.isSafeInteger(totalMinor)) {
    throw new RangeError('Invoice total exceeds safe integer range');
  }

  return {
    currency,
    decimals,
    lineAmountsMinor,
    subtotalMinor,
    discountMinor,
    taxableBaseMinor,
    taxMinor,
    totalMinor,
  };
}

export function formatMoney(
  minorUnits: number,
  currency: string,
  locale = 'en-US'
): string {
  const code = (currency || 'USD').toUpperCase().trim();
  const decimals = getCurrencyDecimals(code);
  const major = minorUnits / Math.pow(10, decimals);
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(major);
  } catch {
    return `${code} ${major.toFixed(decimals)}`;
  }
}
