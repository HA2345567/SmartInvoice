'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, CirclePlus, Clock3, Loader2, Play, Square, Timer, Wallet } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {useWorkspaceProfile} from '@/hooks/useWorkspaceProfile';
import {isActorsTimeEntry} from '@/lib/time-entry-access';

type Project = { id: string; name: string };
type Task = { id: string; title: string; projectId: string };
type Entry = { id: string; userId:string; trackedBy?:string|null; projectId: string; taskId?: string | null; description?: string | null; startedAt: string; stoppedAt?: string | null; durationSeconds: number; hourlyRate?: number | string | null; billable: boolean; invoiced: boolean; project: Project; task?: { id: string; title: string } | null };
const durationLabel = (seconds: number) => `${Math.floor(seconds / 3600).toString().padStart(2, '0')}:${Math.floor((seconds % 3600) / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;

export default function TimePage() {
  const { session,user } = useAuth();
  const workspace=useWorkspaceProfile(user?.id),canWrite=workspace.role==='owner'||workspace.role==='editor';
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState('');
  const [form, setForm] = useState({ projectId: '', taskId: '', description: '', hourlyRate: '' });
  const headers = useCallback((): Record<string, string> => {
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('auth-token') || localStorage.getItem('token') : '');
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
      if (!projectRes.ok || !taskRes.ok || !entryRes.ok) throw new Error('Time tracking data could not be loaded.');
      setProjects(await projectRes.json()); setTasks(await taskRes.json()); setEntries(await entryRes.json());
    } catch (e) { setError(e instanceof Error ? e.message : 'Time tracking data could not be loaded.'); }
    finally { setLoading(false); }
  }, [headers]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  const active = entries.find((entry) => !entry.stoppedAt&&isActorsTimeEntry(entry,user?.id));
  const selectedTasks = tasks.filter((task) => task.projectId === form.projectId);
  const totalSeconds = entries.reduce((sum, entry) => sum + (entry.stoppedAt ? entry.durationSeconds : Math.max(entry.durationSeconds, Math.floor((now - Date.parse(entry.startedAt)) / 1000))), 0);
  const trackedHours = totalSeconds / 3600;
  const unbilled = entries.filter((entry) => !entry.invoiced && entry.billable).length;
  const todayEntries = useMemo(() => entries.filter((entry) => new Date(entry.startedAt).toDateString() === new Date().toDateString()), [entries]);
  const elapsed = (entry: Entry) => entry.stoppedAt ? entry.durationSeconds : Math.max(0, Math.floor((now - Date.parse(entry.startedAt)) / 1000));

  async function startTimer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();if(!canWrite){setError('An editor or owner role is required to record time.');return;} setSaving(true); setError('');
    try {
      const response = await fetch('/api/time', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify(form) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Timer could not be started.');
      setEntries((current) => [result, ...current]); setForm({ projectId: '', taskId: '', description: '', hourlyRate: '' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Timer could not be started.'); }
    finally { setSaving(false); }
  }
  async function invoiceEntry(entry: Entry) {
    if(!canWrite){setError('An editor or owner role is required to invoice time.');return;}
    setSaving(true);setError('');
    try {
      const response=await fetch('/api/time/invoice',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json',...headers()},body:JSON.stringify({projectId:entry.projectId,entryIds:[entry.id],idempotencyKey:entry.id})});
      const result=await response.json();if(!response.ok)throw new Error(result.error||'Unable to invoice time');
      setEntries(current=>current.map(item=>item.id===entry.id?{...item,invoiced:true}:item));
      window.location.assign(`/dashboard/create?edit=${encodeURIComponent(result.invoice.id)}`);
    }catch(e){setError(e instanceof Error?e.message:'Unable to invoice time');}finally{setSaving(false);}
  }
  async function stopTimer() {
    if (!active||!canWrite) return; setSaving(true); setError('');
    try {
      const response = await fetch(`/api/time/${active.id}`, { method: 'PATCH', credentials: 'include', headers: headers() });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Timer could not be stopped.');
      setEntries((current) => current.map((entry) => entry.id === result.id ? result : entry));
    } catch (e) { setError(e instanceof Error ? e.message : 'Timer could not be stopped.'); }
    finally { setSaving(false); }
  }

  return <div className="workspace-page w-full min-w-0 space-y-6">
    <div><p className="text-xs font-medium uppercase tracking-[.18em] text-zinc-500">Workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-50">Time tracking</h1><p className="mt-1 text-sm text-zinc-400">Track billable work and keep every hour connected to a project.</p></div>
    {error && <p role="alert" className="rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-200">{error}</p>}
    {workspace.role==='viewer'&&<p role="status" className="rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-400">Viewer access: review time entries here. An editor or owner records and invoices time.</p>}
    <section className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(280px,.65fr)]">
      <div className={`rounded-2xl border p-5 sm:p-7 ${active ? 'border-zinc-600 bg-zinc-900/80' : 'border-zinc-800 bg-zinc-900/45'}`}>
        {active ? <div className="flex min-h-[255px] flex-col justify-between"><div className="flex items-start justify-between gap-4"><div><span className="inline-flex items-center gap-2 rounded-full border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-[10px] uppercase tracking-[.12em] text-zinc-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-100" /> Timer running</span><h2 className="mt-4 text-xl font-medium text-zinc-100">{active.description || active.task?.title || 'Focused work'}</h2><p className="mt-1 text-sm text-zinc-400">{active.project?.name}{active.task ? ` · ${active.task.title}` : ''}</p></div><Timer className="h-5 w-5 text-zinc-400" strokeWidth={1.6} /></div><div className="flex flex-wrap items-end justify-between gap-4"><p className="font-mono text-5xl font-medium tracking-tight tabular-nums text-zinc-50 sm:text-6xl">{durationLabel(elapsed(active))}</p><button onClick={() => void stopTimer()} disabled={saving||!canWrite} className="inline-flex h-11 items-center gap-2 rounded-lg bg-zinc-100 px-5 text-sm font-semibold text-zinc-950 hover:bg-white disabled:opacity-60"><Square className="h-4 w-4 fill-current" /> Stop timer</button></div></div> : <form onSubmit={startTimer} className="space-y-4"><div className="flex items-start justify-between"><div><span className="text-[10px] uppercase tracking-[.16em] text-zinc-500">Ready when you are</span><h2 className="mt-1 text-xl font-medium text-zinc-100">Start a timer</h2><p className="mt-1 text-xs text-zinc-500">Choose a project first so the work stays billable and organized.</p></div><Timer className="h-5 w-5 text-zinc-500" strokeWidth={1.6} /></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-xs text-zinc-400">Project<select required value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value, taskId: '' })} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none"><option value="" disabled>Select a project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="text-xs text-zinc-400">Task <span className="text-zinc-600">optional</span><select value={form.taskId} onChange={(e) => setForm({ ...form, taskId: e.target.value })} disabled={!form.projectId} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-200 outline-none disabled:opacity-50"><option value="">No task</option>{selectedTasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}</select></label></div><div className="grid gap-3 sm:grid-cols-[1fr_150px]"><label className="text-xs text-zinc-400">What are you working on?<input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. Homepage wireframes" className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600" /></label><label className="text-xs text-zinc-400">Hourly rate<input type="number" min="0" step="0.01" value={form.hourlyRate} onChange={(e) => setForm({ ...form, hourlyRate: e.target.value })} placeholder="0.00" className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-sm text-zinc-100 outline-none" /></label></div><button disabled={saving || !projects.length || !canWrite} className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"><Play className="h-4 w-4 fill-current" />{saving ? 'Starting…' : 'Start timer'}</button>{!projects.length && <a href="/dashboard/projects" className="ml-3 text-xs text-zinc-400 underline decoration-zinc-700 underline-offset-4 hover:text-zinc-200">Create a project first</a>}</form>}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-1"><div className="rounded-xl border border-zinc-800 bg-zinc-900/45 p-4"><div className="flex items-center justify-between text-zinc-400"><span className="text-xs">Tracked</span><Clock3 className="h-4 w-4" /></div><p className="mt-3 text-2xl font-semibold tabular-nums text-zinc-100">{trackedHours.toFixed(1)} <span className="text-sm font-normal text-zinc-500">hrs</span></p><p className="mt-1 text-[11px] text-zinc-500">Across recent entries</p></div><div className="rounded-xl border border-zinc-800 bg-zinc-900/45 p-4"><div className="flex items-center justify-between text-zinc-400"><span className="text-xs">Today</span><Activity className="h-4 w-4" /></div><p className="mt-3 text-2xl font-semibold tabular-nums text-zinc-100">{todayEntries.length}</p><p className="mt-1 text-[11px] text-zinc-500">time entries</p></div><div className="rounded-xl border border-zinc-800 bg-zinc-900/45 p-4"><div className="flex items-center justify-between text-zinc-400"><span className="text-xs">Ready to invoice</span><Wallet className="h-4 w-4" /></div><p className="mt-3 text-2xl font-semibold tabular-nums text-zinc-100">{unbilled}</p><p className="mt-1 text-[11px] text-zinc-500">billable entries</p></div></div>
    </section>
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/35"><div className="flex items-center justify-between border-b border-zinc-800 p-4"><div><h2 className="text-sm font-medium text-zinc-100">Time entries</h2><p className="mt-1 text-xs text-zinc-500">A running history of work recorded against projects.</p></div><span className="rounded-full border border-zinc-800 px-2.5 py-1 text-[10px] text-zinc-500">{entries.length} recent</span></div>{loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading time entries</div> : entries.length ? <div className="divide-y divide-zinc-800/80">{entries.map((entry) => <article key={entry.id} className="grid gap-2 px-4 py-4 sm:grid-cols-[minmax(0,1fr)_140px_95px] sm:items-center sm:px-5"><div className="min-w-0"><h3 className="truncate text-sm font-medium text-zinc-200">{entry.description || entry.task?.title || 'Focused work'}</h3><p className="mt-1 truncate text-xs text-zinc-500">{entry.project?.name}{entry.task ? ` · ${entry.task.title}` : ''} · {new Date(entry.startedAt).toLocaleDateString()}</p></div><div className="text-xs text-zinc-500">{entry.stoppedAt ? new Date(entry.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : <span className="inline-flex items-center gap-1.5 text-zinc-300"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-zinc-200" />Running</span>}</div><div className="font-mono text-sm tabular-nums text-zinc-200">{durationLabel(elapsed(entry))}{entry.stoppedAt&&entry.billable&&!entry.invoiced&&canWrite&&<button disabled={saving||!canWrite} onClick={()=>invoiceEntry(entry)} className="mt-2 block text-xs text-green-400 disabled:opacity-40">Create invoice</button>}{entry.invoiced&&<span className="mt-2 block text-xs text-zinc-500">Invoiced</span>}</div></article>)}</div> : <div className="flex flex-col items-center px-5 py-14 text-center"><CirclePlus className="h-7 w-7 text-zinc-600" strokeWidth={1.5} /><h3 className="mt-3 text-sm font-medium text-zinc-200">Your work hours will show here</h3><p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">Start a timer on a project and every session will stay connected to your client work.</p></div>}</section>
  </div>;
}
