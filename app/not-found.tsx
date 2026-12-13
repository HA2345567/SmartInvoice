import Link from 'next/link';
import { FileQuestion, ArrowLeft, Plus } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-[100dvh] bg-[#08090a] text-white flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-zinc-800/80 bg-[#1c1c1f] p-8 text-center space-y-5">
        <div className="flex justify-center">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-[11px] border border-[#A5A3FF]/30 bg-gradient-to-b from-[#6E6CE8] to-[#4B49C8] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(0,0,0,0.35)]">
            <FileQuestion className="w-5 h-5" strokeWidth={1.75} />
          </span>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">404 — Page Not Found</p>
          <h1 className="text-2xl font-semibold tracking-tight text-white">We couldn&apos;t find that page</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            The link may be outdated or moved. You can return to the dashboard or create a new invoice right away.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 h-11 px-5 text-xs font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
            Back Home
          </Link>
          <Link
            href="/dashboard/create"
            className="inline-flex items-center justify-center rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 h-11 px-5 text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Create Invoice
          </Link>
        </div>
      </div>
    </main>
  );
}
