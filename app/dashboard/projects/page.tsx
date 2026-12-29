'use client';
import {InlineRowsSkeleton} from '@/components/ui/dashboard-skeletons';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BriefcaseBusiness, CalendarDays, CirclePlus, FolderKanban, Loader2, Search } from 'lucide-react';
import {WorkspaceFormDialog} from '../components/WorkspaceFormDialog';
import { useAuth } from '@/contexts/AuthContext';
import {useQuickCreate} from '@/hooks/use-quick-create';
import {ResourceWorkspace} from '../components/ResourceSidebar';
import { ProjectWorkspaceDialog } from '../components/ProjectWorkspaceDialog';


type Client = { id: string; name: string; company?: string | null };
type Project = {
  id: string; name: string; description?: string | null; status: string; budget?: string | number | null;
  currency?: string | null; dueDate?: string | null; client?: Client | null;
  _count?: { tasks: number }; tasks?: { status: string }[];
};
const statusNames: Record<string, string> = { active: 'Active', planning: 'Planning', completed: 'Completed', on_hold: 'On hold' };

export default function ProjectsPage() {
  const { session } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [creating, setCreating] = useState(false);
  const [selectedProject,setSelectedProject] = useState<Project|null>(null);
  const [view, setView] = useState<'list' | 'grid'>('grid');
  const [error, setError] = useState('');
  useQuickCreate('/dashboard/projects',()=>{setCreating(true);setError('');});
  const [form, setForm] = useState({ name: '', clientId: '', description: '', budget: '', dueDate: '' });
  const headers = useCallback((): Record<string, string> => {
    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('auth-token') || localStorage.getItem('token') : '');
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [session?.access_token]);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [projectRes, clientRes] = await Promise.all([
        fetch('/api/projects', { credentials: 'include', headers: headers() }),
        fetch('/api/clients', { credentials: 'include', headers: headers() }),
      ]);
      if (!projectRes.ok) throw new Error('Projects could not be loaded.');
      setProjects(await projectRes.json());
      if (clientRes.ok) setClients(await clientRes.json());
    } catch (e) { setError(e instanceof Error ? e.message : 'Projects could not be loaded.'); }
    finally { setLoading(false); }
  }, [headers]);
  useEffect(() => { void load(); }, [load]);

  const visible = useMemo(() => projects.filter((project) =>
    (filter === 'all' || project.status === filter) &&
    `${project.name} ${project.client?.name || ''} ${project.client?.company || ''}`.toLowerCase().includes(query.toLowerCase())
  ), [projects, filter, query]);
  const counts = useMemo(() => ({
    active: projects.filter((p) => p.status === 'active').length,
    planning: projects.filter((p) => p.status === 'planning').length,
    completed: projects.filter((p) => p.status === 'completed').length,
  }), [projects]);

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError('');
    try {
      const response = await fetch('/api/projects', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json', ...headers() },
        body: JSON.stringify({ ...form, budget: form.budget ? Number(form.budget) : 0 }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Project could not be created.');
      setProjects((current) => [result, ...current]); setCreating(false);
      setForm({ name: '', clientId: '', description: '', budget: '', dueDate: '' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Project could not be created.'); }
    finally { setSaving(false); }
  }

  return <ResourceWorkspace title="Projects" items={projects.map(p=>({id:p.id,name:p.name}))} onCreate={()=>{setCreating(true);setError('');}} onOpen={id=>setSelectedProject(projects.find(p=>p.id===id)||null)}><div className="workspace-page reference-projects w-full space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-medium uppercase tracking-[.18em] text-zinc-500">Workspace</p><h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-50">Projects</h1><p className="mt-1 text-sm text-zinc-400">Track project progress, budgets, and delivery status.</p></div>
      <button onClick={() => { setCreating(true); setError(''); }} className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-100 px-4 text-sm font-semibold text-zinc-950 transition hover:bg-white"><CirclePlus className="h-4 w-4" /> New project</button>
    </div>

    <div className="workspace-view-tabs" aria-label="Project view"><button aria-pressed={view === 'grid'} onClick={() => setView('grid')}>Grid view</button><button aria-pressed={view === 'list'} onClick={() => setView('list')}>List view</button></div>
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-4">
      {([['Active', counts.active, BriefcaseBusiness], ['Pending', counts.planning, CalendarDays], ['Completed', counts.completed, FolderKanban], ['Total projects', projects.length, FolderKanban]] as const).map(([label, value, Icon]) => <div key={label} className="rounded-xl border border-zinc-800 bg-zinc-900/55 p-4"><div className="flex items-center justify-between text-zinc-400"><span className="text-xs">{label}</span><Icon className="h-4 w-4" strokeWidth={1.7} /></div><p className="mt-3 text-2xl font-semibold tabular-nums text-zinc-100">{value}</p><p className="mt-1 text-[11px] text-zinc-500">projects</p></div>)}
    </section>

    <section className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/35">
      <div className="flex flex-col gap-3 border-b border-zinc-800 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h2 className="text-sm font-medium text-zinc-100">All projects</h2><p className="mt-1 text-xs text-zinc-500">{projects.length} total · {counts.active} in progress</p></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="flex h-9 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 text-zinc-500"><Search className="h-3.5 w-3.5" /><input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search projects" placeholder="Search projects" className="w-full bg-transparent text-xs text-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-zinc-600 sm:w-44" /></label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="h-9 rounded-lg border border-zinc-800 bg-zinc-950 px-3 text-xs text-zinc-300 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"><option value="all">All statuses</option><option value="active">Active</option><option value="planning">Planning</option><option value="on_hold">On hold</option><option value="completed">Completed</option></select>
        </div>
      </div>
      {error && <p role="alert" className="mx-4 mt-4 rounded-lg border border-red-900/60 bg-red-950/30 px-3 py-2 text-xs text-red-200">{error}</p>}
      {loading ? <InlineRowsSkeleton /> : visible.length ? <div className={view === 'grid' ? 'workspace-project-grid' : 'divide-y divide-zinc-800/80'}>
        {visible.map((project) => {
          const taskCount = project._count?.tasks ?? project.tasks?.length ?? 0;
          const completedTasks = project.tasks?.filter((task) => task.status === 'done').length ?? 0;
          const progress = taskCount ? Math.round((completedTasks / taskCount) * 100) : 0;
          return <article key={project.id} className="grid gap-4 p-4 transition hover:bg-white/[.025] sm:grid-cols-[minmax(0,1.4fr)_minmax(120px,.7fr)_minmax(130px,.8fr)_auto] sm:items-center sm:px-5">
            <div className="flex min-w-0 items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400"><FolderKanban className="h-4 w-4" strokeWidth={1.7} /></span><div className="min-w-0"><h3 className="truncate text-sm font-medium text-zinc-100">{project.name}</h3><p className="mt-1 truncate text-xs text-zinc-500">{project.client?.company || project.client?.name || 'No client linked'}</p></div></div>
            <div><span className={`inline-flex rounded-full border px-2 py-1 text-[10px] ${project.status === 'completed' ? 'border-zinc-700 bg-zinc-800 text-zinc-300' : project.status === 'on_hold' ? 'border-zinc-800 bg-zinc-950 text-zinc-400' : 'border-zinc-700 bg-zinc-800/70 text-zinc-200'}`}>{statusNames[project.status] || project.status}</span><p className="mt-1.5 text-[11px] text-zinc-500">{project.dueDate ? `Due ${new Date(project.dueDate).toLocaleDateString()}` : 'No due date'}</p></div>
            <div><div className="flex items-center justify-between text-[11px]"><span className="text-zinc-500">Tasks</span><span className="tabular-nums text-zinc-300">{completedTasks}/{taskCount}</span></div><div className="mt-2 h-1 overflow-hidden rounded-full bg-zinc-800"><div className="h-full rounded-full bg-zinc-300" style={{ width: `${progress}%` }} /></div></div>
            <button onClick={()=>setSelectedProject(project)} className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-zinc-800 px-3 text-xs text-zinc-300 transition hover:bg-zinc-800">Open project <ArrowRight className="h-3 w-3" /></button>
          </article>;
        })}
      </div> : <div className="runey-empty"><span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-400"><FolderKanban className="h-5 w-5" strokeWidth={1.6} /></span><h3 className="mt-4 text-sm font-medium text-zinc-100">{projects.length ? 'No matching projects' : 'No projects yet'}</h3><p className="mt-1 max-w-sm text-xs leading-5 text-zinc-500">{projects.length ? 'Try another search or status.' : 'Create a project to organize tasks, track progress and connect work to invoices.'}</p>{!projects.length && <button onClick={() => setCreating(true)} className="mt-4 rounded-lg border border-zinc-700 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800">Create Project</button>}</div>}
    </section>

    {creating && <WorkspaceFormDialog title="Create project" description="Connect client work, budgets and delivery." onClose={()=>setCreating(false)}><form onSubmit={createProject} className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-700 bg-zinc-950 p-5 shadow-2xl sm:p-6"><div className="mb-5"><p className="text-xs uppercase tracking-[.16em] text-zinc-500">New workspace item</p><h2 className="mt-1 text-xl font-semibold text-zinc-100">Create project</h2></div><div className="space-y-4"><label className="block text-xs text-zinc-400">Project name<input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Website redesign" className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus:border-zinc-600" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-xs text-zinc-400">Client<select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-200 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background"><option value="">No client</option>{clients.map((client) => <option key={client.id} value={client.id}>{client.company || client.name}</option>)}</select></label><label className="block text-xs text-zinc-400">Budget<input type="number" min="0" step="0.01" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} placeholder="0.00" className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background" /></label></div><label className="block text-xs text-zinc-400">Due date<input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background" /></label><label className="block text-xs text-zinc-400">Description<textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What are you delivering?" className="mt-1.5 w-full resize-y rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background placeholder:text-zinc-600" /></label></div>{error && <p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setCreating(false)} className="h-9 rounded-lg px-3 text-xs text-zinc-400 hover:bg-zinc-900">Cancel</button><button disabled={saving} className="inline-flex h-9 items-center gap-2 rounded-lg bg-zinc-100 px-4 text-xs font-semibold text-zinc-950 disabled:opacity-60">{saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}Create project</button></div></form></WorkspaceFormDialog>}
    <ProjectWorkspaceDialog project={selectedProject} onClose={()=>setSelectedProject(null)} />
  </div></ResourceWorkspace>;
}
