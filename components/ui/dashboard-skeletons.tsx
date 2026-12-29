import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

function LoadingFrame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="status" aria-label={label} aria-busy="true" className="w-full min-w-0 space-y-5">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="min-w-0 space-y-5">{children}</div>
    </div>
  );
}

function Line({ className = '' }: { className?: string }) {
  return <Skeleton className={`h-3 max-w-full rounded-sm ${className}`} />;
}

function PageHeader() {
  return <div className="flex flex-wrap items-center justify-between gap-4">
    <div className="min-w-0 space-y-2.5">
      <Line className="h-7 w-44" />
      <Line className="h-3.5 w-64" />
    </div>
    <div className="flex gap-2"><Line className="h-9 w-20 rounded-full" /><Line className="h-9 w-24 rounded-full" /></div>
  </div>;
}

const panel = 'rounded-2xl border border-zinc-800 bg-zinc-900/45';

function SummaryCards({ count = 4 }: { count?: number }) {
  return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    {Array.from({ length: count }, (_, i) => <div key={i} className={`${panel} space-y-4 p-4`}>
      <Line className="w-20" /><Line className="h-7 w-24" /><Line className="w-16 opacity-60" />
    </div>)}
  </div>;
}

function Rows() {
  return <div className="divide-y divide-zinc-800">
    {Array.from({ length: 5 }, (_, i) => <div key={i} className="flex items-center gap-3 py-4">
      <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1 space-y-2"><Line className="w-32" /><Line className="w-40 opacity-60" /></div>
      <Line className="hidden h-5 w-16 rounded-full sm:block" />
    </div>)}
  </div>;
}

export function DashboardOverviewSkeleton() {
  return <LoadingFrame label="Loading dashboard">
    <PageHeader />
    <SummaryCards count={4} />
    <div className={`${panel} space-y-5 p-5`}>
      <Line className="w-24" /><Line className="h-7 w-32" />
      <div className="flex h-48 items-end gap-2 sm:h-64">
        {[35, 49, 40, 58, 52, 69, 59, 75, 63, 82, 74, 92].map((height, i) =>
          <Skeleton key={i} style={{ height: height + '%' }} className="min-w-0 flex-1 rounded-t-md opacity-70" />)}
      </div>
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      {[0, 1].map(i => <div key={i} className={`${panel} p-5`}><Line className="mb-3 h-4 w-28" /><Rows /></div>)}
    </div>
  </LoadingFrame>;
}

export function TableDirectorySkeleton() {
  return <LoadingFrame label="Loading directory">
    <PageHeader /><SummaryCards />
    <div className={`${panel} p-4 sm:p-5`}>
      <div className="mb-3 flex flex-wrap justify-between gap-3">
        <Line className="h-9 w-56 rounded-full" /><Line className="h-9 w-24 rounded-full" />
      </div>
      <Rows />
    </div>
  </LoadingFrame>;
}

export function CardGridSkeleton() {
  return <LoadingFrame label="Loading cards">
    <PageHeader />
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }, (_, i) => <div key={i} className={`${panel} space-y-5 p-4`}>
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2"><Line className="w-28" /><Line className="w-36 opacity-60" /></div>
        </div>
        <div className="border-t border-zinc-800 pt-4"><Line className="h-5 w-24" /></div>
      </div>)}
    </div>
  </LoadingFrame>;
}

export function SettingsFormSkeleton() {
  return <LoadingFrame label="Loading settings">
    <div className="grid gap-5 md:grid-cols-[190px_minmax(0,1fr)]">
      <div className={`${panel} hidden space-y-3 p-3 md:block`}>
        {Array.from({ length: 8 }, (_, i) => <Line key={i} className="h-8 w-full rounded-lg" />)}
      </div>
      <div className="min-w-0 space-y-5">
        <PageHeader />
        <div className={`${panel} space-y-5 p-5`}>
          <Line className="h-5 w-36" />
          <div className="grid gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => <div key={i} className="space-y-2">
              <Line className="w-20" /><Line className="h-10 w-full rounded-lg" />
            </div>)}
          </div>
        </div>
      </div>
    </div>
  </LoadingFrame>;
}

