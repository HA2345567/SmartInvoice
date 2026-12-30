import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { DatabaseService } from '@/lib/database';
import {selectReportCurrency} from '@/lib/report-currency-selection';
import {reportCurrency} from '@/lib/report-data';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

async function GETHandler(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { 
        status: 401,
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' }
      });
    }

    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get('type') || 'profit-loss';
    const startDate = searchParams.get('startDate') || new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0];
    const endDate = searchParams.get('endDate') || new Date().toISOString().split('T')[0];

    const [allInvoices, dbExpenses] = await Promise.all([
      DatabaseService.getInvoicesSummary(user.id, { startDate, endDate }),
      DatabaseService.getExpenses(user.id),
    ]);
    const selection=selectReportCurrency([...allInvoices,...dbExpenses],searchParams.get('currency'));
    const {currency,currencies}=selection;
    const invoices=allInvoices.filter(row=>reportCurrency(row)===currency);
    const expenses = (dbExpenses || [])
      .filter((e: any) => {
        const eDate = e.date || '';
        return eDate >= startDate && eDate <= endDate && reportCurrency(e)===currency;
      })
      .map((e: any) => ({
        id: e.id,
        amount: parseFloat(e.amount || 0),
        category: e.category || 'Other',
        date: e.date
      }));

    // Calculate Revenue (Accrual Basis: all non-draft invoices)
    const activeInvoices = (invoices || []).filter((i: any) => i.status !== 'draft');
    const totalRevenue = activeInvoices.reduce((sum: number, i: any) => sum + Number(i.amount) || 0, 0);
    const grossRevenue = activeInvoices.reduce((sum: number, i: any) => sum + Number(i.subtotal) || 0, 0);
    const totalTaxCollected = activeInvoices.reduce((sum: number, i: any) => sum + Number(i.taxAmount) || 0, 0);
    const totalDiscounts = activeInvoices.reduce((sum: number, i: any) => sum + Number(i.discountAmount) || 0, 0);

    // Calculate Expenses by Category
    const expensesByCategory: { [category: string]: number } = {};
    (expenses || []).forEach((e: any) => {
      const cat = e.category || 'Other';
      expensesByCategory[cat] = (expensesByCategory[cat] || 0) + Number(e.amount) || 0;
    });
    const totalExpenses = (expenses || []).reduce((sum: number, e: any) => sum + Number(e.amount) || 0, 0);

    // Calculate Profit/Loss
    const netProfit = totalRevenue - totalExpenses;
    const grossProfit = grossRevenue - totalExpenses;

    // Monthly breakdown
    const monthlyData: { [month: string]: { revenue: number; expenses: number; profit: number } } = {};

    activeInvoices.forEach((i: any) => {
      const month = new Date(i.date || Date.now()).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (!monthlyData[month]) monthlyData[month] = { revenue: 0, expenses: 0, profit: 0 };
      monthlyData[month].revenue += Number(i.amount) || 0;
    });

    (expenses || []).forEach((e: any) => {
      const month = new Date(e.date || Date.now()).toLocaleString('default', { month: 'short', year: 'numeric' });
      if (!monthlyData[month]) monthlyData[month] = { revenue: 0, expenses: 0, profit: 0 };
      monthlyData[month].expenses += Number(e.amount) || 0;
    });

    Object.keys(monthlyData).forEach(month => {
      monthlyData[month].profit = monthlyData[month].revenue - monthlyData[month].expenses;
    });

    // Client revenue breakdown
    const clientRevenue: { [client: string]: number } = {};
    activeInvoices.forEach((i: any) => {
      const client = i.clientName || 'Unknown';
      clientRevenue[client] = (clientRevenue[client] || 0) + Number(i.amount) || 0;
    });

    const topClients = Object.entries(clientRevenue)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 10);

    // Balance Sheet (simplified)
    const paidCash = (invoices || [])
      .filter((i: any) => i.status === 'paid')
      .reduce((sum: number, i: any) => sum + Number(i.amount) || 0, 0);

    const assets = {
      cash: paidCash,
      receivables: (invoices || [])
        .filter((i: any) => ['sent', 'overdue'].includes(i.status))
        .reduce((sum: number, i: any) => sum + Number(i.amount) || 0, 0),
    };

    const liabilities = {
      taxPayable: totalTaxCollected,
    };

    const equity = {
      retainedEarnings: netProfit > 0 ? netProfit : 0,
    };

    const totalAssets = assets.cash + assets.receivables;
    const totalLiabilities = liabilities.taxPayable;
    const totalEquity = equity.retainedEarnings;

    const noStoreHeader = { 'Cache-Control': 'no-store, no-cache, must-revalidate' };

    switch (reportType) {
      case 'profit-loss':
        return NextResponse.json({
          currency,currencies,
          period: { startDate, endDate },
          summary: {
            grossRevenue,
            discounts: totalDiscounts,
            netRevenue: grossRevenue - totalDiscounts,
            taxCollected: totalTaxCollected,
            totalRevenue,
            totalExpenses,
            grossProfit,
            netProfit,
            profitMargin: totalRevenue > 0 ? ((netProfit / totalRevenue) * 100).toFixed(1) : '0',
          },
          expensesByCategory,
          monthlyData: Object.entries(monthlyData).map(([month, data]) => ({ month, ...data })),
          topClients,
        }, { headers: noStoreHeader });

      case 'balance-sheet':
        return NextResponse.json({
          currency,currencies,
          asOf: endDate,
          assets,
          liabilities,
          equity,
          totals: {
            totalAssets,
            totalLiabilities,
            totalEquity,
          },
          balanceCheck: totalAssets === totalLiabilities + totalEquity ? 'Balanced' : 'Check entries',
        }, { headers: noStoreHeader });

      case 'cash-flow':
        return NextResponse.json({
          currency,currencies,
          period: { startDate, endDate },
          operating: {
            netIncome: netProfit,
            adjustments: {
              receivablesChange: -assets.receivables,
              payablesChange: 0,
            },
            operatingCashFlow: netProfit - assets.receivables,
          },
          investing: {
            capitalExpenditure: 0,
            investments: 0,
          },
          financing: {
            loans: 0,
            equity: 0,
          },
          netCashFlow: totalRevenue - totalExpenses - assets.receivables,
          monthlyData: Object.entries(monthlyData).map(([month, data]) => ({ month, ...data })),
        }, { headers: noStoreHeader });

      default:
        return NextResponse.json({ error: 'Invalid report type' }, { status: 400, headers: noStoreHeader });
    }
  } catch (error) {
    console.error('Accounting report error:', error);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}

export const GET=withWorkspaceAccess(GETHandler);
