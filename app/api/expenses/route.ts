import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {expenseInput} from '@/lib/expense-input';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { prisma } from '@/lib/prisma';

const CreateExpenseSchema = expenseInput;

const UpdateExpenseSchema = CreateExpenseSchema.extend({
  id: z.string().trim().min(1).max(80),
});

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function categorizeExpense(description: string, vendor?: string): { category: string; subcategory?: string } {
  const text = `${description} ${vendor || ''}`.toLowerCase();

  if (text.match(/flight|airline|uber|lyft|taxi|hotel|motel|airbnb|booking|travel|train|bus|metro|parking|gas|fuel|petrol|diesel/)) {
    if (text.match(/uber|lyft|taxi/)) return { category: 'Travel', subcategory: 'Ride Sharing' };
    if (text.match(/hotel|motel|airbnb/)) return { category: 'Travel', subcategory: 'Lodging' };
    if (text.match(/flight|airline/)) return { category: 'Travel', subcategory: 'Flights' };
    if (text.match(/gas|fuel|petrol|diesel/)) return { category: 'Travel', subcategory: 'Fuel' };
    if (text.match(/parking/)) return { category: 'Travel', subcategory: 'Parking' };
    return { category: 'Travel', subcategory: 'Transportation' };
  }

  if (text.match(/restaurant|cafe|coffee|starbucks|mcdonald|pizza|burger|sushi|food|lunch|dinner|breakfast|grocery|supermarket|walmart|costco|whole foods/)) {
    if (text.match(/grocery|supermarket|walmart|costco/)) return { category: 'Food', subcategory: 'Groceries' };
    if (text.match(/coffee|starbucks|cafe/)) return { category: 'Food', subcategory: 'Coffee' };
    return { category: 'Food', subcategory: 'Dining' };
  }

  if (text.match(/office|desk|chair|computer|laptop|monitor|keyboard|mouse|printer|paper|pen|supplies|ikea|staples/)) {
    if (text.match(/computer|laptop|monitor|keyboard|mouse/)) return { category: 'Equipment', subcategory: 'Hardware' };
    if (text.match(/printer|paper|pen|supplies/)) return { category: 'Office', subcategory: 'Supplies' };
    return { category: 'Office', subcategory: 'Furniture' };
  }

  if (text.match(/software|subscription|saaS|monthly|annual|license|adobe|microsoft|google|aws|azure|domain|hosting|server/)) {
    if (text.match(/domain|hosting|server|aws|azure/)) return { category: 'Software', subcategory: 'Infrastructure' };
    return { category: 'Software', subcategory: 'Subscription' };
  }

  if (text.match(/marketing|advertising|ad|facebook|google ads|instagram|linkedin|twitter|social media|seo|sem/)) {
    return { category: 'Marketing', subcategory: 'Advertising' };
  }

  if (text.match(/legal|attorney|lawyer|consultant|accountant|tax|audit|insurance/)) {
    if (text.match(/legal|attorney|lawyer/)) return { category: 'Professional', subcategory: 'Legal' };
    if (text.match(/accountant|tax|audit/)) return { category: 'Professional', subcategory: 'Accounting' };
    if (text.match(/insurance/)) return { category: 'Professional', subcategory: 'Insurance' };
    return { category: 'Professional', subcategory: 'Consulting' };
  }

  return { category: 'Other', subcategory: 'General' };
}

