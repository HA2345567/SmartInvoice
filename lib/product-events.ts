import {z} from 'zod';
export const PRODUCT_EVENTS=['page_view','heartbeat','pdf_download','invoice_preview','invoice_save','invoice_send','signup','login','upgrade_view','checkout_start','form_error','api_write'] as const;
export const productEventSchema=z.object({id:z.string().uuid(),name:z.enum(PRODUCT_EVENTS),sessionId:z.string().uuid(),path:z.string().max(160),source:z.enum(['editor','saved_invoice','preview','navigation','auth','billing','form']).optional()}).strict();
export function productPath(path:string){
 const clean=path.split(/[?#]/)[0];
 if(/^\/dashboard\/settings(?:\/|$)/.test(clean))return '/dashboard/settings';
 if(/^\/dashboard\/[a-z-]+$/.test(clean))return clean;
 if(['/','/dashboard','/auth/login','/auth/signup','/privacy','/terms'].includes(clean))return clean;
 return '/other';
}
export function isCrmOwner(email:string){
 const owners=(process.env.CRM_OWNER_EMAILS||'curiousharsh03@gmail.com').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean);
 return owners.includes(email.trim().toLowerCase());
}
