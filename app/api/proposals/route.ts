import {withWorkspaceAccess} from '@/lib/workspace-access';
import {z} from 'zod';
import {calculateProposalFinancials,PROPOSAL_FINANCIAL_KIND,readProposalFinancials,storedProposalFinancials,withProposalFinancials,writeProposalFinancials,ProposalFinancialConflictError} from '@/lib/proposal-financials';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';
import {assignDocumentNumber} from '@/lib/document-numbering';
import {PROPOSAL_FINANCIAL_PREFIX} from '@/lib/workspace-internal-records';
import {proposalFinancialRecordId} from '@/lib/proposal-financials';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function generateAISummary(title: string, clientName: string, items: any[], amount: number): string {
  const itemDescriptions = items.map(i => i.description || 'Item').slice(0, 3).join(', ');
  const itemsText = items.length > 3 ? `${itemDescriptions}, and ${items.length - 3} more items` : itemDescriptions;

  return `This proposal for ${clientName} covers ${itemsText}. The total investment of $${amount.toFixed(2)} includes all deliverables outlined in the scope. Recommended acceptance timeline: 14 days to ensure availability.`;
}

function generateAISuggestions(clientName: string, items: any[], amount: number, validDays: number): string[] {
  const suggestions: string[] = [];

  if (amount < 500) {
    suggestions.push('Consider adding a premium tier option to increase deal value');
  }

  if (items.length < 3) {
    suggestions.push('Add more line items or bundled services to increase perceived value');
  }

  if (validDays > 30) {
    suggestions.push('Shorter validity period (14-21 days) creates urgency and improves close rate');
  }

  if (validDays < 7) {
    suggestions.push('Extend validity period to give client adequate review time');
  }

  suggestions.push('Include case studies or testimonials relevant to ' + clientName);
  suggestions.push('Add a timeline/roadmap section to clarify delivery milestones');

  return suggestions;
}

