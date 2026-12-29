import {randomBytes} from 'crypto';
import {invoiceTotals} from './invoice-validation';
import {assignDocumentNumber} from './document-numbering';
import {readProposalFinancials} from './proposal-financials';

/** Lock the source row before reading it so edits/deletion cannot race conversion. */
export async function convertProposal(db:any, ownerId:string, proposalId:string, now=new Date()) {
  return db.$transaction(async (tx:any) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`proposal-convert:${proposalId}`}))`;
    const existing = await tx.invoice.findFirst({where:{userId:ownerId,metadata:{path:['convertedFromProposalId'],equals:proposalId}}});
    if (existing) return existing;
    await tx.$queryRaw`SELECT id FROM proposals WHERE id = ${proposalId} AND userid = ${ownerId} FOR UPDATE`;
    const proposal = await tx.proposal.findFirst({where:{id:proposalId,userId:ownerId}});
    if (!proposal) return null;
    const items = typeof proposal.items === 'string' ? JSON.parse(proposal.items) : proposal.items;
    const financials=await readProposalFinancials(tx,ownerId,proposalId);
    const totals = invoiceTotals({items,clientCurrency:'USD',taxRate:financials?.taxRate??0,discountRate:financials?.discountRate??0});
    const timestamp = now.toISOString();
    const invoice = await tx.invoice.create({data:{
      userId:ownerId,
      invoiceNumber:await assignDocumentNumber(tx,ownerId,'sales'),
      clientName:proposal.clientName,clientEmail:proposal.clientEmail,
      clientCompany:proposal.clientCompany,clientAddress:proposal.clientAddress || '',
      clientCurrency:'USD',items:totals.items,amount:totals.amount,subtotal:totals.subtotal,
      taxAmount:totals.taxAmount,discountAmount:totals.discountAmount,taxRate:totals.taxRate,discountRate:totals.discountRate,status:'draft',date:timestamp.slice(0,10),
      dueDate:new Date(now.getTime()+30*86400000).toISOString().slice(0,10),
      terms:proposal.terms || 'Payment due within 30 days',
      notes:`Converted from Proposal ${proposal.proposalNumber}`,
      metadata:{convertedFromProposalId:proposalId},
      publicToken:randomBytes(24).toString('hex'),publicEnabled:true,
      createdAt:timestamp,updatedAt:timestamp,
    }});
    await tx.proposal.update({where:{id:proposalId},data:{status:'accepted',updatedAt:timestamp}});
    return invoice;
  });
}