export function SplitStudioSkeleton() {
  return <LoadingFrame label="Loading invoice editor">
    <div className="flex flex-wrap justify-between gap-2">
      <Line className="h-9 w-28 rounded-full" /><Line className="h-9 w-36 rounded-full" />
    </div>
    <div className="mx-auto w-full max-w-[760px] rounded-2xl bg-zinc-100 p-5 sm:p-8">
      <div className="flex justify-between"><Line className="h-7 w-28 bg-zinc-300" /><Skeleton className="h-9 w-9 rounded-xl bg-zinc-300" /></div>
      <div className="mt-10 grid grid-cols-2 gap-5">
        {[0, 1].map(i => <div key={i} className="space-y-3">
          <Line className="w-12 bg-zinc-300" />
          {[0, 1, 2, 3].map(j => <Line key={j} className="w-full bg-zinc-300/70" />)}
        </div>)}
      </div>
      <div className="mt-10 space-y-4 border-t border-zinc-300 pt-5">
        {[0, 1, 2, 3].map(i => <Line key={i} className="h-4 w-full bg-zinc-300/70" />)}
      </div>
    </div>
  </LoadingFrame>;
}

export function InlineRowsSkeleton() {
  return <LoadingFrame label="Loading entries"><div className="px-4"><Rows /></div></LoadingFrame>;
}

export function AuthFormSkeleton() {
  return <LoadingFrame label="Loading sign in">
    <div className="mx-auto mt-12 w-full max-w-md space-y-5 rounded-2xl border border-zinc-800 bg-zinc-900 p-6">
      <Line className="h-7 w-40" /><Line className="w-56 opacity-60" />
      {[0, 1].map(i => <div key={i} className="space-y-2"><Line className="w-20" /><Line className="h-11 w-full rounded-lg" /></div>)}
      <Line className="h-11 w-full rounded-full" />
    </div>
  </LoadingFrame>;
}

export function PublicPageSkeleton() {
  return <LoadingFrame label="Loading page">
    <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-5">
      <Line className="h-6 w-36" /><Line className="h-9 w-24 rounded-full" />
    </div>
    <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-5 py-14">
      <Line className="h-7 w-52 rounded-full" />
      <Line className="h-10 w-72" /><Line className="h-10 w-64" />
      <Line className="h-4 w-80 opacity-60" /><Line className="h-10 w-40 rounded-full" />
    </div>
  </LoadingFrame>;
}

export function WorkspaceShellSkeleton({ pathname }: { pathname: string }) {
  const content = pathname === '/dashboard/create' ? <SplitStudioSkeleton />
    : pathname.startsWith('/dashboard/settings') ? <SettingsFormSkeleton />
    : /\/dashboard\/(clients|projects|products|proposals|pages)/.test(pathname) ? <CardGridSkeleton />
    : pathname === '/dashboard' ? <DashboardOverviewSkeleton /> : <TableDirectorySkeleton />;
  return <div className="min-h-screen bg-[#212121] text-zinc-100">
    <div aria-hidden="true" className="fixed inset-y-0 left-0 hidden w-[72px] border-r border-zinc-800 bg-zinc-900 p-4 lg:block">
      <Skeleton className="mx-auto mb-7 h-7 w-7 rounded-lg" />
      <Skeleton className="mx-auto mb-5 h-9 w-9 rounded-full" />
      <div className="space-y-3">{Array.from({ length: 9 }, (_, i) => <Skeleton key={i} className="h-8 w-full rounded-lg" />)}</div>
      <Skeleton className="absolute bottom-5 left-5 h-8 w-8 rounded-full" />
    </div>
    <div className="lg:pl-[72px]">
      <div aria-hidden="true" className="flex h-16 items-center justify-end gap-2 border-b border-zinc-800 px-6">
        <Skeleton className="h-8 w-28 rounded-full" /><Skeleton className="h-8 w-8 rounded-full" />
      </div>
      <div className="min-w-0 p-4 sm:p-6">{content}</div>
    </div>
  </div>;
}
