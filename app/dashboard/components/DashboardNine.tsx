'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  CalendarDays,
  CheckCircle2,
  Clock3,
  FilePlus2,
  FileText,
  FolderKanban,
  Receipt,
  RefreshCw,
  Timer,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MacIcon } from '@/components/ui/mac-icon';

type MonthlyDatum = { month: string; revenue: number; invoices: number };
type ClientDatum = { name: string; company?: string; totalAmount: number; totalInvoices: number };
type InvoiceDatum = {
  id: string;
  invoiceNumber: string;
  clientName: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  dueDate?: string;
  createdAt?: string;
  date?: string;
};

type DashboardNineProps = {
  userName: string;
  totalRevenue: number;
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  averageInvoiceValue: number;
  monthlyData: MonthlyDatum[];
  distribution: { paid: number; pending: number; draft: number; overdue: number };
  topClients: ClientDatum[];
  recentInvoices: InvoiceDatum[];
  allInvoices: InvoiceDatum[];
  onRefresh: () => void;
  refreshing: boolean;
  formatDate: (date?: string | null, pattern?: string) => string;
};

const money = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value || 0);

const statusStyles: Record<InvoiceDatum['status'], string> = {
  paid: 'border-emerald-400/20 bg-emerald-400/10 text-emerald-300',
  sent: 'border-sky-400/20 bg-sky-400/10 text-sky-300',
  overdue: 'border-rose-400/20 bg-rose-400/10 text-rose-300',
  draft: 'border-zinc-400/20 bg-zinc-400/10 text-zinc-300',
};

const chartTooltipStyle = {
  backgroundColor: '#111114',
  border: '1px solid rgba(255,255,255,.12)',
  borderRadius: 6,
  color: '#f4f4f5',
  fontSize: 12,
};

