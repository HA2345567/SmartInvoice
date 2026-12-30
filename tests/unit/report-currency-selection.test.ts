import {it,expect} from 'bun:test';
import {selectReportCurrency} from '../../lib/report-currency-selection';
it('keeps invoice and expense report amounts isolated by their real currency',()=>{
 const rows=[{clientCurrency:'EUR',amount:46.8},{currency:'USD',amount:80.7},{currency:'EUR',amount:10}];
 const euro=selectReportCurrency(rows,'EUR');
 expect(euro.rows.reduce((sum,row)=>sum+row.amount,0)).toBe(56.8);
 expect(euro.currencies).toEqual(['EUR','USD']);
 expect(selectReportCurrency(rows).rows).toEqual([rows[1]]);
 expect(selectReportCurrency([rows[0]]).currency).toBe('EUR');
 expect(selectReportCurrency([]).currency).toBe('USD');
 expect(selectReportCurrency(rows,'GBP').rows).toEqual([]);
 expect(()=>selectReportCurrency(rows,'invalid')).toThrow();
});
