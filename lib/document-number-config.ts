export const DOCUMENT_NUMBER_TYPES = {
 sales:{label:'Invoice',prefix:'INV'},quote:{label:'Quote',prefix:'QT'},proposal:{label:'Proposal',prefix:'PROP'},receipt:{label:'Receipt',prefix:'REC'},
 proforma:{label:'Proforma',prefix:'PRO'},interim:{label:'Interim',prefix:'INT'},final:{label:'Final',prefix:'FIN'},recurring:{label:'Recurring',prefix:'RINV'},
 'credit-note':{label:'Credit Note',prefix:'CN'},'past-due':{label:'Past Due',prefix:'DUE'},commercial:{label:'Commercial',prefix:'COM'},tax:{label:'Tax',prefix:'TAX'},timesheet:{label:'Timesheet',prefix:'TIME'},retainer:{label:'Retainer',prefix:'RET'},expense:{label:'Expense Report',prefix:'EXP'},
} as const;
export type DocumentNumberType=keyof typeof DOCUMENT_NUMBER_TYPES;
export const NUMBER_LIMIT=999_999_999;
export const NUMBER_COUNTER_PREFIX='_internal_document_number_';
export function documentNumberType(value:unknown):DocumentNumberType {
 const type=String(value||'sales');return Object.hasOwn(DOCUMENT_NUMBER_TYPES,type)?type as DocumentNumberType:'sales';
}
export function invoiceNumberType(value:unknown):DocumentNumberType {
 const type=String(value||'sales');return Object.hasOwn(DOCUMENT_NUMBER_TYPES,type)&&!['quote','proposal','receipt'].includes(type)?type as DocumentNumberType:'sales';
}
export function validNumberPrefix(value:unknown):value is string{return typeof value==='string'&&/^[A-Za-z0-9][A-Za-z0-9._/-]{0,19}$/.test(value);}
export function validateNumberSettings(values:Record<string,unknown>){
 for(const {label} of Object.values(DOCUMENT_NUMBER_TYPES)){
  const prefix=values[`${label} Prefix`],next=values[`Next ${label} Number`];
  if(prefix!==undefined&&!validNumberPrefix(prefix))throw new RangeError(`${label} prefix must contain 1–20 letters, digits, dots, slashes, underscores or hyphens.`);
  if(next!==undefined&&(!/^\d+$/.test(String(next))||!Number.isSafeInteger(Number(next))||Number(next)<1||Number(next)>NUMBER_LIMIT))throw new RangeError(`Next ${label} number must be a whole number between 1 and ${NUMBER_LIMIT}.`);
 }
 if(values['Include date in number']!==undefined&&typeof values['Include date in number']!=='boolean')throw new RangeError('Include date in number must be on or off.');
}
