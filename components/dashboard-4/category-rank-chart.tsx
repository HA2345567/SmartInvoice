'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function CategoryRankChart({
  topClients,
}: {
  topClients: Array<{ name: string; company?: string; totalAmount: number; totalInvoices: number }>;
}) {
  const list = topClients?.slice(0, 5) || [];
  const maxAmount = Math.max(...list.map((c) => c.totalAmount || 0), 1);

  return (
    <Card className="col-span-1 lg:col-span-2 bg-[#1c1c1f] border-[#2e3338] rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-sm font-semibold">Top Clients by Revenue</CardTitle>
        <CardDescription className="text-[#939ea9] text-xs">
          Highest-billing accounts in your workspace
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3.5 pt-0">
        {list.length === 0 ? (
          <p className="text-xs text-[#939ea9] py-8 text-center">
            No client revenue recorded yet. Create your first invoice to see rankings.
          </p>
        ) : (
          list.map((client, idx) => {
            const pct = Math.max(6, Math.round((client.totalAmount / maxAmount) * 100));
            return (
              <div key={`${client.name}-${idx}`} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-white truncate pr-3">
                    {client.company || client.name}
                  </span>
                  <span className="tabular-nums text-[#bbc2c9] font-medium shrink-0">
                    ${Number(client.totalAmount || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#2e3338] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6e79e8]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
