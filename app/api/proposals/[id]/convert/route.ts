import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';

async function POSTHandler(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const proposal = await prisma.proposal.findFirst({
      where: { id: params.id, userId: user.id },
    });

    if (!proposal) {
      return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
    }

    const items = typeof proposal.items === 'string'
      ? (() => { try { return JSON.parse(proposal.items); } catch { return []; } })()
      : Array.isArray(proposal.items) ? proposal.items : [];

    const subtotal = Number(proposal.amount || 0);
    const now = new Date();
    const nowIso = now.toISOString();
    const dueDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const invoiceNumber = `INV-${user.id.slice(0, 4).toUpperCase()}-${Date.now().toString().slice(-4)}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const invoice = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`proposal-convert:${proposal.id}`}))`;
      const existingInvoice=await tx.invoice.findFirst({where:{userId:user.id,metadata:{path:['convertedFromProposalId'],equals:proposal.id}}});
      if(existingInvoice)return existingInvoice;
      const created = await tx.invoice.create({
        data: {
          userId: user.id,
          invoiceNumber,
          clientName: proposal.clientName,
          clientEmail: proposal.clientEmail,
          clientCompany: proposal.clientCompany,
          clientAddress: proposal.clientAddress || '',
          clientCurrency: 'USD',
          amount: subtotal,
          subtotal,
          taxAmount: 0,
          discountAmount: 0,
          status: 'draft',
          date: nowIso.split('T')[0],
          dueDate,
          items,
          terms: proposal.terms || 'Payment due within 30 days',
          notes: `Converted from Proposal ${proposal.proposalNumber}`,
          metadata:{convertedFromProposalId:proposal.id},
          publicToken: crypto.randomBytes(24).toString('hex'),
          publicEnabled: true,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      });

      await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: 'accepted', updatedAt: nowIso },
      });

      return created;
    });

    return NextResponse.json({ success: true, invoice });
  } catch (error) {
    console.error('Convert proposal error:', error);
    return NextResponse.json({ error: 'Failed to convert proposal to invoice' }, { status: 500 });
  }
}

export const POST=withWorkspaceAccess(POSTHandler);
