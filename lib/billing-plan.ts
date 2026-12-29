/** Announced Pro price. Checkout will be enabled when payment setup is complete. */
export const PRO_MONTHLY_PRICE={amount:500,currency:'USD',period:'monthly',interval:1} as const;
export const PRO_MONTHLY_DOLLARS=PRO_MONTHLY_PRICE.amount/100;
