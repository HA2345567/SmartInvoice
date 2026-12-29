/** The details already supported by saved invoice types, shared with the native Midnight output. */
export const invoiceTypeLabels:Record<string,string>={sales:'INVOICE',proforma:'PROFORMA INVOICE',interim:'INTERIM INVOICE',final:'FINAL INVOICE',recurring:'RECURRING INVOICE','credit-note':'CREDIT NOTE','past-due':'PAST DUE NOTICE',commercial:'COMMERCIAL INVOICE',tax:'TAX INVOICE',timesheet:'TIMESHEET INVOICE',retainer:'RETAINER INVOICE',expense:'EXPENSE REPORT'};
const fields:Record<string,Array<[string,string]>>={
 proforma:[['Validity','validityPeriod'],['Est. Delivery','estimatedDelivery']],
 interim:[['Project','projectName'],['Milestone','milestoneDescription'],['Progress','percentComplete']],
 recurring:[['Billing Cycle','billingCycle'],['Next Billing','nextBillingDate']],
 'credit-note':[['Original Inv #','originalInvoiceNumber'],['Credit Reason','creditReason']],
 'past-due':[['Original Due','originalDueDate'],['Late Fee','lateFeeAmount']],
 commercial:[['HS Code','hsCode'],['Origin','countryOfOrigin'],['Destination','destinationCountry'],['Incoterms','shippingTerms'],['Weight','totalWeight'],['Exp License','exportLicenseNumber']],
 tax:[['Seller Tax ID','sellerTaxId'],['Buyer Tax ID','buyerTaxId']],
 timesheet:[['Consultant','consultantName'],['Period','timesheetPeriodStart'],['Total Hours','totalHours'],['Hourly Rate','hourlyRate']],
 retainer:[['Retainer Amt','retainerAmount'],['Period','retainerPeriodStart'],['Unused Hours','unusedHours'],['Terms','retainerTerms']],
 expense:[['Employee','employeeName'],['Employee ID','employeeId'],['Reimb. Method','reimbursementMethod'],['Approved By','approvedBy']],
};
export function invoiceDocumentDetails(data:Record<string,any>,money:(n:number)=>string){
 return (fields[data.invoiceType==='final'?'interim':data.invoiceType]||[]).map(([label,key])=>{
  let value=data[key];if(key==='sellerTaxId')value=value||data.companyGST;if(key==='buyerTaxId')value=value||data.clientGST;
  if(value!==undefined&&value!==null&&value!==''){
   if(['lateFeeAmount','hourlyRate','retainerAmount'].includes(key))value=money(Number(value))+(key==='hourlyRate'?'/hr':'');
   if(key==='percentComplete')value=String(value)+'%';
   if(key.endsWith('PeriodStart'))value=String(value)+' to '+String(data[key.replace('Start','End')]||'');
  }
  return {label,value};
 }).filter(field=>field.value!==undefined&&field.value!==null&&field.value!=='');
}
