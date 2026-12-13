'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCw, LayoutGrid } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MacIcon } from '@/components/ui/mac-icon';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Dashboard error:', error);
  }, [error]);

  return (
    <div className="min-h-[60dvh] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-lg border border-zinc-800/80 bg-dashboard-surface p-7 text-center space-y-5">
        <div className="flex justify-center">
          <MacIcon icon={AlertTriangle} tint="amber" size="lg" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-white">Couldn&apos;t load this workspace view</h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            A temporary error interrupted rendering. Retry or return to the main dashboard.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          <Button
            onClick={() => reset()}
            className="bg-white text-zinc-950 hover:bg-zinc-200 h-10 px-4 text-xs font-medium"
          >
            <RotateCw className="w-3.5 h-3.5 mr-1.5" />
            Retry
          </Button>
          <Link href="/dashboard">
            <Button variant="outline" className="border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 h-10 px-4 text-xs">
              <LayoutGrid className="w-3.5 h-3.5 mr-1.5" />
              Dashboard
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
