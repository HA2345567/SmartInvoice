import {reportCurrencies,reportCurrency,type ReportRow} from './report-data';

/** Summaries never add different currencies or silently convert stored amounts. */
export function selectReportCurrency<T extends ReportRow>(rows:T[],requested?:string|null){
 const currencies=reportCurrencies(rows);
 const currency=requested?.trim().toUpperCase()|| (currencies.includes('USD')?'USD':currencies[0]||'USD');
 if(!/^[A-Z]{3}$/.test(currency))throw new Error('Choose a valid three-letter currency.');
 return {currency,currencies:Array.from(new Set([...currencies,currency])).sort(),rows:rows.filter(row=>reportCurrency(row)===currency)};
}
