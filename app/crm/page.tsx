import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect, notFound } from 'next/navigation';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { AuthService } from '@/lib/auth';
import { isCrmOwner } from '@/lib/product-events';
import OwnerCrm from '@/components/owner/OwnerCrm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Owner CRM | SmartInvoice', robots: { index: false, follow: false } };

export default async function PrivateOwnerCrm() {
  const cookieStore = await cookies();
  const token = cookieStore.get('auth-token')?.value || cookieStore.get('token')?.value;
  const identity = token ? AuthService.verifyToken(token) : null;
  if (!identity) redirect('/auth/login?redirect=%2Fcrm');
  const user = await AuthService.getUserById(identity.userId);
  if (!user) redirect('/auth/login?redirect=%2Fcrm');
  if (!isCrmOwner(user.email)) notFound();

  return (
    <main className="relative min-h-screen overflow-x-clip bg-[#07080a] text-zinc-100">
      {/* Ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 40% at 50% -10%, rgba(16,185,129,0.12), transparent 70%), radial-gradient(ellipse 40% 30% at 90% 10%, rgba(56,189,248,0.08), transparent 70%), radial-gradient(rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 28px 28px',
        }}
      />

      <div className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.07] py-5">
          <Link href="/" className="group inline-flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] transition group-hover:border-emerald-400/40 group-hover:bg-emerald-500/10">
              <img src="/brand/pixel-s.svg" alt="" width={18} height={18} />
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-white">SmartInvoice</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.14em] text-emerald-400">
                <ShieldCheck size={10} /> Owner Console
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 sm:inline-flex">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 text-[10px] font-bold text-emerald-300">
                {(user.name || user.email).slice(0, 1).toUpperCase()}
              </span>
              {user.name}
            </span>
            <Link
              href="/dashboard"
              className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
            >
              Dashboard
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:bg-white/[0.07] hover:text-white"
            >
              <ArrowLeft size={13} /> Website
            </Link>
          </div>
        </header>

        <OwnerCrm />
      </div>
    </main>
  );
}
