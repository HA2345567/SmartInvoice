'use client';
import {InlineRowsSkeleton} from '@/components/ui/dashboard-skeletons';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {useQuickCreate} from '@/hooks/use-quick-create';
import { CalendarDays, Check, ChevronDown, CirclePlus, Clock3, ListTodo, Loader2, Search } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {WorkspaceFormDialog} from '../components/WorkspaceFormDialog';
import { useAuth } from '@/contexts/AuthContext';

type Project = { id: string; name: string };
type Task = { id: string; title: string; description?: string | null; status: 'todo' | 'in_progress' | 'done'; priority: string; dueDate?: string | null; project: Project };
const states = [
  { key: 'todo', label: 'To do', dot: 'bg-zinc-400', pill: 'border-white/10 bg-[#1a1b1d] text-zinc-200 hover:border-white/25 hover:bg-[#232528]' },
  { key: 'in_progress', label: 'In progress', dot: 'bg-amber-400', pill: 'border-amber-400/25 bg-amber-500/10 text-amber-200 hover:border-amber-400/45 hover:bg-amber-500/15' },
  { key: 'done', label: 'Done', dot: 'bg-emerald-400', pill: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200 hover:border-emerald-400/45 hover:bg-emerald-500/15' },
] as const;

export default function TasksPage() {
  const { session } = useAuth();
  const searchParams = useSearchParams();
  const projectFilter = searchParams.get('projectId') || '';
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  useQuickCreate('/dashboard/tasks',()=>{setCreating(true);setError('');});
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', projectId: projectFilter, dueDate: '', priority: 'normal', description: '' });
  const headers = useCallback((): Record<string, string> => {
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('auth-token') || localStorage.getItem('token') : '');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [session?.access_token]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [taskRes, projectRes] = await Promise.all([
        fetch(`/api/tasks${projectFilter ? `?projectId=${encodeURIComponent(projectFilter)}` : ''}`, { credentials: 'include', headers: headers() }),
        fetch('/api/projects', { credentials: 'include', headers: headers() }),
      ]);
      if (!taskRes.ok || !projectRes.ok) throw new Error('Your work list could not be loaded.');
      setTasks(await taskRes.json()); setProjects(await projectRes.json());
    } catch (e) { setError(e instanceof Error ? e.message : 'Your work list could not be loaded.'); }
    finally { setLoading(false); }
  }, [headers, projectFilter]);
  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => tasks.filter((task) => (statusFilter === 'all' || task.status === statusFilter) && `${task.title} ${task.project?.name || ''} ${task.description || ''}`.toLowerCase().includes(query.toLowerCase())), [tasks, query, statusFilter]);
  async function updateStatus(task: Task, status: Task['status']) {
    setError('');
    try {
      const response = await fetch(`/api/tasks/${task.id}`, { method: 'PATCH', credentials: 'include', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify({ status }) });
      if (!response.ok) throw new Error('Task status could not be updated.');
      const updated = await response.json(); setTasks((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (e) { setError(e instanceof Error ? e.message : 'Task status could not be updated.'); }
  }
  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const response = await fetch('/api/tasks', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', ...headers() }, body: JSON.stringify(form) });
      const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Task could not be created.');
      setTasks((current) => [result, ...current]); setCreating(false); setForm({ title: '', projectId: projectFilter, dueDate: '', priority: 'normal', description: '' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Task could not be created.'); }
    finally { setSaving(false); }
  }
  const counts = { todo: tasks.filter((task) => task.status === 'todo').length, in_progress: tasks.filter((task) => task.status === 'in_progress').length, done: tasks.filter((task) => task.status === 'done').length };

  return <div className="workspace-page reference-tasks w-full space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-medium uppercase tracking-[.18em] text-zinc-500">Workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-50">Tasks</h1><p className="mt-1 text-sm text-zinc-400">{counts.done} of {tasks.length} done across all projects</p></div><button onClick={() => { setCreating(true); setError(''); }} disabled={!projects.length} className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"><CirclePlus className="h-4 w-4" /> New task</button></div>
    {tasks.length > 0 && <div className="workspace-view-tabs" aria-label="Filter tasks by status"><button aria-pressed={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>All tasks <span className="text-zinc-500">{tasks.length}</span></button>{states.map((state) => <button key={state.key} aria-pressed={statusFilter === state.key} onClick={() => setStatusFilter(state.key)}>{state.label}<span className="text-zinc-500">{counts[state.key]}</span></button>)}</div>}
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">{([['To do', counts.todo, ListTodo], ['In progress', counts.in_progress, Clock3], ['Done', counts.done, Check], ['Total tasks', tasks.length, ListTodo]] as const).map(([label, value, Icon]) => <div key={label} className="rounded-xl border border-zinc-800 bg-zinc-900/55 p-4"><div className="flex items-center justify-between text-zinc-400"><span className="text-xs">{label}</span><Icon className="h-4 w-4" strokeWidth={1.7} /></div><p className="mt-3 text-2xl font-semibold tabular-nums text-zinc-100">{value}</p><p className="mt-1 text-[11px] text-zinc-500">tasks</p></div>)}</section>
    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/35"><div className="flex flex-col gap-3 border-b border-zinc-800 p-4 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="text-sm font-medium text-zinc-100">{projectFilter ? 'Project tasks' : 'All tasks'}</h2><p className="mt-1 text-xs text-zinc-500">{tasks.length} tasks across {new Set(tasks.map((task) => task.project?.id)).size} projects</p></div><div className="relative w-full sm:w-64"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" /><input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tasks" placeholder="Search tasks..." className="h-9 w-full rounded-full border border-white/10 bg-[#141517] pl-9 pr-3.5 text-xs leading-none text-zinc-100 outline-none transition placeholder:text-zinc-500 hover:border-white/20 focus:border-white/30 focus-visible:ring-2 focus-visible:ring-zinc-400/50" /></div></div>
      {error && <p role="alert" className="mx-4 mt-4 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-200">{error}</p>}
      {loading ? <InlineRowsSkeleton /> : visible.length ? <div className="divide-y divide-zinc-800/80">{visible.map((task) => { const currentState = states.find((s) => s.key === task.status) || states[0]; return <article key={task.id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_185px_138px] sm:items-center sm:px-5"><div className="flex min-w-0 items-start gap-3"><button aria-label={`Mark ${task.title} ${task.status === 'done' ? 'to do' : 'done'}`} onClick={() => void updateStatus(task, task.status === 'done' ? 'todo' : 'done')} className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition ${task.status === 'done' ? 'border-emerald-400/60 bg-emerald-400 text-zinc-950' : 'border-zinc-700 text-transparent hover:border-zinc-400'}`}><Check className="h-3 w-3" /></button><div className="min-w-0"><h3 className={`truncate text-sm font-medium ${task.status === 'done' ? 'text-zinc-500 line-through' : 'text-zinc-100'}`}>{task.title}</h3><p className="mt-1 truncate text-xs text-zinc-500">{task.project?.name || 'Project'}{task.description ? ` · ${task.description}` : ''}</p></div></div><div className="flex flex-wrap items-center gap-2 pl-8 sm:pl-0"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${task.priority === 'high' ? 'bg-zinc-200' : task.priority === 'low' ? 'bg-zinc-700' : 'bg-zinc-500'}`} /><span className="text-[11px] capitalize text-zinc-400">{task.priority}</span>{task.dueDate && <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500"><CalendarDays className="h-3 w-3" />{new Date(task.dueDate).toLocaleDateString()}</span>}</div><div className="flex justify-start pl-8 sm:justify-end sm:pl-0"><DropdownMenu><DropdownMenuTrigger asChild><button type="button" aria-label={`Status for ${task.title}`} className={`inline-flex h-8 w-[124px] items-center justify-between gap-2 rounded-full border px-3 text-[11px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-400/60 ${currentState.pill}`}><span className="inline-flex items-center gap-1.5 truncate"><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${currentState.dot}`} />{currentState.label}</span><ChevronDown className="h-3 w-3 shrink-0 opacity-75" /></button></DropdownMenuTrigger><DropdownMenuContent align="end" sideOffset={6} className="min-w-[148px] rounded-xl border border-white/10 bg-[#18191b] p-1 text-zinc-200 shadow-xl">{states.map((state) => <DropdownMenuItem key={state.key} onSelect={() => { if (state.key !== task.status) void updateStatus(task, state.key); }} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs focus:bg-white/10 focus:text-white"><span className="inline-flex items-center gap-2"><span className={`h-1.5 w-1.5 rounded-full ${state.dot}`} />{state.label}</span>{state.key === task.status && <Check className="h-3.5 w-3.5 text-emerald-400" />}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu></div></article>; })}</div> : <div className="runey-empty"><span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-400"><ListTodo className="h-5 w-5" strokeWidth={1.6} /></span><h3 className="mt-4 text-sm font-medium text-zinc-100">{tasks.length ? 'No matching tasks' : 'No tasks yet'}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">{projects.length ? 'Add a task and keep delivery moving. Tasks stay connected to the client project.' : 'Create a project first, then add tasks and track the work you deliver.'}</p>{!projects.length && <a href="/dashboard/projects" className="mt-4 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800">Create a project</a>}</div>}
    </section>
    {creating && <WorkspaceFormDialog title="Add task" description="Add work to a project and track progress." onClose={()=>setCreating(false)}><form onSubmit={createTask} className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl sm:p-6"><div className="mb-5"><p className="text-xs uppercase tracking-[.16em] text-zinc-500">Project workflow</p><h2 className="mt-1 text-xl font-semibold text-zinc-100">Add task</h2></div><div className="space-y-4"><label className="block text-xs text-zinc-400">Task title<input required autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Prepare first design review" className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus:border-zinc-600" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs text-zinc-400">Project<select required value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"><option value="" disabled>Select a project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label><label className="block text-xs text-zinc-400">Priority<select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label></div><label className="block text-xs text-zinc-400">Due date<input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background" /></label><label className="block text-xs text-zinc-400">Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional details" className="mt-1.5 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-zinc-600" /></label></div>{error && <p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setCreating(false)} className="h-9 rounded-lg px-3 text-xs text-zinc-400 hover:bg-zinc-900">Cancel</button><button disabled={saving} className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 disabled:opacity-60">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Create task</button></div></form></WorkspaceFormDialog>}
  </div>;
}
