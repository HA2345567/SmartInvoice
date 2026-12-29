'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  CirclePlus,
  Clock3,
  DollarSign,
  Play,
  Search,
  Square,
  Timer,
  Wallet,
} from 'lucide-react';
import { InlineRowsSkeleton } from '@/components/ui/dashboard-skeletons';
import { WorkspacePageHeader } from '../components/WorkspacePageHeader';
import { useAuth } from '@/contexts/AuthContext';
import { useWorkspaceProfile } from '@/hooks/useWorkspaceProfile';
import { isActorsTimeEntry } from '@/lib/time-entry-access';

type Project = { id: string; name: string };
type Task = { id: string; title: string; projectId: string };
type Entry = {
  id: string;
  userId: string;
  trackedBy?: string | null;
  projectId: string;
  taskId?: string | null;
  description?: string | null;
  startedAt: string;
  stoppedAt?: string | null;
  durationSeconds: number;
  hourlyRate?: number | string | null;
  billable: boolean;
  invoiced: boolean;
  project: Project;
  task?: { id: string; title: string } | null;
};

const durationLabel = (seconds: number) =>
  `${Math.floor(seconds / 3600).toString().padStart(2, '0')}:${Math.floor((seconds % 3600) / 60)
    .toString()
    .padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

const money = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);

export default function TimePage() {
  const { session, user } = useAuth();
  const workspace = useWorkspaceProfile(user?.id);
  const canWrite = workspace.role === 'owner' || workspace.role === 'editor';
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unbilled' | 'invoiced'>('all');
  const [form, setForm] = useState({ projectId: '', taskId: '', description: '', hourlyRate: '' });

  const headers = useCallback((): Record<string, string> => {
    const token =
      session?.access_token ||
      (typeof window !== 'undefined' ? localStorage.getItem('auth-token') || localStorage.getItem('token') : '');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [session?.access_token]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [projectRes, taskRes, entryRes] = await Promise.all([
        fetch('/api/projects', { credentials: 'include', headers: headers() }),
        fetch('/api/tasks', { credentials: 'include', headers: headers() }),
        fetch('/api/time', { credentials: 'include', headers: headers() }),
      ]);
      if (!projectRes.ok || !taskRes.ok || !entryRes.ok) {
        throw new Error('Time tracking data could not be loaded.');
      }
      setProjects(await projectRes.json());
      setTasks(await taskRes.json());
      setEntries(await entryRes.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Time tracking data could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [headers]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const active = entries.find((entry) => !entry.stoppedAt && isActorsTimeEntry(entry, user?.id));
  const selectedTasks = tasks.filter((task) => task.projectId === form.projectId);
  const elapsed = (entry: Entry) =>
    entry.stoppedAt ? entry.durationSeconds : Math.max(0, Math.floor((now - Date.parse(entry.startedAt)) / 1000));

  const totalSeconds = entries.reduce((sum, entry) => sum + elapsed(entry), 0);
  const trackedHours = totalSeconds / 3600;
  const billableValue = entries.reduce(
    (sum, entry) => sum + (entry.billable ? (elapsed(entry) / 3600) * (Number(entry.hourlyRate) || 0) : 0),
    0
  );
  const unbilledCount = entries.filter((entry) => !entry.invoiced && entry.billable).length;
  const invoicedCount = entries.filter((entry) => entry.invoiced).length;
  const todayEntries = useMemo(
    () => entries.filter((entry) => new Date(entry.startedAt).toDateString() === new Date().toDateString()),
    [entries]
  );

  const visibleEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filter === 'unbilled' && (entry.invoiced || !entry.billable)) return false;
      if (filter === 'invoiced' && !entry.invoiced) return false;
      if (!q) return true;
      return `${entry.description || ''} ${entry.project?.name || ''} ${entry.task?.title || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [entries, filter, query]);

  async function startTimer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite) {
      setError('An editor or owner role is required to record time.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/time', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...headers() },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Timer could not be started.');
      setEntries((current) => [result, ...current]);
      setForm({ projectId: '', taskId: '', description: '', hourlyRate: '' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Timer could not be started.');
    } finally {
      setSaving(false);
    }
  }

  async function invoiceEntry(entry: Entry) {
    if (!canWrite) {
      setError('An editor or owner role is required to invoice time.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/time/invoice', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...headers() },
        body: JSON.stringify({ projectId: entry.projectId, entryIds: [entry.id], idempotencyKey: entry.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to invoice time');
      setEntries((current) => current.map((item) => (item.id === entry.id ? { ...item, invoiced: true } : item)));
      window.location.assign(`/dashboard/create?edit=${encodeURIComponent(result.invoice.id)}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to invoice time');
    } finally {
      setSaving(false);
    }
  }

  async function stopTimer() {
    if (!active || !canWrite) return;
    setSaving(true);
    setError('');
    try {
      const response = await fetch(`/api/time/${active.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: headers(),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Timer could not be stopped.');
      setEntries((current) => current.map((entry) => (entry.id === result.id ? result : entry)));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Timer could not be stopped.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="workspace-page w-full min-w-0 space-y-5">
      <WorkspacePageHeader
        title="Time tracking"
        description="Track billable work and keep every hour connected to your projects."
        actions={
          <Link
            href="/dashboard/reports/time"
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/10 bg-[#171717] px-4 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-[#222222] hover:text-white"
          >
            <BarChart3 className="h-3.5 w-3.5" />
            Time report
          </Link>
        }
      />

      {error && (
        <p role="alert" className="rounded-2xl border border-red-900/60 bg-red-950/30 px-4 py-3 text-xs text-red-200">
          {error}
        </p>
      )}
      {workspace.role === 'viewer' && (
        <p role="status" className="rounded-2xl border border-white/10 bg-[#171717] px-4 py-3 text-xs text-zinc-400">
          Viewer access: review time entries here. An editor or owner records and invoices time.
        </p>
      )}

      {/* 4-card KPI strip matching other SmartInvoice pages */}
      <section className="time-tracker-grid grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Tracked', value: `${trackedHours.toFixed(1)}h`, sub: 'Across recent entries', icon: Clock3 },
          { label: 'Billable value', value: billableValue ? money(billableValue) : '$0', sub: 'At logged hourly rates', icon: DollarSign },
          { label: 'Today', value: String(todayEntries.length), sub: 'Time entries logged', icon: Activity },
          { label: 'Ready to invoice', value: String(unbilledCount), sub: 'Unbilled entries', icon: Wallet },
        ].map(({ label, value, sub, icon: Icon }) => (
          <div key={label} className="rounded-[26px] bg-[#171717] p-5">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs">{label}</span>
              <Icon className="h-4 w-4 text-zinc-500" strokeWidth={1.7} />
            </div>
            <p className="mt-3 text-[28px] font-semibold leading-tight tracking-tight tabular-nums text-zinc-50">
              {value}
            </p>
            <p className="mt-1.5 text-[11px] text-zinc-500">{sub}</p>
          </div>
        ))}
      </section>

      {/* Primary Timer card */}
      <section className="rounded-[26px] bg-[#171717] p-6 sm:p-7">
        {active ? (
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Timer running
              </span>
              <h2 className="truncate text-xl font-semibold text-zinc-50">
                {active.description || active.task?.title || 'Focused work'}
              </h2>
              <p className="text-xs text-zinc-400">
                {active.project?.name}
                {active.task ? ` · ${active.task.title}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <p className="font-mono text-4xl font-semibold tracking-tight tabular-nums text-zinc-50 sm:text-5xl">
                {durationLabel(elapsed(active))}
              </p>
              <button
                onClick={() => void stopTimer()}
                disabled={saving || !canWrite}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-red-500/15 px-5 text-xs font-semibold text-red-200 ring-1 ring-inset ring-red-400/30 transition hover:bg-red-500/25 disabled:opacity-50"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop timer
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={startTimer} className="space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-zinc-100">Start a timer</h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Choose a project first so every session stays organized and billable.
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#242424] text-zinc-400">
                <Timer className="h-4 w-4" strokeWidth={1.7} />
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_130px_auto] md:items-end">
              <label className="min-w-0 text-[11px] font-medium text-zinc-400">
                Project
                <select
                  required
                  value={form.projectId}
                  onChange={(e) => setForm({ ...form, projectId: e.target.value, taskId: '' })}
                  className="mt-1.5 h-10 w-full rounded-full border border-white/10 bg-[#111111] px-4 py-0 text-xs leading-10 text-zinc-200 outline-none transition hover:border-white/20 focus:border-white/30"
                >
                  <option value="" disabled>
                    Select a project
                  </option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id} className="bg-[#1b1b1b]">
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="min-w-0 text-[11px] font-medium text-zinc-400">
                Task <span className="font-normal text-zinc-600">(optional)</span>
                <select
                  value={form.taskId}
                  onChange={(e) => setForm({ ...form, taskId: e.target.value })}
                  disabled={!form.projectId}
                  className="mt-1.5 h-10 w-full rounded-full border border-white/10 bg-[#111111] px-4 py-0 text-xs leading-10 text-zinc-200 outline-none transition hover:border-white/20 focus:border-white/30 disabled:opacity-50"
                >
                  <option value="" className="bg-[#1b1b1b]">
                    No task
                  </option>
                  {selectedTasks.map((task) => (
                    <option key={task.id} value={task.id} className="bg-[#1b1b1b]">
                      {task.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="min-w-0 text-[11px] font-medium text-zinc-400">
                What are you working on?
                <input
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="e.g. Homepage wireframes"
                  className="mt-1.5 h-10 w-full rounded-full border border-white/10 bg-[#111111] px-4 text-xs leading-none text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-white/20 focus:border-white/30"
                />
              </label>

              <label className="min-w-0 text-[11px] font-medium text-zinc-400">
                Hourly rate ($)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.hourlyRate}
                  onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })}
                  placeholder="0.00"
                  className="mt-1.5 h-10 w-full rounded-full border border-white/10 bg-[#111111] px-4 text-xs leading-none tabular-nums text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-white/20 focus:border-white/30"
                />
              </label>

              <button
                disabled={saving || !projects.length || !canWrite}
                className="runey-primary h-10 shrink-0 px-5"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {saving ? 'Starting…' : 'Start timer'}
              </button>
            </div>

            {!projects.length && (
              <p className="text-xs text-zinc-500">
                No projects yet.{' '}
                <Link href="/dashboard/projects" className="text-zinc-200 underline underline-offset-4 hover:text-white">
                  Create a project first
                </Link>
              </p>
            )}
          </form>
        )}
      </section>

      {/* Time entries history card */}
      <section className="overflow-hidden rounded-[26px] bg-[#171717]">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">Time entries</h2>
            <p className="mt-1 text-xs text-zinc-500">
              {entries.length} logged · {unbilledCount} unbilled · {invoicedCount} invoiced
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-white/10 bg-[#111111] p-0.5">
              {([
                { key: 'all', label: 'All' },
                { key: 'unbilled', label: 'Unbilled' },
                { key: 'invoiced', label: 'Invoiced' },
              ] as const).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={filter === tab.key}
                  onClick={() => setFilter(tab.key)}
                  className={`rounded-full px-3 py-1.5 text-[11px] font-medium transition ${
                    filter === tab.key ? 'bg-[#2a2a2c] text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Search time entries"
                placeholder="Search entries..."
                className="h-9 w-full rounded-full border border-white/10 bg-[#111111] pl-9 pr-3.5 text-xs leading-none text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-white/20 focus:border-white/30"
              />
            </div>
          </div>
        </div>

        {loading ? (
          <InlineRowsSkeleton />
        ) : visibleEntries.length ? (
          <div className="divide-y divide-white/[0.05]">
            {visibleEntries.map((entry) => {
              const secs = elapsed(entry);
              const rate = Number(entry.hourlyRate) || 0;
              const value = entry.billable ? (secs / 3600) * rate : 0;
              return (
                <article
                  key={entry.id}
                  className="grid gap-3 px-5 py-4 transition hover:bg-white/[0.02] sm:grid-cols-[minmax(0,1fr)_120px_110px_130px] sm:items-center"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-zinc-100">
                      {entry.description || entry.task?.title || 'Focused work'}
                    </h3>
                    <p className="mt-1 truncate text-xs text-zinc-500">
                      {entry.project?.name}
                      {entry.task ? ` · ${entry.task.title}` : ''} · {new Date(entry.startedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="text-xs text-zinc-400">
                    {entry.stoppedAt ? (
                      new Date(entry.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                        Running
                      </span>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-mono text-sm font-medium tabular-nums text-zinc-100">{durationLabel(secs)}</p>
                    {rate > 0 && <p className="mt-0.5 text-[11px] tabular-nums text-zinc-500">{money(value)}</p>}
                  </div>

                  <div className="flex sm:justify-end">
                    {entry.invoiced ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#222224] px-3 py-1 text-[11px] text-zinc-400">
                        <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                        Invoiced
                      </span>
                    ) : entry.stoppedAt && entry.billable && canWrite ? (
                      <button
                        disabled={saving}
                        onClick={() => void invoiceEntry(entry)}
                        className="inline-flex h-8 items-center rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-40"
                      >
                        Create invoice
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="runey-empty">
            <span className="runey-empty-icon">
              <CirclePlus />
            </span>
            <h2>{entries.length ? 'No matching entries' : 'Your work hours will show here'}</h2>
            <p>
              {entries.length
                ? 'Try clearing your search or switching the filter tab.'
                : 'Start a timer on a project and every session will stay connected to your client work.'}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
