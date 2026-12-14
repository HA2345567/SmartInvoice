import {withWorkspaceAccess} from '@/lib/workspace-access';
import {getWorkspaceUser} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {invoiceTotals,sanitizeInvoiceInput,validateInvoiceDates} from '@/lib/invoice-validation';
import { DatabaseService } from '@/lib/database';
import { AuthService } from '@/lib/auth';
import { isInvoiceImmutable } from '@/lib/invoice-snapshot';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const ALLOWED_TRANSITIONS: Record<string, Set<string>> = {
  draft: new Set(['draft', 'sent', 'paid', 'overdue', 'void']),
  sent: new Set(['sent', 'paid', 'overdue', 'void']),
  overdue: new Set(['overdue', 'paid', 'sent', 'void']),
  paid: new Set(['paid']),
  void: new Set(['void']),
};

const UpdateInvoiceSchema = z.object({
  invoiceNumber: z.string().trim().min(1).max(64).optional(),
  clientName: z.string().trim().min(1).max(200).optional(),
  clientEmail: z.string().trim().email().max(320).optional(),
  clientCompany: z.string().trim().max(200).nullable().optional(),
  clientAddress: z.string().trim().max(500).nullable().optional(),
  clientGST: z.string().trim().max(64).nullable().optional(),
  clientGst: z.string().trim().max(64).nullable().optional(),
  clientCurrency: z.string().trim().min(1).max(10).optional(),
  status: z.enum(['draft', 'sent', 'paid', 'overdue']).optional(),
  date: z.string().trim().max(40).optional(),
  dueDate: z.string().trim().max(40).optional(),
  paidDate: z.string().trim().max(40).nullable().optional(),
  paymentMethod: z.string().trim().max(64).nullable().optional(),
  paymentNotes: z.string().trim().max(1000).nullable().optional(),
  notes: z.string().max(5000).nullable().optional(),
  terms: z.string().max(5000).nullable().optional(),
  theme: z.string().trim().max(64).optional(),
  invoiceType: z.string().trim().max(32).optional(),
  shippingAmount: z.coerce.number().finite().min(0).max(1_000_000_000).optional(),
  withholdingRate: z.coerce.number().finite().min(0).max(100).optional(),
  signatureName: z.string().trim().max(100).optional(),
  showSignature: z.boolean().optional(),
  taxRate: z.coerce.number().finite().min(0).max(100).optional(),
  discountRate: z.coerce.number().finite().min(0).max(100).optional(),
  items: z.array(z.object({
    id: z.string().max(64).optional(),
    description: z.string().trim().min(1).max(500),
    quantity: z.coerce.number().finite().min(0).max(1_000_000),
    rate: z.coerce.number().finite().min(0).max(1_000_000_000),
  })).min(1).max(100).optional(),
}).passthrough();

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

async function GETHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const invoice = await DatabaseService.getInvoiceById(user.id, params.id);
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json(invoice);
  } catch (error) {
    console.error('Get invoice error:', error);
    return NextResponse.json({ error: 'Failed to fetch invoice' }, { status: 500 });
  }
}

async function PUTHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existing = await DatabaseService.getInvoiceById(user.id, params.id);
    if (!existing) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    const raw = await request.json().catch(() => null);
    const parsed = UpdateInvoiceSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid invoice update payload' }, { status: 400 });
    }

    const updates: Record<string, any> = sanitizeInvoiceInput(parsed.data);
    if(updates.date!==undefined||updates.dueDate!==undefined)validateInvoiceDates({...existing,...updates});
    // Never allow client to overwrite computed monetary totals directly
    delete updates.amount;
    delete updates.subtotal;
    delete updates.taxAmount;
    delete updates.discountAmount;

    if (isInvoiceImmutable(existing.status)) {
      const allowedImmutableKeys = new Set(['status', 'paidDate', 'paymentMethod', 'paymentNotes']);
      const mutatedLockedFields = Object.keys(updates).filter(
        (k) => updates[k] !== undefined && !allowedImmutableKeys.has(k)
      );
      if (existing.status === 'paid' || existing.status === 'void' || mutatedLockedFields.length > 0) {
        return NextResponse.json(
          { error: `Invoices with status "${existing.status}" are immutable. Issue a credit note or duplicate to make changes.` },
          { status: 409 }
        );
      }
    }

    if (updates.status) {
      const allowed = ALLOWED_TRANSITIONS[existing.status] || new Set(['draft', 'sent', 'paid', 'overdue']);
      if (!allowed.has(updates.status)) {
        return NextResponse.json(
          { error: `Invalid status transition from ${existing.status} to ${updates.status}` },
          { status: 400 }
        );
      }

      if (updates.status === 'paid') {
        if (!updates.paidDate || !updates.paymentMethod) {
          return NextResponse.json(
            { error: 'Payment date and payment method are required when marking as paid' },
            { status: 400 }
          );
        }
      }

      if (updates.status === 'sent' && existing.dueDate) {
        const dueDate = new Date(updates.dueDate || existing.dueDate);
        if (!isNaN(dueDate.getTime()) && dueDate < new Date()) {
          updates.status = 'overdue';
        }
      }
    }

    if (updates.items || updates.shippingAmount !== undefined || updates.withholdingRate !== undefined || updates.taxRate !== undefined || updates.discountRate !== undefined || updates.clientCurrency !== undefined) {
      Object.assign(updates, invoiceTotals({...existing,...updates}));
    }

    const invoice = await DatabaseService.updateInvoice(user.id, params.id, updates);
    if (!invoice) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      invoice,
      message: 'Invoice updated successfully',
    });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof RangeError)return NextResponse.json({error:'Invalid invoice data'},{status:400});
    console.error('Update invoice error:', error);
    if((error as any)?.code==='P2002')return NextResponse.json({error:'Invoice number already exists'},{status:409});
    return NextResponse.json({ error: 'Failed to update invoice' }, { status: 500 });
  }
}

async function DELETEHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const success = await DatabaseService.deleteInvoice(user.id, params.id);
    if (!success) {
      return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Invoice deleted successfully',
    });
  } catch (error) {
    console.error('Delete invoice error:', error);
    if(error instanceof Error && ['INVOICE_LOCKED','INVOICE_CHANGED'].includes(error.message))return NextResponse.json({error:'This invoice is settled or changed. Reload before deleting.'},{status:409});
    return NextResponse.json({ error: 'Failed to delete invoice' }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const PUT=withWorkspaceAccess(PUTHandler);
export const DELETE=withWorkspaceAccess(DELETEHandler);
