'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  Clock3,
  FileText,
  FolderKanban,
  ListTodo,
  Plus,
  RefreshCw,
  Settings2,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Button } from '@/components/ui/button';

type Invoice = {
  id: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  taxAmount?: number;
  status: string;
  date?: string;
  dueDate?: string;
  paidDate?: string;
  createdAt?: string;
};
type Client = { id: string; name: string; company?: string | null; email?: string | null; updatedAt?: string };
type Project = { id: string; name: string; status: string; updatedAt?: string; client?: { name?: string; company?: string } | null; _count?: { tasks?: number } };
type Task = { id: string; title: string; status: string; dueDate?: string | null; project?: { id?: string; name?: string; client?: { name?: string } } };
type MonthlyDatum = { month: string; revenue: number; invoices: number };

type RuneyDashboardProps = {
  userName: string;
  totalRevenue: number;
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  expenseTotal: number;
  taxTotal: number;
  monthlyData: MonthlyDatum[];
  invoices: Invoice[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  onRefresh: () => void;
  refreshing: boolean;
};

const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(Number.isFinite(value) ? value : 0);
const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
const panel = 'overflow-hidden rounded-[22px] border border-white/[0.045] bg-[#151515]';
const heading = 'text-[13px] font-semibold tracking-[-0.02em] text-zinc-100';

function SectionHeading({ icon: Icon, title, detail, href, action }: { icon: typeof Activity; title: string; detail?: string; href?: string; action?: string }) {
  return <div className="flex items-center justify-between gap-3 px-5 pt-5">
    <div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.035] text-zinc-400"><Icon className="h-3.5 w-3.5" strokeWidth={1.7} /></span><div className="min-w-0"><h2 className={heading}>{title}</h2>{detail && <p className="mt-0.5 truncate text-[10px] text-zinc-500">{detail}</p>}</div></div>
    {href && <Link href={href} className="shrink-0 text-[10px] text-zinc-500 transition hover:text-zinc-200">{action || 'View all'} <ArrowUpRight className="ml-0.5 inline h-3 w-3" /></Link>}
  </div>;
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article className="group flex min-h-[132px] flex-col justify-between rounded-[21px] border border-white/[0.045] bg-[#151515] p-4 transition-colors hover:bg-[#191919] sm:min-h-[142px] sm:p-[18px]">
    <div className="flex items-center justify-between gap-3"><span className="whitespace-nowrap text-[10px] font-medium text-zinc-500 sm:text-[11px]">{label}</span></div>
    <div><p className="truncate text-[25px] font-semibold tracking-[-0.045em] text-zinc-100 sm:text-[28px]">{value}</p><p className="mt-1 truncate text-[10px] text-zinc-500">{detail}</p></div>
    <div className="h-px w-full bg-gradient-to-r from-white/15 via-white/[0.035] to-transparent" />
  </article>;
}

