import {it,expect} from 'bun:test';
import {parseCsv,csvImportSamples} from '../../lib/csv';
it('parses quoted commas, escaped quotes, multiline cells, CRLF and BOM',()=>{
 expect(parseCsv('\uFEFFname,notes\r\n"Example, Inc","Line 1\r\nLine ""2"""\r\n')).toEqual([['name','notes'],['Example, Inc','Line 1\r\nLine "2"']]);
});
it('rejects ambiguous headers, malformed quoting, oversized files and unequal rows',()=>{
 for(const input of ['name,Name\na,b','a,b\n1','a,b\n"unclosed,2','a,b\n"closed"bad,2','a,b\na"bad,2','a,b\n'+('x'.repeat(11000))+',2','a\n'+Array.from({length:101},()=>1).join('\n')])expect(()=>parseCsv(input)).toThrow();
 expect(()=>parseCsv('x'.repeat(512*1024+1))).toThrow();
});
it('every downloadable import sample has valid CSV structure',()=>{for(const sample of Object.values(csvImportSamples))expect(parseCsv(sample).length).toBe(2);});
