import { z } from 'zod';

export const MAX_RECEIPT_BYTES = 1024 * 1024;
export function validExpenseReceipt(value: string): boolean {
  if (!value) return true;
  if (value.length <= 2048 && /^https?:\/\//i.test(value)) return true;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match || match[2].length % 4 !== 0) return false;
  const bytes = Buffer.from(match[2], 'base64');
  if (bytes.length > MAX_RECEIPT_BYTES || bytes.length < 12 || bytes.toString('base64') !== match[2]) return false;
  return match[1] === 'png' ? [137,80,78,71,13,10,26,10].every((value,index) => bytes[index] === value) :
    match[1] === 'jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 :
    bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP';
}
const nullableText = (max: number) => z.string().trim().max(max).nullable().optional();
export const expenseInput = z.object({
  description:z.string().trim().min(1).max(500),
  amount:z.coerce.number().finite().positive().max(1_000_000_000),
  date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {const d=new Date(value);return !Number.isNaN(d.getTime()) && d.toISOString().slice(0,10)===value;},'Invalid date').optional(),
  category:z.string().trim().max(100).optional(), subcategory:nullableText(100),
  vendor:nullableText(200), vendorDomain:z.string().trim().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i).or(z.literal('')).nullable().optional(),
  projectId:z.string().uuid().or(z.literal('')).nullable().optional(),
  paymentMethod:nullableText(64),
  receiptUrl:z.string().max(1500000).refine(validExpenseReceipt,'Use a PNG, JPEG or WebP receipt up to 1 MB, or an HTTP(S) URL').nullable().optional(),
  notes:nullableText(2000), isRecurring:z.boolean().optional(),
  recurringFrequency:z.enum(['weekly','monthly','quarterly','yearly','']).nullable().optional(),
  aiCategorized:z.boolean().optional(), currency:z.string().regex(/^[A-Z]{3}$/).optional(),
});