export function RuneyDashboard({ userName, totalRevenue, totalInvoices, paidInvoices, pendingInvoices, expenseTotal, taxTotal, monthlyData, invoices, clients, projects, tasks, onRefresh, refreshing }: RuneyDashboardProps) {
  const [range, setRange] = useState('30');
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const periodInvoices = useMemo(() => {
    const from = new Date();
    from.setDate(from.getDate() - (Number(range) - 1));
    return invoices.filter((invoice) => {
      const sourceDate = invoice.createdAt || invoice.date || invoice.paidDate;
      if (!sourceDate) return true;
      const date = new Date(sourceDate);
      return !Number.isNaN(date.getTime()) && date >= from;
    });
  }, [invoices, range]);
  const periodPaid = periodInvoices.filter((invoice) => invoice.status === 'paid');
  const periodPaidAmount = periodPaid.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const periodRevenue = invoices.length ? periodPaidAmount : totalRevenue;
  const periodInvoiceCount = invoices.length ? periodInvoices.length : totalInvoices;
  const periodPaidCount = invoices.length ? periodPaid.length : paidInvoices;
  const periodPendingCount = invoices.length ? periodInvoices.filter((invoice) => ['sent', 'pending'].includes(invoice.status)).length : pendingInvoices;
  const overdue = periodInvoices.filter((invoice) => invoice.status === 'overdue');
  const overdueAmount = overdue.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const openAmount = periodInvoices.filter((invoice) => ['sent', 'pending', 'overdue'].includes(invoice.status)).reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const openTasks = tasks.filter((task) => task.status !== 'done');
  const completedTasks = tasks.length - openTasks.length;
  const health = overdue.length ? Math.max(35, 100 - overdue.length * 12) : 100;
  const profit = periodRevenue - expenseTotal;
  const margin = periodRevenue ? Math.round((profit / periodRevenue) * 100) : 0;

  const chartData = useMemo(() => {
    const days = Number(range);
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - (days - 1));
    const points = Array.from({ length: days }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      return { key: date.toDateString(), day: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), paid: 0, invoiced: 0, balance: 0 };
    });
    const byDate = new Map(points.map((point, index) => [point.key, index]));
    invoices.forEach((invoice) => {
      const sourceDate = invoice.paidDate || invoice.date || invoice.createdAt;
      if (!sourceDate) return;
      const index = byDate.get(new Date(sourceDate).toDateString());
      if (index === undefined) return;
      points[index].invoiced += Number(invoice.amount || 0);
      if (invoice.status === 'paid') points[index].paid += Number(invoice.amount || 0);
    });
    let balance = 0;
    return points.map((point) => { balance += point.paid; return { ...point, balance }; });
  }, [invoices, range]);

  const recentActivity = useMemo(() => [...invoices].sort((a, b) => new Date(b.createdAt || b.date || 0).getTime() - new Date(a.createdAt || a.date || 0).getTime()).slice(0, 4), [invoices]);
  const recentProjects = projects.filter((project) => project.status === 'active' || project.status === 'planning').slice(0, 4);
  const latestTasks = openTasks.slice(0, 5);
  const monthly = monthlyData.slice(-3);

  return <div className="space-y-4 pb-8 text-zinc-100 sm:space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
      <div><h1 className="text-[25px] font-semibold tracking-[-0.045em] text-zinc-100 sm:text-[28px]">{greeting}, {userName}</h1><p className="mt-1 text-[12px] text-zinc-500">Here&apos;s an overview of your business performance.</p></div>
      <div className="flex items-center gap-2">
        <label className="relative"><span className="sr-only">Dashboard date range</span><select value={range} onChange={(event) => setRange(event.target.value)} className="h-9 appearance-none rounded-full border border-white/[0.07] bg-[#141414] py-0 pl-3.5 pr-8 text-[11px] font-medium text-zinc-300 outline-none transition hover:bg-[#1b1b1b] focus:border-zinc-500"><option value="7">Last 7 Days</option><option value="30">Last 30 Days</option><option value="90">Last 90 Days</option></select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" /></label>
        <Button asChild variant="outline" size="icon" aria-label="Customize dashboard" className="h-9 w-9 rounded-full border-white/[0.07] bg-[#141414] text-zinc-400 hover:bg-[#1b1b1b]"><Link href="/dashboard/settings"><Settings2 className="h-3.5 w-3.5" /></Link></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Refresh dashboard" onClick={onRefresh} disabled={refreshing} className="h-9 w-9 rounded-full border-white/[0.07] bg-[#141414] text-zinc-400 hover:bg-[#1b1b1b]"><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /></Button>
      </div>
    </div>

    <section aria-label="Business summary" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      <Metric label="Revenue" value={money(periodRevenue)} detail="Selected period" />
      <Metric label="Open" value={money(openAmount)} detail={`${periodPendingCount.toLocaleString()} invoices`} />
      <Metric label="Paid" value={money(periodPaidAmount || periodRevenue)} detail={`${periodPaidCount.toLocaleString()} invoices`} />
      <Metric label="Overdue" value={money(overdueAmount)} detail={`${overdue.length} invoices`} />
      <Metric label="Total cashflow" value={money(periodRevenue)} detail="Selected period" />
    </section>

    <section className={`${panel} px-4 pb-3 pt-4 sm:px-5`} aria-label="Cashflow balance chart">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-medium text-zinc-500">Balance</p><p className="mt-0.5 text-[27px] font-semibold tracking-[-0.045em] text-zinc-100">{money(periodRevenue)}</p></div><div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[9px] text-zinc-400"><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Paid <b className="font-medium text-zinc-200">{periodPaidCount}</b></span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-zinc-200" />Invoiced <b className="font-medium text-zinc-200">{periodInvoiceCount}</b></span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-zinc-500" />Quoted <b className="font-medium text-zinc-200">0</b></span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-rose-500" />Expenses <b className="font-medium text-zinc-200">{expenseTotal}</b></span></div></div>
      <div className="h-[210px] w-full sm:h-[250px]" role="img" aria-label="Cashflow balance over the selected period"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}><defs><linearGradient id="runeyBalanceFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#9ca3af" stopOpacity={0.17} /><stop offset="100%" stopColor="#9ca3af" stopOpacity={0.005} /></linearGradient></defs><CartesianGrid vertical={false} stroke="rgba(255,255,255,.035)" /><XAxis dataKey="day" axisLine={false} tickLine={false} interval={Math.max(1, Math.floor(Number(range) / 14))} tick={{ fill: '#626262', fontSize: 9 }} /><YAxis hide domain={['auto', 'auto']} /><Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2c2c2c', borderRadius: 12, fontSize: 11 }} formatter={(value: number) => [money(value), 'Balance']} /><Area type="monotone" dataKey="balance" stroke="#a3a3a3" strokeWidth={2} fill="url(#runeyBalanceFill)" activeDot={{ r: 3, fill: '#f4f4f5', stroke: '#f4f4f5' }} /></AreaChart></ResponsiveContainer></div>
    </section>

    <section className="max-w-[440px]">
      <article className={`${panel} min-h-[165px]`}><SectionHeading icon={Activity} title="Activities" detail="Latest updates" />{recentActivity.length ? <div className="mt-3 divide-y divide-white/[0.04] px-5">{recentActivity.map((invoice) => <div key={invoice.id} className="flex items-center justify-between gap-3 py-2.5"><div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.035]"><FileText className="h-3.5 w-3.5 text-zinc-400" /></span><div className="min-w-0"><p className="truncate text-[10px] font-medium text-zinc-300">Invoice {invoice.invoiceNumber} · {invoice.status}</p><p className="mt-0.5 truncate text-[9px] text-zinc-600">{invoice.clientName} · {dateLabel(invoice.createdAt || invoice.date)}</p></div></div><span className="shrink-0 text-[10px] tabular-nums text-zinc-400">{money(invoice.amount)}</span></div>)}</div> : <div className="flex min-h-[95px] items-center justify-center px-5 text-[11px] text-zinc-600">No activity yet.</div>}</article>
    </section>

    <section aria-label="Business health metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {[
        { label: 'Net Revenue', value: money(periodRevenue), percent: periodRevenue ? '100%' : '0%' },
        { label: 'VAT', value: money(taxTotal), percent: periodRevenue ? `${Math.round((taxTotal / periodRevenue) * 100)}%` : '0%' },
        { label: 'Expenses', value: money(expenseTotal), percent: periodRevenue ? `${Math.round((expenseTotal / periodRevenue) * 100)}%` : '0%' },
        { label: 'Profit', value: money(profit), percent: periodRevenue ? `${margin}%` : '0%' },
        { label: 'Margin', value: `${margin}%`, percent: '' },
      ].map((item) => <article key={item.label} className="min-h-[102px] rounded-[19px] border border-white/[0.045] bg-[#151515] p-4"><div className="flex items-center justify-between gap-2"><p className="text-[10px] font-medium text-zinc-500">{item.label}</p>{item.percent && <span className="rounded-full bg-white/[0.04] px-1.5 py-0.5 text-[8px] text-zinc-500">{item.percent}</span>}</div><p className="mt-2 text-[20px] font-semibold tracking-[-0.04em] text-zinc-100">{item.value}</p></article>)}
      <article className="min-h-[102px] rounded-[19px] border border-white/[0.045] bg-[#151515] p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-[10px] font-medium text-zinc-500">Business Health</p><p className="mt-2 max-w-[80px] truncate text-[15px] font-semibold tracking-tight text-zinc-100">{health >= 80 ? 'Excellent' : health >= 55 ? 'Good' : 'Needs care'}</p></div><div className="relative mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#84cc16 ${health * 3.6}deg, #303030 0deg)` }}><span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-[#151515] text-[10px] font-semibold tabular-nums text-zinc-200">{health}</span></div></div></article>
    </section>

    <section className={panel}>
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.04] px-5 py-4"><div><div className="flex items-center gap-2"><ListTodo className="h-3.5 w-3.5 text-zinc-500" /><h2 className={heading}>Latest Tasks</h2><span className="text-[9px] text-zinc-600">{completedTasks} of {tasks.length} done</span></div><p className="mt-1 text-[10px] text-zinc-600">Your active work at a glance</p></div><Button asChild size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-3 text-[10px] font-semibold text-zinc-950 hover:bg-white"><Link href="/dashboard/tasks"><Plus className="h-3.5 w-3.5" /> Add Task</Link></Button></div>
      {latestTasks.length ? <div className="divide-y divide-white/[0.035] px-5">{latestTasks.map((task) => <div key={task.id} className="flex items-center justify-between gap-3 py-3"><div className="flex min-w-0 items-center gap-2.5"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" /><div className="min-w-0"><p className="truncate text-[11px] font-medium text-zinc-300">{task.title}</p><p className="mt-0.5 truncate text-[9px] text-zinc-600">{task.project?.name || 'Project'}{task.project?.client?.name ? ` · ${task.project.client.name}` : ''}</p></div></div>{task.dueDate && <span className="shrink-0 text-[9px] text-zinc-500">Due {dateLabel(task.dueDate)}</span>}</div>)}</div> : <div className="flex min-h-[92px] items-center justify-center px-5 text-center text-[11px] text-zinc-600">No open tasks — create one inside a project to see it here.</div>}
    </section>

    <section className="grid gap-3 md:grid-cols-2">
      <article className={`${panel} min-h-[180px]`}><SectionHeading icon={Users} title="Recent Customers" detail="Latest billing activity" href="/dashboard/clients" />{clients.length ? <div className="mt-3 divide-y divide-white/[0.035] px-5">{clients.slice(0, 4).map((client) => <Link href="/dashboard/clients" key={client.id} className="flex items-center justify-between gap-3 py-2.5"><div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[9px] font-semibold text-zinc-300">{(client.company || client.name || 'C').slice(0, 1).toUpperCase()}</span><span className="min-w-0"><span className="block truncate text-[10px] font-medium text-zinc-300">{client.company || client.name}</span><span className="mt-0.5 block truncate text-[9px] text-zinc-600">{client.email || 'Customer'}</span></span></div><span className="text-[9px] text-zinc-600">{dateLabel(client.updatedAt)}</span></Link>)}</div> : <div className="flex min-h-[115px] items-center justify-center px-5 text-[11px] text-zinc-600">No customer activity yet.</div>}</article>
      <article className={`${panel} min-h-[180px]`}><SectionHeading icon={FolderKanban} title="Recent Projects" detail="Active work in progress" href="/dashboard/projects" />{recentProjects.length ? <div className="mt-3 divide-y divide-white/[0.035] px-5">{recentProjects.map((project) => <Link href={`/dashboard/projects`} key={project.id} className="flex items-center justify-between gap-3 py-2.5"><div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.035]"><BriefcaseBusiness className="h-3.5 w-3.5 text-zinc-400" /></span><span className="min-w-0"><span className="block truncate text-[10px] font-medium text-zinc-300">{project.name}</span><span className="mt-0.5 block truncate text-[9px] text-zinc-600">{project.client?.company || project.client?.name || 'No client'} · {project._count?.tasks || 0} tasks</span></span></div><span className="rounded-full border border-white/[0.06] px-2 py-1 text-[8px] capitalize text-zinc-500">{project.status.replace('_', ' ')}</span></Link>)}</div> : <div className="flex min-h-[115px] items-center justify-center px-5 text-[11px] text-zinc-600">No active projects yet.</div>}</article>
    </section>

    <section className={`${panel} px-5 pb-4 pt-4`}><div className="flex items-center justify-between"><div className="flex items-center gap-2.5"><CalendarDays className="h-3.5 w-3.5 text-zinc-500" /><div><h2 className={heading}>Last 3 Months</h2><p className="mt-0.5 text-[10px] text-zinc-600">Monthly balance</p></div></div><Link href="/dashboard/analytics" className="text-[10px] text-zinc-500 hover:text-zinc-200">View report <ArrowUpRight className="ml-0.5 inline h-3 w-3" /></Link></div><div className="mt-4 h-[125px]">{monthly.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly} margin={{ top: 5, right: 4, left: -16, bottom: 0 }}><defs><linearGradient id="runeyMonthlyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a3a3a3" stopOpacity={0.13} /><stop offset="100%" stopColor="#a3a3a3" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="rgba(255,255,255,.035)" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} /><YAxis hide /><Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2c2c2c', borderRadius: 10, fontSize: 10 }} formatter={(value: number) => [money(value), 'Balance']} /><Area dataKey="revenue" type="monotone" stroke="#8e8e8e" strokeWidth={1.5} fill="url(#runeyMonthlyFill)" /></AreaChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-[10px] text-zinc-600">Your monthly balance will appear here.</div>}</div><div className="mt-2 flex justify-end gap-2 text-[9px] text-zinc-600"><span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> Updated just now</span><span>·</span><span>{clients.length} customers</span></div></section>
  </div>;
}
