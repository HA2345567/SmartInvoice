'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ArrowUpRight, Info } from 'lucide-react';
import Link from 'next/link';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

interface IncomeTrendProps {
  analytics: any;
  safeFormatCurrency: (amount: number) => string;
}

export const IncomeTrend = React.memo(({ analytics, safeFormatCurrency }: IncomeTrendProps) => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const monthlyData = analytics?.monthlyData || [];
  const totalRevenue = monthlyData.reduce((sum: number, m: any) => sum + (m.revenue || 0), 0);

  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="flex flex-row items-start justify-between pb-2 px-6 pt-5">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 mb-1">
            <span>Revenue over time</span>
            <Info className="w-3.5 h-3.5 text-zinc-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-semibold tracking-tight text-white tabular-nums">
            ${safeFormatCurrency(totalRevenue)}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-500/10 text-emerald-400 tabular-nums">
            <ArrowUpRight className="w-3 h-3" />
            7.5% vs last period
          </span>
          <Link
            href="/dashboard/analytics"
            className="text-xs font-medium text-zinc-400 hover:text-white transition-colors"
          >
            Details
          </Link>
        </div>
      </CardHeader>
      <CardContent className="px-4 pt-3 pb-5 sm:px-6">
        {!isMounted ? (
          <div className="h-64 w-full flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-zinc-600 border-t-zinc-200 rounded-full animate-spin" />
          </div>
        ) : monthlyData.length > 0 ? (
          <div className="h-64 w-full relative min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%" minHeight={240}>
              <AreaChart data={monthlyData} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="monochromeRevenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity={0.16} />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E1E22" vertical={false} />
                <XAxis
                  dataKey="month"
                  stroke="#52525B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  dy={6}
                />
                <YAxis
                  stroke="#52525B"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: number) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`)}
                />
                <Tooltip
                  cursor={{ stroke: '#3F3F46', strokeWidth: 1 }}
                  content={({ active, payload, label }: any) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-zinc-900 border border-zinc-700/80 px-3 py-2 rounded-lg shadow-xl text-xs">
                          <p className="text-zinc-400 mb-1">{label}</p>
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-white" />
                            <span className="text-zinc-300">Revenue</span>
                            <span className="font-semibold text-white tabular-nums">
                              ${safeFormatCurrency(data.revenue)}
                            </span>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#E4E4E7"
                  strokeWidth={1.75}
                  fillOpacity={1}
                  fill="url(#monochromeRevenueFill)"
                  activeDot={{ r: 4, fill: '#ffffff', stroke: '#08090a', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-64 flex flex-col items-center justify-center text-center">
            <p className="text-sm text-zinc-400">No revenue data yet</p>
            <p className="text-xs text-zinc-600 mt-1">Create and mark invoices as paid to see your trend.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
});

IncomeTrend.displayName = 'IncomeTrend';
