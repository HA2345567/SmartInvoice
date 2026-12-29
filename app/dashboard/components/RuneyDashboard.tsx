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
import { dashboardDate, inDashboardPeriod } from '@/lib/dashboard-period';
import {RecentDocumentActivity,type ActivityDocument} from './RecentDocumentActivity';

type Invoice = {
  id: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  taxAmount?: number;
  clientCurrency?: string;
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
  expenses: { amount: number; date?: string; currency?: string }[];
  quotes: { id: string; date: string; total: number; currency: string }[] | null;
  monthlyData: MonthlyDatum[];
  invoices: Invoice[];
  clients: Client[];
  projects: Project[];
  tasks: Task[];
  onRefresh: () => void;
  refreshing: boolean;
  documents?: ActivityDocument[];
};

const dateLabel = (value?: string | null) => value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';
const panel = 'overflow-hidden rounded-[22px] border border-white/[0.045] bg-[#262626]';
const heading = 'text-[13px] font-semibold tracking-[-0.02em] text-zinc-100';

function SectionHeading({ icon: Icon, title, detail, href, action }: { icon: typeof Activity; title: string; detail?: string; href?: string; action?: string }) {
  return <div className="flex items-center justify-between gap-3 px-5 pt-5">
    <div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.035] text-zinc-400"><Icon className="h-3.5 w-3.5" strokeWidth={1.7} /></span><div className="min-w-0"><h2 className={heading}>{title}</h2>{detail && <p className="mt-0.5 truncate text-xs text-zinc-400">{detail}</p>}</div></div>
    {href && <Link href={href} className="inline-flex min-h-[24px] shrink-0 items-center text-xs text-zinc-400 transition hover:text-zinc-200">{action || 'View all'} <ArrowUpRight className="ml-0.5 inline h-3 w-3" /></Link>}
  </div>;
}

