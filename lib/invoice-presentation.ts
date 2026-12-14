import {z} from 'zod';

const image=z.string().max(3_000_000).refine(value=>!value||/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=\s]+$/i.test(value)||/^\/(invoice-covers|landing|brand)\/[a-z0-9/_.-]+$/i.test(value),'Use an uploaded PNG, JPG or WebP image.');
const text=(max:number)=>z.string().max(max);
const extra=z.array(z.object({id:text(80),label:text(100),value:text(1000)})).max(20);
/** Only presentation fields; ownership, payment receipts and public tokens never come from this schema. */
export const invoicePresentationSchema=z.object({
 documentTemplate:z.enum(['modern','classic','apple','floral','meadow','midnight','editorial']),
 invoiceTitle:text(100),invoiceTagline:text(500),
 documentFont:z.enum(['Poppins','Arial','Georgia','system-ui']),
 documentLayout:z.enum(['Left Aligned','Bold Header','Classic','Centered']),
 documentLanguage:z.literal('en'),amountDecimals:z.coerce.number().refine(n=>[0,2,3].includes(n)),
 paperColor:z.string().regex(/^#[0-9a-f]{6}$/i),inkColor:z.string().regex(/^#[0-9a-f]{6}$/i),
 companyName:text(200),companyEmail:z.union([z.string().email().max(320),z.literal('')]),companyAddress:text(4000),companyGST:text(100),companyPhone:text(100),companyWebsite:text(500),
 companyLogo:image,floralCover:image,meadowCover:image,midnightCover:image,landscapeCover:image,
 clientPhone:text(100),clientWebsite:text(500),companyExtraFields:extra,clientExtraFields:extra,
 notesHeading:text(100),showPaymentDetails:z.boolean(),whiteLabelMode:z.boolean(),supplyDate:text(10),
}).partial();

export function invoicePresentation(input:Record<string,unknown>){return invoicePresentationSchema.parse(input);}
/** Old stored metadata may contain values from older UI versions. Ignore invalid presentation fields on reads. */
export function storedInvoicePresentation(input:Record<string,unknown>){
 const result:Record<string,unknown>={};
 for(const [key,schema] of Object.entries(invoicePresentationSchema.shape)){
  if(input[key]===undefined)continue;
  const parsed=schema.safeParse(input[key]);if(parsed.success)result[key]=parsed.data;
 }
 return result;
}
