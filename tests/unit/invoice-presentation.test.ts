import {describe,it,expect} from 'bun:test';
import {extractInvoiceMetadata,mapInvoiceToPdfData} from '../../lib/invoice-pdf-mapper';
import {storedInvoicePresentation} from '../../lib/invoice-presentation';

describe('Invoice presentation persistence',()=>{
 it('retains each design, seller snapshot, cover and explicitly cleared fields',()=>{
  for(const documentTemplate of ['modern','classic','apple','floral','meadow','midnight','editorial']){
   const metadata=extractInvoiceMetadata({documentTemplate,companyName:'Original seller',companyAddress:'Saved address',companyLogo:'',floralCover:'/landing/backgrounds/hero-floral.webp',showPaymentDetails:false,amountDecimals:'3',paperColor:'#fafafa'});
   expect(metadata.documentTemplate).toBe(documentTemplate);expect(metadata.companyLogo).toBe('');expect(metadata.showPaymentDetails).toBe(false);expect(metadata.amountDecimals).toBe(3);
   const data=mapInvoiceToPdfData({metadata},{company:'Renamed seller',companyAddress:'New address'});
   expect(data.companyName).toBe('Original seller');expect(data.companyAddress).toBe('Saved address');
  }
 });
 it('rejects unsafe or unbounded presentation data before persistence',()=>{
  for(const value of [{companyLogo:'javascript:alert(1)'},{floralCover:'http://127.0.0.1/private'},{paperColor:'red;display:none'},{documentFont:'url(http://bad)'},{companyName:'x'.repeat(201)}])expect(()=>extractInvoiceMetadata(value)).toThrow();
 });
 it('reads only validated presentation fields from legacy metadata',()=>{
  expect(storedInvoicePresentation({documentTemplate:'floral',companyName:'A',companyLogo:'javascript:bad',providerPaymentLinkId:'secret'})).toEqual({documentTemplate:'floral',companyName:'A'});
 });
 it('preserves customization controls across save and reload',()=>{
  const appearance={documentFont:'Plus Jakarta Sans',headerCover:'meadow',logoSize:42,pageBackground:'url(/landing/backgrounds/hero-floral.webp)'};
  const metadata=extractInvoiceMetadata(appearance);
  expect(storedInvoicePresentation(metadata)).toEqual(appearance);
  const data=mapInvoiceToPdfData({metadata},{});
  expect(data.documentFont).toBe('Plus Jakarta Sans');expect(data.headerCover).toBe('meadow');expect(data.logoSize).toBe(42);
 });
 it('rejects remote CSS backgrounds and out-of-range logo controls',()=>{
  for(const value of [{pageBackground:'url(https://example.com/tracking)'},{pageBackground:'url(javascript:alert(1))'},{logoSize:10000},{headerCover:'invalid'}])expect(()=>extractInvoiceMetadata(value)).toThrow();
 });
});