function PanelHeading({ icon: Icon, title, detail, action }: {
  icon?: typeof Activity;
  title: string;
  detail?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-[58px] items-center justify-between gap-3 border-b border-dashboard-border px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        {Icon && <Icon className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden="true" />}
        <div className="min-w-0">
          <h2 className="truncate text-[13px] font-medium text-zinc-100">{title}</h2>
          {detail && <p className="mt-0.5 truncate text-[11px] text-zinc-500">{detail}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

function MetricCard({ label, value, detail, icon: Icon, spark, tint }: {
  label: string;
  value: string;
  detail: string;
  icon: typeof Banknote;
  spark: number[];
  tint: string;
}) {
  const maximum = Math.max(...spark, 1);
  return (
    <Card className="relative flex min-h-[84px] items-center justify-between overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface px-3 py-3 shadow-none transition-colors hover:border-white/20 sm:px-4">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-[11px] text-zinc-400"><Icon className={`h-3.5 w-3.5 ${tint}`} />{label}</p>
        <p className="mt-1.5 text-[21px] font-semibold leading-none tracking-tight text-zinc-50">{value}</p>
        <p className="mt-1 truncate text-[9px] text-zinc-500">{detail}</p>
      </div>
      <div className="ml-3 flex h-10 shrink-0 items-end gap-[3px] opacity-55" aria-hidden="true">
        {spark.slice(-8).map((point, index) => (
          <span key={index} className="w-1.5 rounded-t-[2px] bg-zinc-300" style={{ height: `${Math.max(10, (point / maximum) * 100)}%` }} />
        ))}
      </div>
    </Card>
  );
}

function RevenueChart({ data }: { data: MonthlyDatum[] }) {
  const [range, setRange] = useState<'1M' | '3M' | '6M' | '12M'>('6M');
  const visible = data.slice(-(range === '1M' ? 1 : range === '3M' ? 3 : range === '6M' ? 6 : 12));
  const total = visible.reduce((sum, item) => sum + item.revenue, 0);

  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading
        icon={Activity}
        title="Revenue trend"
        detail="Invoice revenue over time"
        action={<div className="flex items-center gap-1" aria-label="Revenue period">
          {(['1M', '3M', '6M', '12M'] as const).map((item) => (
            <Button key={item} type="button" size="sm" variant="ghost" aria-pressed={range === item} onClick={() => setRange(item)} className={`h-7 min-w-9 rounded px-2 text-[10px] ${range === item ? 'bg-zinc-800 text-zinc-100 hover:bg-zinc-800' : 'text-zinc-500 hover:text-zinc-200'}`}>{item}</Button>
          ))}
        </div>}
      />
      <div className="px-4 pb-3 pt-3 sm:px-5">
        <div className="mb-1 flex items-end justify-between gap-3">
          <div><p className="text-2xl font-semibold tracking-tight text-zinc-50">{money(total)}</p><p className="mt-1 text-[10px] text-zinc-500">Total for selected period</p></div>
          <span className="mb-1 flex items-center gap-1.5 text-[10px] text-zinc-500"><span className="h-2 w-2 rounded-sm bg-zinc-300" /> Revenue</span>
        </div>
        <div className="h-[220px] w-full" role="img" aria-label="Invoice revenue by month">
          {visible.length ? <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={visible} margin={{ top: 10, right: 6, bottom: 0, left: -14 }}>
              <defs><linearGradient id="invoiceRevenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a1a1aa" stopOpacity={0.35} /><stop offset="95%" stopColor="#a1a1aa" stopOpacity={0.03} /></linearGradient></defs>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,.08)" strokeDasharray="3 5" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
              <YAxis tickFormatter={(value: number) => value >= 1000 ? `${Math.round(value / 1000)}k` : String(value)} axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
              <Tooltip contentStyle={chartTooltipStyle} formatter={(value: number) => [money(value), 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#d4d4d8" strokeWidth={2} fill="url(#invoiceRevenueFill)" activeDot={{ r: 4, fill: '#fff' }} />
            </AreaChart>
          </ResponsiveContainer> : <div className="flex h-full items-center justify-center text-xs text-zinc-500">Revenue history will appear here.</div>}
        </div>
      </div>
    </Card>
  );
}

function InvoiceVolumeChart({ data }: { data: MonthlyDatum[] }) {
  const values = data.slice(-12);
  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={FileText} title="Invoice volume" detail="Documents created by month" />
      <div className="px-4 pb-3 pt-4 sm:px-5">
        <p className="text-2xl font-semibold tracking-tight text-zinc-50">{values.reduce((sum, item) => sum + item.invoices, 0).toLocaleString()}</p>
        <p className="mt-1 text-[10px] text-zinc-500">Invoices in the selected view</p>
        <div className="mt-3 h-[220px] w-full" role="img" aria-label="Invoice count by month">
          {values.length ? <ResponsiveContainer width="100%" height="100%">
            <BarChart data={values} margin={{ top: 8, right: 2, bottom: 0, left: -18 }}>
              <CartesianGrid vertical={false} stroke="rgba(255,255,255,.07)" strokeDasharray="3 5" />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} />
              <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 9 }} />
              <Tooltip contentStyle={chartTooltipStyle} formatter={(value: number) => [value, 'Invoices']} />
              <Bar dataKey="invoices" fill="#a1a1aa" radius={[2, 2, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer> : <div className="flex h-full items-center justify-center text-xs text-zinc-500">Invoice history will appear here.</div>}
        </div>
      </div>
    </Card>
  );
}

function InvoiceFunnel({ totalInvoices, distribution }: { totalInvoices: number; distribution: DashboardNineProps['distribution'] }) {
  const issued = distribution.paid + distribution.pending + distribution.overdue;
  const stages = [
    { label: 'Created', count: totalInvoices, color: '#d4d4d8' },
    { label: 'Issued', count: issued, color: '#a1a1aa' },
    { label: 'Collected', count: distribution.paid, color: '#71717a' },
  ];
  const base = Math.max(totalInvoices, 1);
  const conversion = totalInvoices ? Math.round((distribution.paid / totalInvoices) * 100) : 0;

  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={ArrowDownRight} title="Invoice conversion" detail={`${conversion}% of created invoices are paid`} />
      <div className="grid min-h-[270px] grid-cols-3 px-4 pb-5 pt-4 sm:px-5">
        {stages.map((stage, index) => {
          const width = Math.max(30, (stage.count / base) * 100);
          return <div key={stage.label} className="flex min-w-0 flex-col items-center justify-end border-r border-dashboard-border last:border-0">
            <div className="mb-3 text-center"><p className="text-lg font-semibold tabular-nums text-zinc-100">{stage.count.toLocaleString()}</p><p className="mt-0.5 text-[10px] text-zinc-500">{index === 0 ? '100%' : `${Math.round((stage.count / base) * 100)}%`}</p></div>
            <div className="flex h-[150px] w-full items-end justify-center px-1">
              <div className="flex h-full items-end justify-center transition-all" style={{ width: `${width}%` }}>
                <div className="h-full w-full" style={{ backgroundColor: stage.color, opacity: 0.62, clipPath: 'polygon(0 0, 100% 0, 86% 100%, 14% 100%)' }} />
              </div>
            </div>
            <p className="mt-3 text-center text-[10px] text-zinc-500">{stage.label}</p>
          </div>;
        })}
      </div>
      {!totalInvoices && <p className="-mt-3 pb-4 text-center text-xs text-zinc-500">Your invoice flow will appear after you create an invoice.</p>}
    </Card>
  );
}

