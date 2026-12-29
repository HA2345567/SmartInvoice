import {test,expect} from 'bun:test';
import {INVOICE_THEMES,INVOICE_FONTS,currentInvoiceTheme} from '../../lib/invoice-customize-config';
import {DEFAULT_INVOICE_APPEARANCE,LEGACY_INVOICE_APPEARANCE} from '../../lib/invoice-appearance';
import {invoicePresentation,storedInvoicePresentation} from '../../lib/invoice-presentation';
import {extractInvoiceMetadata,mapInvoiceToPdfData} from '../../lib/invoice-pdf-mapper';
const matches=(actual:unknown,expected:Record<string,unknown>)=>{for(const [key,value] of Object.entries(expected))expect((actual as Record<string,unknown>)[key]).toEqual(value);};
test('Clean defaults apply only to new appearance, legacy defaults remain available',()=>{
 matches(DEFAULT_INVOICE_APPEARANCE,{appearanceTheme:'Clean',documentFont:'Inter',documentLayout:'Left Aligned',inkColor:'#1a1a1a',paperColor:'#ffffff',logoSize:40,headerCover:'none'});
 matches(LEGACY_INVOICE_APPEARANCE,{documentFont:'Poppins',headerCover:'landscape'});
 expect(currentInvoiceTheme(DEFAULT_INVOICE_APPEARANCE)).toBe('Clean');
 expect(currentInvoiceTheme({...DEFAULT_INVOICE_APPEARANCE,inkColor:'#123456'})).toBe('Custom');
});
test('every coordinated theme and open source font survives presentation validation',()=>{
 expect(INVOICE_THEMES.length).toBe(21);
 for(const theme of INVOICE_THEMES){expect(invoicePresentation(theme.values)).toEqual(theme.values);expect(currentInvoiceTheme(theme.values)).toBe(theme.name);}
 for(const documentFont of INVOICE_FONTS)expect(invoicePresentation({documentFont}).documentFont).toBe(documentFont);
});
test('workspace media and effects save and reload without becoming paper settings',()=>{
 const fields={pageBackground:'#e8ebff',pageBackgroundVideo:'/invoice-covers/motion/dreamor.mp4',pageBackgroundBlur:12,pageBackgroundDarken:35,documentLayout:'Brutalist',logoSize:20,appearanceTheme:'Custom'};
 const stored=extractInvoiceMetadata(fields);matches(storedInvoicePresentation(stored),fields);matches(mapInvoiceToPdfData({metadata:stored},{}),fields);
 expect(invoicePresentation({logoSize:96}).logoSize).toBe(96);
 for(const field of [{logoSize:19},{pageBackgroundBlur:25},{pageBackgroundDarken:81},{pageBackgroundVideo:'https://example.com/video.mp4'},{pageBackground:'url(javascript:alert(1))'}])expect(()=>invoicePresentation(field)).toThrow();
});