function Metric({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <article className="group flex min-h-[132px] flex-col justify-between rounded-[21px] border border-white/[0.045] bg-[#262626] p-4 transition-colors hover:bg-[#191919] sm:min-h-[142px] sm:p-[18px]">
    <div className="flex items-center justify-between gap-3"><span className="whitespace-nowrap text-xs font-medium text-zinc-400 sm:text-[11px]">{label}</span></div>
    <div><p title={value} className="truncate text-[25px] font-semibold tracking-[-0.045em] text-zinc-100 sm:text-[28px]">{value}</p><p className="mt-1 truncate text-xs text-zinc-400">{detail}</p></div>
    <div className="h-px w-full bg-gradient-to-r from-white/15 via-white/[0.035] to-transparent" />
  </article>;
}

export function RuneyDashboard({ userName, totalRevenue, totalInvoices, paidInvoices, pendingInvoices, expenses: allExpenses, quotes, monthlyData, invoices: allInvoices, clients, projects, tasks, onRefresh, refreshing, documents=[] }: RuneyDashboardProps) {
  const [range, setRange] = useState('30');
  const [currency, setCurrency] = useState('USD');
  const currencies = Array.from(new Set(['USD', ...allInvoices.map(i => i.clientCurrency || 'USD'), ...allExpenses.map(e => e.currency || 'USD'), ...(quotes || []).map(q => q.currency || 'USD')])).filter(code => /^[A-Z]{3}$/.test(code)).sort();
  const invoices = useMemo(() => allInvoices.filter(i => (i.clientCurrency || 'USD') === currency), [allInvoices, currency]);
  const expenses = useMemo(() => allExpenses.filter(e => (e.currency || 'USD') === currency), [allExpenses, currency]);
  const money = (value: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(Number.isFinite(value) ? value : 0);
  const quoted = quotes === null ? null : quotes.filter(q => (q.currency || 'USD') === currency && inDashboardPeriod(q.date, Number(range))).reduce((sum, q) => sum + Number(q.total || 0), 0);
  const greeting = new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 18 ? 'Good afternoon' : 'Good evening';
  const periodInvoices = useMemo(() => {
    return invoices.filter((invoice) => inDashboardPeriod(invoice.createdAt || invoice.date || invoice.paidDate, Number(range)));
  }, [invoices, range]);
  const inPeriod = (value?: string | null) => inDashboardPeriod(value, Number(range));
  const periodPaid = invoices.filter((invoice) => invoice.status === 'paid' && inPeriod(invoice.paidDate || invoice.date || invoice.createdAt));
  const expenseTotal = expenses.filter((expense) => inPeriod(expense.date)).reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const taxTotal = periodPaid.reduce((sum, invoice) => sum + Number(invoice.taxAmount || 0), 0);
  const periodPaidAmount = periodPaid.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const periodRevenue = periodPaidAmount;
  const periodInvoiceCount = periodInvoices.length;
  const periodPaidCount = periodPaid.length;
  const periodPendingCount = periodInvoices.filter((invoice) => ['sent', 'pending', 'overdue'].includes(invoice.status)).length;
  const overdue = periodInvoices.filter((invoice) => invoice.status === 'overdue');
  const overdueAmount = overdue.reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const openAmount = periodInvoices.filter((invoice) => ['sent', 'pending', 'overdue'].includes(invoice.status)).reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
  const openTasks = tasks.filter((task) => task.status !== 'done');
  const completedTasks = tasks.length - openTasks.length;
  const issuedCount = periodInvoices.filter(invoice=>!['draft','void','cancelled'].includes(invoice.status)).length;
  const health = issuedCount ? Math.max(0,Math.round((periodPaidCount / issuedCount)*100 - (overdue.length / issuedCount)*25)) : 0;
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
      return { key: date.toDateString(), day: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), paid: 0, invoiced: 0, quoted: 0, expenses: 0, balance: 0 };
    });
    const byDate = new Map(points.map((point, index) => [point.key, index]));
    invoices.forEach((invoice) => {
      const sourceDate = invoice.status === 'paid' ? invoice.paidDate || invoice.date || invoice.createdAt : invoice.date || invoice.createdAt;
      if (!sourceDate) return;
      const index = byDate.get(dashboardDate(sourceDate)?.toDateString() || '');
      if (index === undefined) return;
      if (!['draft','void','cancelled'].includes(invoice.status)) points[index].invoiced += Number(invoice.amount || 0);
      if (invoice.status === 'paid') points[index].paid += Number(invoice.amount || 0);
    });
    (documents || []).forEach((doc) => {
      if (doc.kind.toLowerCase() !== 'quote' || !doc.date) return;
      const index = byDate.get(dashboardDate(doc.date)?.toDateString() || '');
      if (index !== undefined) points[index].quoted += Number(doc.amount || 0);
    });
    expenses.forEach((expense) => {
      if (!expense.date) return;
      const index = byDate.get(dashboardDate(expense.date)?.toDateString() || '');
      if (index !== undefined) points[index].expenses += Number(expense.amount || 0);
    });
    let balance = 0, totalPaid = 0, totalInvoiced = 0, totalQuoted = 0, totalExpenses = 0;
    return points.map((point) => {
      totalPaid += point.paid;
      totalInvoiced += point.invoiced;
      totalQuoted += point.quoted;
      totalExpenses += point.expenses;
      balance += point.paid - point.expenses;
      return {
        ...point,
        paid: totalPaid,
        invoiced: totalInvoiced,
        quoted: totalQuoted,
        expenses: totalExpenses,
        balance,
      };
    });
  }, [invoices, expenses, documents, range]);

  const recentActivity = useMemo(() => {
    const combined: Array<{ id: string; title: string; subtitle: string; amount: number; currency?: string; date?: string; href: string }> =
      documents && documents.length
        ? documents.map((doc) => ({
            id: `${doc.kind}-${doc.id}`,
            title: `${doc.kind} · ${doc.title} · ${doc.status}`,
            subtitle: dateLabel(doc.date),
            amount: Number(doc.amount || 0),
            currency: doc.currency,
            date: doc.date,
            href: doc.href,
          }))
        : invoices.map((invoice) => ({
            id: `invoice-${invoice.id}`,
            title: `Invoice ${invoice.invoiceNumber} · ${invoice.status}`,
            subtitle: `${invoice.clientName} · ${dateLabel(invoice.createdAt || invoice.date)}`,
            amount: Number(invoice.amount || 0),
            currency: invoice.clientCurrency,
            date: invoice.createdAt || invoice.date,
            href: '/dashboard/invoices',
          }));
    return combined.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());
  }, [documents, invoices]);
  const recentProjects = projects.filter((project) => project.status === 'active' || project.status === 'planning').slice(0, 4);
  const latestTasks = openTasks.slice(0, 5);
  const monthly = Array.from({length: 3}, (_, index) => {
    const date = new Date(); date.setDate(1); date.setMonth(date.getMonth() - 2 + index);
    const revenue = invoices.filter(invoice => {
      const paid = dashboardDate(invoice.paidDate || invoice.date || invoice.createdAt);
      return invoice.status === 'paid' && paid && paid.getFullYear() === date.getFullYear() && paid.getMonth() === date.getMonth();
    }).reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0);
    return {month: date.toLocaleDateString('en-US', {month:'short'}), revenue};
  });

  return <div className="workspace-dashboard space-y-4 pb-8 pt-5 text-zinc-100 sm:space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4 pt-1">
      <div><h1 className="text-[25px] font-semibold tracking-[-0.045em] text-zinc-100 sm:text-[28px]">{greeting}, {userName}</h1><p className="mt-1 text-[12px] text-zinc-400">Here&apos;s an overview of your business performance.</p></div>
      <div className="flex items-center gap-2">
        <label className="relative"><select aria-label="Dashboard currency" value={currency} onChange={(event) => setCurrency(event.target.value)} className="h-9 rounded-full border border-white/[0.07] bg-[#262626] px-3 text-[11px] text-zinc-300">{currencies.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
        <label className="relative"><select aria-label="Dashboard date range" value={range} onChange={(event) => setRange(event.target.value)} className="h-9 appearance-none rounded-full border border-white/[0.07] bg-[#262626] py-0 pl-3.5 pr-8 text-[11px] font-medium text-zinc-300 outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-background transition hover:bg-[#1b1b1b] focus:border-zinc-500"><option value="7">Last 7 Days</option><option value="30">Last 30 Days</option><option value="90">Last 90 Days</option></select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" /></label>
        <Button asChild variant="outline" size="icon" aria-label="Customize dashboard" className="h-9 w-9 rounded-full border-white/[0.07] bg-[#262626] text-zinc-400 hover:bg-[#1b1b1b]"><Link href="/dashboard/settings"><Settings2 className="h-3.5 w-3.5" /></Link></Button>
        <Button type="button" variant="outline" size="icon" aria-label="Refresh dashboard" onClick={onRefresh} disabled={refreshing} className="h-9 w-9 rounded-full border-white/[0.07] bg-[#262626] text-zinc-400 hover:bg-[#1b1b1b]"><RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /></Button>
      </div>
    </div>

    <section aria-label="Business summary" className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
      <Metric label="Revenue" value={money(periodRevenue)} detail="Selected period" />
      <Metric label="Open" value={money(openAmount)} detail={`${periodPendingCount.toLocaleString()} invoices`} />
      <Metric label="Paid" value={money(periodPaidAmount || periodRevenue)} detail={`${periodPaidCount.toLocaleString()} invoices`} />
      <Metric label="Overdue" value={money(overdueAmount)} detail={`${overdue.length} invoices`} />
      <Metric label="Total cashflow" value={money(profit)} detail="Selected period" />
    </section>

    <section className={`${panel} px-4 pb-3 pt-4 sm:px-5`} aria-label="Cashflow balance chart">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-medium text-zinc-400">Balance</p><p className="mt-0.5 text-[27px] font-semibold tracking-[-0.045em] text-zinc-100">{money(profit)}</p></div><div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px] text-zinc-400"><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Paid <b className="font-medium text-zinc-200">{periodPaidCount}</b></span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-zinc-200" />Invoiced <b className="font-medium text-zinc-200">{periodInvoiceCount}</b></span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-sky-400" />Quoted <b className="font-medium text-zinc-200">{quoted === null ? 'Unavailable' : money(quoted)}</b></span><span className="flex items-center gap-1.5"><i className="h-1.5 w-1.5 rounded-full bg-rose-500" />Expenses <b className="font-medium text-zinc-200">{money(expenseTotal)}</b></span></div></div>
      <div className="h-[210px] w-full sm:h-[250px]" role="img" aria-label="Paid, invoiced, quoted, and expenses over the selected period"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}><defs><linearGradient id="runeyInvoicedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#e4e4e7" stopOpacity={0.14} /><stop offset="100%" stopColor="#e4e4e7" stopOpacity={0.0} /></linearGradient><linearGradient id="runeyPaidFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.22} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.0} /></linearGradient><linearGradient id="runeyQuotedFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#38bdf8" stopOpacity={0.14} /><stop offset="100%" stopColor="#38bdf8" stopOpacity={0.0} /></linearGradient><linearGradient id="runeyExpensesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#f43f5e" stopOpacity={0.18} /><stop offset="100%" stopColor="#f43f5e" stopOpacity={0.0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="rgba(255,255,255,.045)" /><XAxis dataKey="day" axisLine={false} tickLine={false} interval={Math.max(1, Math.floor(Number(range) / 14))} tick={{ fill: '#71717a', fontSize: 10 }} /><YAxis hide domain={[0, 'auto']} /><Tooltip contentStyle={{ background: '#18181b', border: '1px solid #2c2c2c', borderRadius: 12, fontSize: 11, color: '#f4f4f5' }} formatter={(value: number, name: string) => [money(value), name.charAt(0).toUpperCase() + name.slice(1)]} /><Area type="monotone" dataKey="invoiced" name="Invoiced" stroke="#e4e4e7" strokeWidth={1.8} fill="url(#runeyInvoicedFill)" activeDot={{ r: 3, fill: '#e4e4e7', stroke: '#e4e4e7' }} /><Area type="monotone" dataKey="quoted" name="Quoted" stroke="#38bdf8" strokeWidth={1.8} strokeDasharray="4 3" fill="url(#runeyQuotedFill)" activeDot={{ r: 3, fill: '#38bdf8', stroke: '#38bdf8' }} /><Area type="monotone" dataKey="paid" name="Paid" stroke="#10b981" strokeWidth={2.2} fill="url(#runeyPaidFill)" activeDot={{ r: 3.5, fill: '#10b981', stroke: '#10b981' }} /><Area type="monotone" dataKey="expenses" name="Expenses" stroke="#f43f5e" strokeWidth={1.8} fill="url(#runeyExpensesFill)" activeDot={{ r: 3, fill: '#f43f5e', stroke: '#f43f5e' }} /></AreaChart></ResponsiveContainer></div>
    </section>

    <section className="grid gap-3 md:grid-cols-2">
      <article className={`${panel} min-h-[165px]`}><SectionHeading icon={Activity} title="Activities" detail={`${recentActivity.length} updates`} />{recentActivity.length ? <div className="mt-3 max-h-[260px] divide-y divide-white/[0.04] overflow-y-auto px-5">{recentActivity.map((item) => <Link key={item.id} href={item.href} className="flex items-center justify-between gap-3 py-2.5 transition hover:bg-white/[0.02]"><div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.035]"><FileText className="h-3.5 w-3.5 text-zinc-400" /></span><div className="min-w-0"><p className="truncate text-xs font-medium text-zinc-300">{item.title}</p><p className="mt-0.5 truncate text-[11px] text-zinc-400">{item.subtitle}</p></div></div><span className="shrink-0 text-xs tabular-nums text-zinc-400">{money(item.amount)}</span></Link>)}</div> : <div className="flex min-h-[95px] items-center justify-center px-5 text-[11px] text-zinc-400">No activity yet.</div>}</article>
      <article className={`${panel} min-h-[165px]`}>
        <SectionHeading icon={ListTodo} title="Next actions" detail="Keep work moving"/>
        <div className="space-y-1 px-5 pb-4 pt-2">
          <Link href="/dashboard/reminders" className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-xs text-zinc-300 hover:bg-white/5"><span>Review overdue invoices</span><span className="flex items-center gap-2 text-zinc-400">{overdue.length}<ArrowUpRight size={14}/></span></Link>
          <Link href="/dashboard/tasks" className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-xs text-zinc-300 hover:bg-white/5"><span>Review open tasks</span><span className="flex items-center gap-2 text-zinc-400">{openTasks.length}<ArrowUpRight size={14}/></span></Link>
        </div>
      </article>
    </section>

    <section aria-label="Business health metrics" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {[
        { label: 'Net Revenue', value: money(periodRevenue), percent: periodRevenue ? '100%' : '0%' },
        { label: 'VAT', value: money(taxTotal), percent: periodRevenue ? `${Math.round((taxTotal / periodRevenue) * 100)}%` : '0%' },
        { label: 'Expenses', value: money(expenseTotal), percent: periodRevenue ? `${Math.round((expenseTotal / periodRevenue) * 100)}%` : '0%' },
        { label: 'Profit', value: money(profit), percent: periodRevenue ? `${margin}%` : '0%' },
        { label: 'Margin', value: `${margin}%`, percent: '' },
      ].map((item) => <article key={item.label} className="min-h-[102px] rounded-[19px] border border-white/[0.045] bg-[#262626] p-4"><div className="flex items-center justify-between gap-2"><p className="text-xs font-medium text-zinc-400">{item.label}</p>{item.percent && <span className="rounded-full bg-white/[0.04] px-1.5 py-0.5 text-[11px] text-zinc-400">{item.percent}</span>}</div><p className="mt-2 text-[20px] font-semibold tracking-[-0.04em] text-zinc-100">{item.value}</p></article>)}
      <article className="min-h-[102px] rounded-[19px] border border-white/[0.045] bg-[#262626] p-4"><div className="flex items-start justify-between gap-2"><div><p className="text-xs font-medium text-zinc-400">Business Health</p><p className="mt-2 max-w-[80px] truncate text-[15px] font-semibold tracking-tight text-zinc-100">{health >= 80 ? 'Excellent' : health >= 55 ? 'Good' : 'Needs care'}</p></div><div className="relative mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ background: `conic-gradient(#84cc16 ${health * 3.6}deg, #303030 0deg)` }}><span className="absolute inset-[3px] flex items-center justify-center rounded-full bg-[#262626] text-xs font-semibold tabular-nums text-zinc-200">{health}</span></div></div></article>
    </section>

    <RecentDocumentActivity documents={documents}/>

    <section className={panel}>
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.04] px-5 py-4"><div><div className="flex items-center gap-2"><ListTodo className="h-3.5 w-3.5 text-zinc-400" /><h2 className={heading}>Latest Tasks</h2><span className="text-[11px] text-zinc-400">{completedTasks} of {tasks.length} done</span></div><p className="mt-1 text-xs text-zinc-400">Your active work at a glance</p></div><Button asChild size="sm" className="h-8 gap-1.5 rounded-full bg-zinc-100 px-3 text-xs font-semibold text-zinc-950 hover:bg-white"><Link href="/dashboard/tasks"><Plus className="h-3.5 w-3.5" /> Add Task</Link></Button></div>
      {latestTasks.length ? <div className="divide-y divide-white/[0.035] px-5">{latestTasks.map((task) => <div key={task.id} className="flex items-center justify-between gap-3 py-3"><div className="flex min-w-0 items-center gap-2.5"><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" /><div className="min-w-0"><p className="truncate text-[11px] font-medium text-zinc-300">{task.title}</p><p className="mt-0.5 truncate text-[11px] text-zinc-400">{task.project?.name || 'Project'}{task.project?.client?.name ? ` · ${task.project.client.name}` : ''}</p></div></div>{task.dueDate && <span className="shrink-0 text-[11px] text-zinc-400">Due {dateLabel(task.dueDate)}</span>}</div>)}</div> : <div className="flex min-h-[92px] items-center justify-center px-5 text-center text-[11px] text-zinc-400">No open tasks — create one inside a project to see it here.</div>}
    </section>

    <section className="grid gap-3 md:grid-cols-2">
      <article className={`${panel} min-h-[180px]`}><SectionHeading icon={Users} title="Recent Customers" detail="Latest billing activity" href="/dashboard/clients" />{clients.length ? <div className="mt-3 divide-y divide-white/[0.035] px-5">{clients.slice(0, 4).map((client) => <Link href="/dashboard/clients" key={client.id} className="flex items-center justify-between gap-3 py-2.5"><div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-800 text-[11px] font-semibold text-zinc-300">{(client.company || client.name || 'C').slice(0, 1).toUpperCase()}</span><span className="min-w-0"><span className="block truncate text-xs font-medium text-zinc-300">{client.company || client.name}</span><span className="mt-0.5 block truncate text-[11px] text-zinc-400">{client.email || 'Customer'}</span></span></div><span className="text-[11px] text-zinc-400">{dateLabel(client.updatedAt)}</span></Link>)}</div> : <div className="flex min-h-[115px] items-center justify-center px-5 text-[11px] text-zinc-400">No customer activity yet.</div>}</article>
      <article className={`${panel} min-h-[180px]`}><SectionHeading icon={FolderKanban} title="Recent Projects" detail="Active work in progress" href="/dashboard/projects" />{recentProjects.length ? <div className="mt-3 divide-y divide-white/[0.035] px-5">{recentProjects.map((project) => <Link href={`/dashboard/projects`} key={project.id} className="flex items-center justify-between gap-3 py-2.5"><div className="flex min-w-0 items-center gap-2.5"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/[0.035]"><BriefcaseBusiness className="h-3.5 w-3.5 text-zinc-400" /></span><span className="min-w-0"><span className="block truncate text-xs font-medium text-zinc-300">{project.name}</span><span className="mt-0.5 block truncate text-[11px] text-zinc-400">{project.client?.company || project.client?.name || 'No client'} · {project._count?.tasks || 0} tasks</span></span></div><span className="rounded-full border border-white/[0.06] px-2 py-1 text-[11px] capitalize text-zinc-400">{project.status.replace('_', ' ')}</span></Link>)}</div> : <div className="flex min-h-[115px] items-center justify-center px-5 text-[11px] text-zinc-400">No active projects yet.</div>}</article>
    </section>

    <section className={`${panel} px-5 pb-4 pt-4`}><div className="flex items-center justify-between"><div className="flex items-center gap-2.5"><CalendarDays className="h-3.5 w-3.5 text-zinc-400" /><div><h2 className={heading}>Last 3 Months</h2><p className="mt-0.5 text-xs text-zinc-400">Monthly paid revenue</p></div></div><Link href="/dashboard/reports" className="text-xs text-zinc-400 hover:text-zinc-200">View report <ArrowUpRight className="ml-0.5 inline h-3 w-3" /></Link></div><div className="mt-4 h-[125px]">{monthly.length ? <ResponsiveContainer width="100%" height="100%"><AreaChart data={monthly} margin={{ top: 5, right: 4, left: -16, bottom: 0 }}><defs><linearGradient id="runeyMonthlyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a3a3a3" stopOpacity={0.13} /><stop offset="100%" stopColor="#a3a3a3" stopOpacity={0} /></linearGradient></defs><CartesianGrid vertical={false} stroke="rgba(255,255,255,.035)" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} /><YAxis hide /><Tooltip contentStyle={{ background: '#1a1a1a', border: '1px solid #2c2c2c', borderRadius: 10, fontSize: 10 }} formatter={(value: number) => [money(value), 'Paid revenue']} /><Area dataKey="revenue" type="monotone" stroke="#8e8e8e" strokeWidth={1.5} fill="url(#runeyMonthlyFill)" /></AreaChart></ResponsiveContainer> : <div className="flex h-full items-center justify-center text-xs text-zinc-400">Your monthly balance will appear here.</div>}</div><div className="mt-2 flex justify-end gap-2 text-[11px] text-zinc-400"><span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" /> Updated just now</span><span>·</span><span>{clients.length} customers</span></div></section>
  </div>;
}
