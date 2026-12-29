const symbols: Record<string,string> = {'$':'USD','€':'EUR','£':'GBP','₹':'INR','¥':'JPY','C$':'CAD','A$':'AUD'};

export function documentCurrency(value?:string|null):string {
  const code=String(value||'USD').trim();
  return symbols[code] || /^([A-Z]{3})(?:$|\s|\()/.exec(code.toUpperCase())?.[1] || 'USD';
}

export function documentMoney(amount:number|string|null|undefined,currency?:string|null):string {
  const value=Number(amount);
  return new Intl.NumberFormat('en-US',{style:'currency',currency:documentCurrency(currency),maximumFractionDigits:2}).format(Number.isFinite(value)?value:0);
}