function transformProposal(data: any): any {
  if (!data) return null;
  let items = data.items;
  if (typeof items === 'string') {
    try { items = JSON.parse(items); } catch { items = []; }
  }
  let aiSuggestions = data.aiSuggestions;
  if (typeof aiSuggestions === 'string') {
    try { aiSuggestions = JSON.parse(aiSuggestions); } catch { aiSuggestions = []; }
  }

  const validDays = Number(data.validUntilDays) || 30;
  const createdDate = data.date ? new Date(data.date) : new Date(data.createdAt || Date.now());
  const validUntilDate = new Date(createdDate.getTime() + validDays * 24 * 60 * 60 * 1000);
  const validUntil = !isNaN(validUntilDate.getTime())
    ? validUntilDate.toISOString().split('T')[0]
    : new Date().toISOString().split('T')[0];

  const proposalNumber = data.proposalNumber || `PROP-${data.id?.slice(0, 6) || '001'}`;

  return {
    id: data.id,
    userId: data.userId,
    proposalNumber,
    proposalNum: proposalNumber,
    title: data.title || 'Untitled Proposal',
    clientName: data.clientName || 'Valued Client',
    clientEmail: data.clientEmail || '',
    clientCompany: data.clientCompany || '',
    clientAddress: data.clientAddress || '',
    amount: Number(data.amount || 0),
    currency:'USD',taxRate:data.taxRate??0,discountRate:data.discountRate??0,subtotal:data.subtotal??Number(data.amount||0),taxAmount:data.taxAmount??0,discountAmount:data.discountAmount??0,
    status: data.status || 'draft',
    date: data.date || (data.createdAt ? data.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]),
    validUntil,
    validUntilDays: validDays,
    validDays,
    items: Array.isArray(items) ? items : [],
    scope: data.scope || '',
    terms: data.terms || '',
    aiSummary: data.aiSummary || '',
    aiSuggestions: Array.isArray(aiSuggestions) ? aiSuggestions : [],
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

async function GETHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status');

    const {proposals,records}=await prisma.$transaction(async tx=>{
      const proposals=await tx.proposal.findMany({where:{userId:user.id,...(statusFilter&&statusFilter!=='all'?{status:statusFilter}:{})},orderBy:{createdAt:'desc'}});
      const records=await tx.workspaceRecord.findMany({where:{userId:user.id,OR:[{kind:'proposal-acceptance'},{kind:PROPOSAL_FINANCIAL_KIND,id:{startsWith:PROPOSAL_FINANCIAL_PREFIX}}]},select:{kind:true,id:true,data:true}});
      return {proposals,records};
    },{isolationLevel:'RepeatableRead',timeout:15000});
    const acceptedByProposal=new Map<string,string>(),financialsByProposal=new Map<string,any>();
    for(const record of records){
      if(record.kind===PROPOSAL_FINANCIAL_KIND){financialsByProposal.set(record.id.slice(PROPOSAL_FINANCIAL_PREFIX.length),storedProposalFinancials(record.data));continue;}
      const data=record.data as {proposalId?:unknown;acceptedAt?:unknown};
      if(typeof data?.proposalId==='string'&&typeof data.acceptedAt==='string')acceptedByProposal.set(data.proposalId,data.acceptedAt);
    }
    const transformed=proposals.map(proposal=>({...transformProposal(withProposalFinancials(proposal,financialsByProposal.get(proposal.id)||null)),acceptedAt:acceptedByProposal.get(proposal.id)||null}));
    const total = transformed.reduce((sum: number, p: any) => sum + (p.amount || 0), 0);
    const count = transformed.length;
    const accepted = transformed.filter((p: any) => p.status === 'accepted').length;
    const pending = transformed.filter((p: any) => ['draft', 'sent', 'viewed'].includes(p.status)).length;
    const winRate = count > 0 ? Math.round((accepted / count) * 100).toString() : '0';

    return NextResponse.json(
      {
        proposals: transformed,
        summary: {
          total,
          count,
          accepted,
          pending,
          winRate,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError || error instanceof RangeError)return NextResponse.json({error:'Invalid proposal data'},{status:400});
    console.error('Get proposals error:', error);
    return NextResponse.json(
      {
        proposals: [],
        summary: { total: 0, count: 0, accepted: 0, pending: 0, winRate: '0' },
      },
      { status: 500 }
    );
  }
}

async function POSTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();

    if (!data.title || !data.clientName || !data.clientEmail) {
      return NextResponse.json(
        { error: 'Title, client name, and client email are required' },
        { status: 400 }
      );
    }

    const parsed=z.object({title:z.string().trim().min(1).max(300),clientName:z.string().trim().min(1).max(200),clientEmail:z.string().trim().email().max(320),status:z.enum(['draft','sent','accepted','declined']).optional(),currency:z.literal('USD').optional()}).parse(data);
    Object.assign(data,parsed);
    const {items:validatedItems,financials}=calculateProposalFinancials(data.items,data);
    const amount=financials.amount;
    const validUntilDays=z.coerce.number().int().min(1).max(3650).parse(data.validDays||data.validUntilDays||30);
    const aiSummary = data.aiSummary || generateAISummary(data.title, data.clientName, validatedItems, amount);
    const aiSuggestions = generateAISuggestions(data.clientName, validatedItems, amount, validUntilDays);
    const now = new Date().toISOString();

    const created = await prisma.$transaction(async tx=>{const proposal=await tx.proposal.create({
      data: {
        userId: user.id,
        proposalNumber:await assignDocumentNumber(tx,user.id,'proposal',data.proposalNumber||data.proposalNum),
        title: data.title,
        clientName: data.clientName,
        clientEmail: data.clientEmail.toLowerCase(),
        clientCompany: data.clientCompany || null,
        clientAddress: data.clientAddress || '',
        amount,
        status: data.status || 'draft',
        date: data.date || now.split('T')[0],
        validUntilDays,
        items: validatedItems,
        scope: data.scope || null,
        terms: data.terms || null,
        aiSummary,
        aiSuggestions,
        createdAt: now,
        updatedAt: now,
      },
    });await writeProposalFinancials(tx,user.id,proposal.id,financials);return withProposalFinancials(proposal,financials);},{timeout:15000});

    return NextResponse.json({
      success: true,
      proposal: transformProposal(created),
      message: 'Proposal created successfully',
    });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError || error instanceof RangeError)return NextResponse.json({error:'Invalid proposal data'},{status:400});
    if((error as any)?.code==='P2002')return NextResponse.json({error:'Proposal number already exists'},{status:409});
    console.error('Create proposal error:', error);
    return NextResponse.json(
      {
        error: 'Failed to create proposal',
      },
      { status: 500 }
    );
  }
}