function PaymentStatus({ distribution }: { distribution: DashboardNineProps['distribution'] }) {
  const data = [
    { name: 'Paid', value: distribution.paid, color: '#a1a1aa' },
    { name: 'Awaiting payment', value: distribution.pending, color: '#71717a' },
    { name: 'Overdue', value: distribution.overdue, color: '#d4d4d8' },
    { name: 'Draft', value: distribution.draft, color: '#3f3f46' },
  ];
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const chartData = total ? data.filter((item) => item.value > 0) : [{ name: 'No invoices', value: 1, color: '#27272a' }];
  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={Receipt} title="Invoice status" detail={`${total.toLocaleString()} total invoices`} />
      <div className="flex min-h-[270px] flex-col items-center justify-center gap-3 px-4 py-4 sm:flex-row sm:gap-2 sm:px-5">
        <div className="relative h-[190px] w-[190px] shrink-0" role="img" aria-label={`Invoice status chart for ${total} invoices`}>
          <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={2} stroke="none">{chartData.map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip contentStyle={chartTooltipStyle} /></PieChart></ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-semibold tabular-nums text-zinc-100">{total.toLocaleString()}</span><span className="text-[10px] text-zinc-500">invoices</span></div>
        </div>
        <div className="grid w-full grid-cols-2 gap-x-3 gap-y-2 text-[10px] sm:grid-cols-1">
          {data.map((item) => <div key={item.name} className="flex min-w-0 items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-1.5 truncate text-zinc-400"><span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ backgroundColor: item.color }} />{item.name}</span><span className="shrink-0 tabular-nums text-zinc-300">{item.value.toLocaleString()}</span></div>)}
        </div>
      </div>
    </Card>
  );
}

function TopClients({ clients }: { clients: ClientDatum[] }) {
  const maximum = Math.max(...clients.map((item) => item.totalAmount), 1);
  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={Users} title="Top clients" detail="By invoice value" action={<Button asChild variant="ghost" size="sm" className="h-7 px-1.5 text-[10px] text-zinc-400"><Link href="/dashboard/clients">View all <ArrowUpRight className="ml-1 h-3 w-3" /></Link></Button>} />
      <div className="space-y-3 px-4 py-4">
        {clients.length ? clients.slice(0, 5).map((client, index) => <div key={`${client.name}-${index}`}>
          <div className="mb-1 flex items-center justify-between gap-2 text-[10px]"><span className="truncate text-zinc-300">{client.company || client.name}</span><span className="shrink-0 tabular-nums text-zinc-400">{money(client.totalAmount)}</span></div>
          <div className="h-1 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-zinc-400" style={{ width: `${Math.max(3, (client.totalAmount / maximum) * 100)}%` }} /></div>
          <p className="mt-1 text-[9px] text-zinc-600">{client.totalInvoices} invoices</p>
        </div>) : <p className="py-6 text-center text-xs text-zinc-500">Client revenue will appear here as invoices are paid.</p>}
      </div>
    </Card>
  );
}

