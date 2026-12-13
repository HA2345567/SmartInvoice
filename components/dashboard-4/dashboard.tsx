'use client';

import { CategoryRankChart } from "./category-rank-chart";
import { QuickActions } from "./quick-actions";
import { RefundReturnRateChart } from "./refund-return-rate-chart";
import { RevenueChart } from "./revenue-chart";
import { DashboardStats, Dashboard4Stat } from "./stats";

export interface Dashboard4Props {
  stats: Dashboard4Stat[];
  monthlyData: Array<{ month: string; revenue: number; invoices: number }>;
  distribution: { paid: number; pending: number; draft: number; overdue: number };
  topClients: Array<{ name: string; company?: string; totalAmount: number; totalInvoices: number }>;
}

export function Dashboard4({
  stats,
  monthlyData,
  distribution,
  topClients,
}: Dashboard4Props) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <DashboardStats stats={stats} />
      <RevenueChart monthlyData={monthlyData} />
      <RefundReturnRateChart distribution={distribution} />
      <CategoryRankChart topClients={topClients} />
      <QuickActions />
    </div>
  );
}
