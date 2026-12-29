import {expect,it} from 'bun:test';
import {workspaceOverview} from '../../lib/workspace-overview';
it('invoice summaries exclude drafts and voids while keeping issued receivables and currency isolation',()=>{
 const now=new Date('2026-12-20T12:00:00Z');
 const rows=[{amount:70,status:'draft'},{amount:40,status:'sent'},{amount:20,status:'paid'},{amount:100,status:'void'},{amount:999,status:'sent',currency:'EUR'}].map(row=>({date:'2026-12-20',currency:'USD',...row}));
 const result=workspaceOverview(rows,'invoices',30,'USD',now);
 expect(result.period.length).toBe(4);expect(result.sum(result.issued)).toBe(60);expect(result.sum(result.pending)).toBe(40);expect(result.sum(result.paid)).toBe(20);expect(result.buckets.reduce((s,b)=>s+b.total,0)).toBe(60);
});
it('quote chart preserves accepted and rejected totals and excludes dates outside the selected range',()=>{
 const result=workspaceOverview([{date:'2026-12-20',status:'accepted',amount:100},{date:'2026-12-20',status:'declined',amount:30},{date:'2026-11-01',amount:999}],'quotes',7,'USD',new Date('2026-12-20T12:00:00Z'));
 expect(result.sum(result.paid)).toBe(100);expect(result.sum(result.lost)).toBe(30);expect(result.sum(result.pending)).toBe(0);expect(result.sum(result.issued)).toBe(130);
});
