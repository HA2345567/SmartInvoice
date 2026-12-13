import { fromMinorUnits, halfToEven, toMinorUnits } from './money';
export const adjustmentCurrency = (value: string) => ({'$':'USD','€':'EUR','£':'GBP','₹':'INR','¥':'JPY','C$':'CAD','A$':'AUD'} as Record<string,string>)[value] || value.toUpperCase();

/** Shipping is a flat charge; withholding is deducted from the discounted subtotal. */
export function invoiceAdjustments(subtotal: number, discount: number, tax: number, currency: string, shipping = 0, withholdingRate = 0) {
  const shippingMinor = toMinorUnits(shipping, currency);
  const baseMinor = toMinorUnits(subtotal, currency) - toMinorUnits(discount, currency);
  const withholdingMinor = halfToEven(baseMinor * withholdingRate / 100);
  const totalMinor = Math.max(0, baseMinor + toMinorUnits(tax, currency) + shippingMinor - withholdingMinor);
  return { shippingAmount: fromMinorUnits(shippingMinor, currency), withholdingAmount: fromMinorUnits(withholdingMinor, currency), total: fromMinorUnits(totalMinor, currency) };
}
