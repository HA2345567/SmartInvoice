import { z } from 'zod';

/** Normalize customer details before checking duplicates or writing records. */
export const clientInput = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().toLowerCase().email().max(254),
  company: z.string().trim().max(300).optional(),
  address: z.string().trim().max(4000).optional(),
  gstNumber: z.string().trim().max(100).optional(),
  currency: z.string().regex(/^[A-Z]{3}$/).default('USD'),
});