function InvoiceActivityHeatmap({ invoices }: { invoices: InvoiceDatum[] }) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const counts = useMemo(() => {
    const rows = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
    invoices.forEach((invoice) => {
      const value = invoice.createdAt || invoice.date;
      if (!value) return;
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return;
      rows[(date.getDay() + 6) % 7][date.getHours()] += 1;
    });
    return rows;
  }, [invoices]);
  const maximum = Math.max(...counts.flat(), 0);
  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={Activity} title="Invoice activity" detail="Creation time by day and hour" />
      <div className="px-4 py-4">
        <div className="space-y-2" role="img" aria-label="Invoice creation heatmap from Monday through Sunday">
          {counts.map((row, day) => <div key={days[day]} className="grid grid-cols-[24px_1fr] items-center gap-1.5">
            <span className="text-[9px] text-zinc-500">{days[day]}</span>
            <div className="grid gap-[2px]" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
              {row.map((count, hour) => <span key={hour} className="aspect-square rounded-[1px]" title={`${days[day]} ${hour}:00: ${count} invoices`} style={{ backgroundColor: count ? `rgba(161,161,170,${0.22 + (count / Math.max(maximum, 1)) * 0.66})` : 'rgba(255,255,255,.055)' }} />)}
            </div>
          </div>)}
        </div>
        <div className="ml-[30px] mt-2 flex justify-between text-[9px] text-zinc-600"><span>12a</span><span>6a</span><span>12p</span><span>6p</span><span>12a</span></div>
        {!maximum && <p className="mt-3 text-center text-[10px] text-zinc-500">Activity will show here when invoices have creation dates.</p>}
      </div>
    </Card>
  );
}

function RecentInvoices({ invoices, formatDate }: { invoices: InvoiceDatum[]; formatDate: DashboardNineProps['formatDate'] }) {
  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={FileText} title="Recent invoices" detail="Latest documents" action={<Button asChild variant="ghost" size="sm" className="h-7 px-1.5 text-[10px] text-zinc-400"><Link href="/dashboard/invoices">View all <ArrowRight className="ml-1 h-3 w-3" /></Link></Button>} />
      <div className="px-3 pb-2">
        {invoices.length ? <Table className="text-[10px]">
          <TableHeader><TableRow className="border-dashboard-border hover:bg-transparent"><TableHead className="h-8 px-1.5 text-[9px]">Invoice</TableHead><TableHead className="h-8 px-1.5 text-right text-[9px]">Amount</TableHead></TableRow></TableHeader>
          <TableBody>{invoices.slice(0, 5).map((invoice) => <TableRow key={invoice.id} className="border-dashboard-border hover:bg-white/[0.025]">
            <TableCell className="max-w-[105px] px-1.5 py-2"><span className="block truncate font-medium text-zinc-300">{invoice.invoiceNumber}</span><span className="block truncate text-[9px] text-zinc-500">{invoice.clientName} · {formatDate(invoice.dueDate, 'MMM dd')}</span></TableCell>
            <TableCell className="px-1.5 py-2 text-right"><span className="block tabular-nums text-zinc-200">{money(invoice.amount)}</span><Badge variant="outline" className={`mt-1 h-4 border px-1 text-[8px] capitalize ${statusStyles[invoice.status]}`}>{invoice.status}</Badge></TableCell>
          </TableRow>)}</TableBody>
        </Table> : <p className="py-7 text-center text-xs text-zinc-500">No invoices yet.</p>}
      </div>
    </Card>
  );
}

