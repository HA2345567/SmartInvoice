'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function RefundReturnRateChart({
  distribution,
}: {
  distribution: { paid: number; pending: number; draft: number; overdue: number };
}) {
  const total =
    distribution.paid + distribution.pending + distribution.draft + distribution.overdue;
  const collectionRate = total > 0 ? Math.round((distribution.paid / total) * 100) : 0;

  const data = [
    { stage: "Draft", count: distribution.draft },
    { stage: "Sent", count: distribution.pending },
    { stage: "Overdue", count: distribution.overdue },
    { stage: "Paid", count: distribution.paid },
  ];

  return (
    <Card className="col-span-1 lg:col-span-2 bg-[#1c1c1f] border-[#2e3338] rounded-xl shadow-none">
      <CardHeader className="pb-2 flex flex-row items-start justify-between">
        <div>
          <CardTitle className="text-white text-sm font-semibold">Collection Pipeline</CardTitle>
          <CardDescription className="text-[#939ea9] text-xs">
            Invoice status breakdown ({total} total)
          </CardDescription>
        </div>
        <span className="text-lg font-semibold text-white tabular-nums">{collectionRate}%</span>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="dash4Pipeline" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3338" vertical={false} />
              <XAxis
                dataKey="stage"
                stroke="#71808e"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis stroke="#71808e" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#08090a",
                  border: "1px solid #2e3338",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#f7f7f8",
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#22c55e"
                strokeWidth={2}
                fill="url(#dash4Pipeline)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
