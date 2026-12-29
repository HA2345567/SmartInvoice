import {expect,it} from 'bun:test';
import {invoiceEmailText,reminderEmailText,proposalEmailText,welcomeEmailText} from '../../lib/email-copy';
it('formats currency precision and sends readable document details without HTML',()=>{
 const body=invoiceEmailText({clientName:'Harsh',invoiceNumber:'TEST-1',date:'2026-12-26',dueDate:'2027-01-01',amount:1200,clientCurrency:'JPY',paymentLink:'javascript:alert(1)'},{name:'Studio'});
 expect(body).toContain('¥1,200');expect(body).toContain('Jan 1, 2027');expect(body).toContain('PDF copy is attached');expect(body).not.toContain('<html');expect(body).not.toContain('javascript:');
});
it('keeps reminder and proposal copy clear with usable links',()=>{
 expect(reminderEmailText('Harsh','INV-1','USD',25,'2026-12-01','https://example.com/pay',4)).toContain('already paid');
 const proposal=proposalEmailText({title:'Website',clientName:'Harsh',proposalNumber:'PROP-1',amount:100},'Studio','https://example.com/review');
 expect(proposal).toContain('$100.00');expect(proposal).toContain('expires in seven days');expect(proposal).not.toContain('<a');
 expect(welcomeEmailText('Harsh','https://example.com/dashboard')).toContain('Your workspace is ready.');
});