function QuickActions() {
  const actions = [
    { href: '/dashboard/create/select-type', icon: FilePlus2, title: 'Create invoice', detail: 'Build a new invoice' },
    { href: '/dashboard/reminders', icon: Clock3, title: 'Payment reminders', detail: 'Follow up on balances' },
    { href: '/dashboard/clients', icon: Users, title: 'Manage clients', detail: 'Open client directory' },
    { href: '/dashboard/projects', icon: FolderKanban, title: 'Manage projects', detail: 'Keep client work moving' },
    { href: '/dashboard/time', icon: Timer, title: 'Track time', detail: 'Record billable hours' },
    { href: '/dashboard/reports', icon: Banknote, title: 'View reports', detail: 'Review billing activity' },
  ];
  return (
    <Card className="overflow-hidden rounded-md border-dashboard-border bg-dashboard-surface shadow-none">
      <PanelHeading icon={Activity} title="Quick actions" detail="Shortcuts for your workflow" />
      <div className="space-y-1 p-2.5">
        {actions.map(({ href, icon: Icon, title, detail }) => <Button key={href} asChild variant="ghost" className="h-auto min-h-[47px] w-full justify-start gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-white/[0.045]">
          <Link href={href}>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded border border-dashboard-border bg-white/[0.025]"><Icon className="h-3.5 w-3.5 text-zinc-400" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-[10px] font-medium text-zinc-200">{title}</span><span className="mt-0.5 block truncate text-[9px] text-zinc-500">{detail}</span></span>
            <ArrowUpRight className="h-3 w-3 text-zinc-600" />
          </Link>
        </Button>)}
      </div>
    </Card>
  );
}

export function DashboardNine({
  userName,
  totalRevenue,
  totalInvoices,
  paidInvoices,
  pendingInvoices,
  averageInvoiceValue,
  monthlyData,
  distribution,
  topClients,
  recentInvoices,
  allInvoices,
  onRefresh,
  refreshing,
  formatDate,
}: DashboardNineProps) {
  const issued = distribution.paid + distribution.pending + distribution.overdue;
  const collectionRate = totalInvoices ? Math.round((paidInvoices / totalInvoices) * 100) : 0;
  const volume = monthlyData.map((item) => item.invoices);
  const revenue = monthlyData.map((item) => item.revenue);
  const averages = monthlyData.map((item) => item.invoices ? item.revenue / item.invoices : 0);
  const rates = monthlyData.map((_, index) => Math.round(((index + 1) / Math.max(monthlyData.length, 1)) * collectionRate));

  const metrics = [
    { label: 'Total revenue', value: money(totalRevenue), detail: `${paidInvoices.toLocaleString()} paid invoices`, icon: Banknote, tint: 'text-zinc-300', spark: revenue },
    { label: 'Invoices issued', value: totalInvoices.toLocaleString(), detail: `${pendingInvoices.toLocaleString()} awaiting payment`, icon: Receipt, tint: 'text-zinc-300', spark: volume },
    { label: 'Average invoice', value: money(averageInvoiceValue), detail: 'Across recorded invoices', icon: Wallet, tint: 'text-zinc-300', spark: averages },
    { label: 'Collection rate', value: `${collectionRate}%`, detail: `${issued.toLocaleString()} issued · ${distribution.overdue.toLocaleString()} overdue`, icon: CheckCircle2, tint: 'text-emerald-300', spark: rates },
  ];

  return (
    <div className="space-y-4 text-zinc-100 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-500">Overview</p>
          <h1 className="mt-1 text-[25px] font-semibold tracking-tight text-zinc-50">Welcome back, {userName}! <span aria-hidden="true">👋</span></h1>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onRefresh} disabled={refreshing} className="h-8 gap-1.5 rounded-md border-dashboard-border bg-dashboard-surface px-2.5 text-[11px] text-zinc-300 hover:bg-white/[0.06] hover:text-white">
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Sync
          </Button>
          <Button asChild size="sm" className="h-8 gap-1.5 rounded-md bg-zinc-100 px-3 text-[11px] font-medium text-zinc-950 hover:bg-white">
            <Link href="/dashboard/create"><FilePlus2 className="h-3.5 w-3.5" /> New invoice</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[2.05fr_1fr]">
        <RevenueChart data={monthlyData} />
        <InvoiceVolumeChart data={monthlyData} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <InvoiceFunnel totalInvoices={totalInvoices} distribution={distribution} />
        <PaymentStatus distribution={distribution} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TopClients clients={topClients} />
        <RecentInvoices invoices={recentInvoices} formatDate={formatDate} />
        <InvoiceActivityHeatmap invoices={allInvoices} />
        <QuickActions />
      </div>
    </div>
  );
}
