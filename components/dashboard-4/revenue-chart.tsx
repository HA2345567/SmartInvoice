'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function RevenueChart({
  monthlyData,
}: {
  monthlyData: Array<{ month: string; revenue: number; invoices: number }>;
}) {
  const data =
    monthlyData && monthlyData.length > 0
      ? monthlyData
      : [
          { month: "Jul", revenue: 0, invoices: 0 },
          { month: "Aug", revenue: 0, invoices: 0 },
          { month: "Sep", revenue: 0, invoices: 0 },
          { month: "Oct", revenue: 0, invoices: 0 },
          { month: "Nov", revenue: 0, invoices: 0 },
          { month: "Dec", revenue: 0, invoices: 0 },
        ];

  return (
    <Card className="col-span-1 lg:col-span-2 bg-[#1c1c1f] border-[#2e3338] rounded-xl shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-white text-sm font-semibold">Revenue Trend</CardTitle>
        <CardDescription className="text-[#939ea9] text-xs">
          Monthly invoiced revenue across your account
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2e3338" vertical={false} />
              <XAxis
                dataKey="month"
                stroke="#71808e"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#71808e"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `$${v}`}
              />
              <Tooltip
                cursor={{ fill: "rgba(110, 121, 232, 0.08)" }}
                contentStyle={{
                  backgroundColor: "#08090a",
                  border: "1px solid #2e3338",
                  borderRadius: "8px",
                  fontSize: "12px",
                  color: "#f7f7f8",
                }}
              />
              <Bar dataKey="revenue" fill="#6e79e8" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
