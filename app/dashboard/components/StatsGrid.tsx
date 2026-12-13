'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface StatsGridProps {
  stats: any[];
}

export const StatsGrid = React.memo(({ stats }: StatsGridProps) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => {
        const isPositive = stat.changeType === 'positive';
        const isNegative = stat.changeType === 'negative';

        return (
          <Card
            key={index}
            className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none hover:border-zinc-700/80 transition-colors"
          >
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-zinc-400 truncate">{stat.title}</span>
                <span
                  className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-medium tabular-nums ${
                    isPositive
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : isNegative
                      ? 'bg-rose-500/10 text-rose-400'
                      : 'bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {isPositive && <ArrowUpRight className="w-3 h-3" />}
                  {isNegative && <ArrowDownRight className="w-3 h-3" />}
                  {stat.icon && !isPositive && !isNegative && <stat.icon className="w-3 h-3 mr-0.5" />}
                  <span>{isPositive ? '+8.0%' : isNegative ? '-4.0%' : 'Live'}</span>
                </span>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-semibold tracking-tight text-white tabular-nums">
                  {stat.value}
                </span>
                <span className="text-xs text-zinc-500 truncate">{stat.change}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
});

StatsGrid.displayName = 'StatsGrid';
