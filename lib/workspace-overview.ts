import {dashboardDate} from './dashboard-period';
import {documentCurrency} from './document-currency';

export type OverviewRow = {amount?: number|string; status?: string; date?: string; createdAt?: string; category?: string; currency?: string; clientCurrency?: string};
export function workspaceOverview(rows: OverviewRow[], kind: string, days: number, currency: string, now = new Date()) {
  const start = new Date(now); start.setDate(start.getDate()-days+1); start.setHours(0,0,0,0);
  const period = rows.filter(row => {const date=dashboardDate(row.date||row.createdAt||'');return date && date>=start && date<=now && documentCurrency(row.currency||row.clientCurrency)===currency;});
  // Drafts and void invoices remain in the list but are not issued receivables.
  const issued = kind==='invoices' ? period.filter(row=>!['draft','void','cancelled'].includes((row.status||'draft').toLowerCase())) : period.filter(row=>!['void','cancelled'].includes((row.status||'').toLowerCase()));
  const paid = issued.filter(row=>['paid','accepted'].includes((row.status||'').toLowerCase()));
  const lost = issued.filter(row=>['declined','rejected','expired'].includes((row.status||'').toLowerCase()));
  const pending = issued.filter(row=>!paid.includes(row)&&!lost.includes(row));
  const count = Math.min(days,30);
  const buckets = Array.from({length:count},(_,i)=>{const date=new Date(start);date.setDate(date.getDate()+Math.floor(i*days/count));return {name:date.toLocaleDateString('en-US',{month:'short',day:'numeric'}),total:0,paid:0,lost:0};});
  issued.forEach(row=>{const date=dashboardDate(row.date||row.createdAt||'')!;const elapsed=(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-Date.UTC(start.getFullYear(),start.getMonth(),start.getDate()))/86400000;const index=Math.min(count-1,Math.floor(elapsed*count/days));if(index<0)return;const amount=Number(row.amount)||0;buckets[index].total+=amount;if(paid.includes(row))buckets[index].paid+=amount;if(lost.includes(row))buckets[index].lost+=amount;});
  const sum=(items:OverviewRow[])=>items.reduce((total,item)=>total+(Number(item.amount)||0),0);
  return {period,issued,paid,lost,pending,buckets,sum};
}
