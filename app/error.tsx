'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-[#08090a] text-white flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-3xl font-bold mb-2">Something went wrong</h1>
      <p className="text-zinc-400 max-w-md mb-6">
        An unexpected error occurred while rendering this page. You can try again or return to the dashboard.
      </p>
      <div className="flex gap-3">
        <Button onClick={reset} className="bg-[#6e79e8] text-black hover:bg-[#7e88ee] font-semibold">
          Try again
        </Button>
        <Button asChild variant="outline" className="border-zinc-700 text-zinc-200">
          <Link href="/">Go home</Link>
        </Button>
      </div>
    </div>
  );
}