async function PUTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await request.json();
    if (!data.id) {
      return NextResponse.json({ error: 'Proposal ID is required' }, { status: 400 });
    }
    data.id=z.string().min(1).max(80).regex(/^[a-zA-Z0-9_-]+$/).parse(data.id);

    const changes=z.object({title:z.string().trim().min(1).max(300).optional(),clientName:z.string().trim().min(1).max(200).optional(),clientEmail:z.string().trim().email().max(320).optional(),status:z.enum(['draft','sent','accepted','declined']).optional(),currency:z.literal('USD').optional()}).parse(data);
    Object.assign(data,changes);
    const updated=await prisma.$transaction(async tx=>{
      await tx.$queryRaw`SELECT id FROM proposals WHERE id = ${data.id} AND userid = ${user.id} FOR UPDATE`;
      const current=await tx.proposal.findFirst({where:{id:data.id,userId:user.id}});
      if(!current)return null;
      const previous=await readProposalFinancials(tx,user.id,current.id);
      const financialEdit=data.items!==undefined||data.taxRate!==undefined||data.discountRate!==undefined;
      if(financialEdit&&current.status!=='draft')throw new ProposalFinancialConflictError('Only draft proposal amounts can be edited. Create a new proposal to change issued terms.');
      const computed=financialEdit?calculateProposalFinancials(data.items??(typeof current.items==='string'?JSON.parse(current.items):current.items),data,previous):null;
      const proposal=await tx.proposal.update({where:{id:current.id},data:{
        status:data.status||current.status,title:data.title||current.title,clientName:data.clientName||current.clientName,
        clientEmail:data.clientEmail?data.clientEmail.toLowerCase():current.clientEmail,
        clientCompany:data.clientCompany!==undefined?data.clientCompany:current.clientCompany,
        clientAddress:data.clientAddress!==undefined?data.clientAddress:current.clientAddress,
        ...(computed?{items:computed.items,amount:computed.financials.amount}:{}),
        scope:data.scope!==undefined?data.scope:current.scope,terms:data.terms!==undefined?data.terms:current.terms,updatedAt:new Date().toISOString(),
      }});
      if(computed)await writeProposalFinancials(tx,user.id,current.id,computed.financials);
      return withProposalFinancials(proposal,computed?.financials||previous);
    },{timeout:15000});
    if(!updated)return NextResponse.json({error:'Proposal not found'},{status:404});

    return NextResponse.json({
      success: true,
      proposal: transformProposal(updated),
      message: 'Proposal updated successfully',
    });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError || error instanceof RangeError)return NextResponse.json({error:'Invalid proposal data'},{status:400});
    if(error instanceof ProposalFinancialConflictError)return NextResponse.json({error:error.message},{status:409});
    console.error('Update proposal error:', error);
    return NextResponse.json(
      {
        error: 'Failed to update proposal',
      },
      { status: 500 }
    );
  }
}

async function DELETEHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let id = request.nextUrl.searchParams.get('id');
    if (!id) {
      try {
        const body = await request.json();
        id = body?.id;
      } catch {}
    }

    if (!id) {
      return NextResponse.json({ error: 'Proposal ID is required' }, { status: 400 });
    }

    const deleted = await prisma.$transaction(async tx=>{
      const result=await tx.proposal.deleteMany({where:{id:id!,userId:user.id}});
      if(result.count)await tx.workspaceRecord.deleteMany({where:{userId:user.id,kind:PROPOSAL_FINANCIAL_KIND,id:proposalFinancialRecordId(id!)}});
      return result;
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: 'Proposal not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Proposal deleted successfully',
    });
  } catch (error) {
    if(error instanceof z.ZodError || error instanceof SyntaxError || error instanceof RangeError)return NextResponse.json({error:'Invalid proposal data'},{status:400});
    console.error('Delete proposal error:', error);
    return NextResponse.json(
      {
        error: 'Failed to delete proposal',
      },
      { status: 500 }
    );
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
export const PUT=withWorkspaceAccess(PUTHandler);
export const DELETE=withWorkspaceAccess(DELETEHandler);