function transformExpense(data: any): any {
  if (!data) return null;
  return {
    id: data.id,
    userId: data.userId,
    description: data.description,
    amount: Number(data.amount || 0),
    date: data.date,
    category: data.category,
    subcategory: data.subcategory,
    vendor: data.vendor,
    paymentMethod: data.paymentMethod,
    projectId: data.projectId,
    vendorDomain: data.vendorDomain,
    receiptUrl: data.receiptUrl,
    notes: data.notes,
    isRecurring: data.isRecurring,
    recurringFrequency: data.recurringFrequency,
    aiCategorized: data.aiCategorized,
    currency: data.currency || 'USD',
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
    const category = searchParams.get('category');

    const expenses = await prisma.expense.findMany({
      where: {
        userId: user.id,
        ...(category && category !== 'all' ? { category } : {}),
      },
      orderBy: { date: 'desc' },
    });

    const transformed = expenses.map(transformExpense);
    const count = transformed.length;
    const total = transformed.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0);
    const categoryBreakdown = transformed.reduce((acc: any, exp: any) => {
      const cat = exp.category || 'Other';
      acc[cat] = (acc[cat] || 0) + (exp.amount || 0);
      return acc;
    }, {});

    return NextResponse.json(
      {
        expenses: transformed,
        summary: {
          total,
          count,
          categoryBreakdown,
        },
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Get expenses error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch expenses' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  }
}

async function POSTHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const text = await request.text();
    if (Buffer.byteLength(text) > 1600000) return NextResponse.json({error:'Expense request is too large'},{status:413});
    let raw: unknown; try { raw = JSON.parse(text); } catch { raw = null; }
    const parsed = CreateExpenseSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid expense data' }, { status: 400 });
    }
    const data = parsed.data;
    const amount = data.amount;
    if (data.projectId && !await prisma.project.findFirst({where:{id:data.projectId,userId:user.id},select:{id:true}})) {
      return NextResponse.json({error:'Project not found in this workspace'},{status:400});
    }

    const autoCategory = categorizeExpense(data.description, data.vendor || undefined);
    const category = data.category || autoCategory.category;
    const subcategory = data.subcategory || autoCategory.subcategory;
    const now = new Date().toISOString();

    const created = await prisma.expense.create({
      data: {
        userId: user.id,
        description: data.description,
        amount,
        date: data.date || now.split('T')[0],
        category,
        subcategory: subcategory || null,
        vendor: data.vendor || null,
        projectId: data.projectId || null,
        vendorDomain: data.vendorDomain || null,
        paymentMethod: data.paymentMethod || null,
        receiptUrl: data.receiptUrl || null,
        notes: data.notes || null,
        isRecurring: data.isRecurring ?? false,
        recurringFrequency: data.recurringFrequency || null,
        aiCategorized: data.aiCategorized ?? false,
        currency: data.currency || 'USD',
        createdAt: now,
        updatedAt: now,
      },
    });

    return NextResponse.json({
      success: true,
      expense: transformExpense(created),
      message: 'Expense created successfully',
    });
  } catch (error) {
    console.error('Create expense error:', error);
    return NextResponse.json(
      { error: 'Failed to create expense' },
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

    const text = await request.text();
    if (Buffer.byteLength(text) > 1600000) return NextResponse.json({error:'Expense request is too large'},{status:413});
    let raw: unknown; try { raw = JSON.parse(text); } catch { raw = null; }
    const parsed = UpdateExpenseSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid expense data' }, { status: 400 });
    }
    const data = parsed.data;
    const amount = data.amount;
    if (data.projectId && !await prisma.project.findFirst({where:{id:data.projectId,userId:user.id},select:{id:true}})) {
      return NextResponse.json({error:'Project not found in this workspace'},{status:400});
    }

    const existing = await prisma.expense.findFirst({
      where: { id: data.id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Expense not found or unauthorized' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const updated = await prisma.expense.update({
      where: { id: data.id },
      data: {
        description: data.description,
        amount,
        currency: data.currency || 'USD',
        category: data.category ?? existing.category,
        subcategory: data.subcategory !== undefined ? (data.subcategory || null) : existing.subcategory,
        date: data.date ?? existing.date,
        vendor: data.vendor !== undefined ? (data.vendor || null) : existing.vendor,
        projectId: data.projectId !== undefined ? (data.projectId || null) : existing.projectId,
        vendorDomain: data.vendorDomain !== undefined ? (data.vendorDomain || null) : existing.vendorDomain,
        paymentMethod: data.paymentMethod !== undefined ? (data.paymentMethod || null) : existing.paymentMethod,
        receiptUrl: data.receiptUrl !== undefined ? (data.receiptUrl || null) : existing.receiptUrl,
        notes: data.notes !== undefined ? (data.notes || null) : existing.notes,
        isRecurring: data.isRecurring ?? existing.isRecurring ?? false,
        recurringFrequency: data.recurringFrequency !== undefined ? (data.recurringFrequency || null) : existing.recurringFrequency,
        aiCategorized: data.aiCategorized ?? existing.aiCategorized ?? false,
        updatedAt: now,
      },
    });

    return NextResponse.json({
      success: true,
      expense: transformExpense(updated),
      message: 'Expense updated successfully',
    });
  } catch (error) {
    console.error('Update expense error:', error);
    return NextResponse.json(
      { error: 'Failed to update expense' },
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

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Expense ID is required' }, { status: 400 });
    }

    const deleted = await prisma.expense.deleteMany({
      where: { id, userId: user.id },
    });

    if (deleted.count === 0) {
      return NextResponse.json({ error: 'Expense not found or unauthorized' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Expense deleted successfully',
    });
  } catch (error) {
    console.error('Delete expense error:', error);
    return NextResponse.json(
      { error: 'Failed to delete expense' },
      { status: 500 }
    );
  }
}

export const GET=withWorkspaceAccess(GETHandler);
export const POST=withWorkspaceAccess(POSTHandler);
export const PUT=withWorkspaceAccess(PUTHandler);
export const DELETE=withWorkspaceAccess(DELETEHandler);
