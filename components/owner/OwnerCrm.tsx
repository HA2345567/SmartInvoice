'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Bug,
  CreditCard,
  Download,
  Eye,
  FileText,
  FolderKanban,
  Inbox,
  ListTodo,
  LogIn,
  Mail,
  MessageSquareText,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Users,
  X,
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
import { DashboardOverviewSkeleton } from '@/components/ui/dashboard-skeletons';

type CrmData = any;
type TabId = 'inbox' | 'customers' | 'revenue' | 'activity';

const fmtDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '—';

const fmtMoney = (amount: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(amount);

const MSG_TYPE_STYLES: Record<string, { label: string; badge: string; card: string; icon: any }> = {
  bug: {
    label: 'Bug Report',
    badge: 'border-rose-400/40 bg-rose-500/15 text-rose-200',
    card: 'border-rose-500/30 bg-gradient-to-br from-rose-500/[0.08] via-[#101114] to-[#0d0e11] hover:border-rose-400/60',
    icon: Bug,
  },
  feature: {
    label: 'Feature Request',
    badge: 'border-sky-400/40 bg-sky-500/15 text-sky-200',
    card: 'border-sky-500/25 bg-gradient-to-br from-sky-500/[0.07] via-[#101114] to-[#0d0e11] hover:border-sky-400/50',
    icon: Sparkles,
  },
  praise: {
    label: 'Praise',
    badge: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200',
    card: 'border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.07] via-[#101114] to-[#0d0e11] hover:border-emerald-400/50',
    icon: Star,
  },
  general: {
    label: 'Message',
    badge: 'border-amber-400/40 bg-amber-500/15 text-amber-200',
    card: 'border-amber-500/25 bg-gradient-to-br from-amber-500/[0.07] via-[#101114] to-[#0d0e11] hover:border-amber-400/50',
    icon: MessageSquareText,
  },
  other: {
    label: 'Other',
    badge: 'border-white/15 bg-white/10 text-zinc-200',
    card: 'border-white/[0.08] bg-[#101114] hover:border-white/20',
    icon: Mail,
  },
};

const EVENT_META: Record<string, { icon: any; color: string }> = {
  form_error: { icon: AlertTriangle, color: 'bg-rose-500/15 text-rose-300 ring-rose-500/30' },
  pdf_download: { icon: Download, color: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' },
  invoice_send: { icon: Send, color: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30' },
  invoice_save: { icon: FileText, color: 'bg-sky-500/15 text-sky-300 ring-sky-500/30' },
  login: { icon: LogIn, color: 'bg-violet-500/15 text-violet-300 ring-violet-500/30' },
  page_view: { icon: Eye, color: 'bg-white/[0.07] text-zinc-300 ring-white/15' },
};

const PLAN_STYLE: Record<string, string> = {
  solo: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  team: 'border-emerald-300/45 bg-emerald-400/20 text-emerald-100',
  paid: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200',
  trial: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
  expired: 'border-rose-400/35 bg-rose-500/15 text-rose-200',
  'not started': 'border-white/10 bg-white/[0.04] text-zinc-400',
};

export default function OwnerCrm() {
  const [data, setData] = useState<CrmData>(null);
  const [error, setError] = useState('');
  const [days, setDays] = useState(30);
  const [tab, setTab] = useState<TabId>('inbox');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [planFilter, setPlanFilter] = useState<string>('all');
  const [msgFilter, setMsgFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    fetch(`/api/owner/crm?days=${days}&page=${page}&search=${encodeURIComponent(query)}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw Error(body.error || 'Unable to load CRM');
        return body;
      })
      .then((body) => {
        setData(body);
        setError('');
      })
      .catch((problem) => {
        if (!controller.signal.aborted) setError(problem.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [days, page, query, revision]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setRevision((value) => value + 1);
    }, 60000);
    return () => clearInterval(timer);
  }, []);

  async function deleteMessage(id: string) {
    if (!window.confirm('Delete this message permanently?')) return;
    setDeletingId(id);
    try {
      const r = await fetch(`/api/owner/crm?messageId=${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!r.ok) {
        const body = await r.json().catch(() => ({}));
        throw new Error(body.error || 'Failed to delete message');
      }
      setRevision((v) => v + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to delete message');
    } finally {
      setDeletingId('');
    }
  }

  const count = (name: string, source?: string) =>
    data?.summary.events
      .filter((event: any) => event.name === name && (!source || event.source === source))
      .reduce((sum: number, event: any) => sum + event.count, 0) || 0;

  const dailyChartData = useMemo(() => {
    const rows = (data?.daily || []) as Array<{ day: string; visits: number; downloads: number }>;
    return rows.map((r) => ({
      ...r,
      label: new Date(r.day + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    }));
  }, [data?.daily]);

  if (!data && busy) return <DashboardOverviewSkeleton />;
  if (!data && error) {
    return (
      <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 p-10 text-center">
        <h1 className="text-2xl font-semibold text-white">Owner CRM unavailable</h1>
        <p role="alert" className="mt-2 text-sm text-rose-200">{error}</p>
        <button
          onClick={() => setRevision((v) => v + 1)}
          className="mt-5 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-zinc-950 transition hover:bg-zinc-200"
        >
          Retry
        </button>
      </div>
    );
  }
  if (!data) return null;

  const messages: any[] = data.messages || [];
  const filteredMessages =
    msgFilter === 'all' ? messages : messages.filter((m) => (m.type || 'general').toLowerCase() === msgFilter);
  const latestMessage = messages[0] || null;
  const users: any[] = data.users || [];
  const filteredUsers =
    planFilter === 'all'
      ? users
      : users.filter((u) => (planFilter === 'paid' ? ['paid', 'solo', 'team'].includes(u.plan) : u.plan === planFilter));

  const formErrors = count('form_error');
  const funnelItems = [
    { key: 'page_view', label: 'Page visits', value: count('page_view') },
    { key: 'pdf_download', label: 'PDF downloads', value: count('pdf_download') },
    { key: 'invoice_preview', label: 'Previews', value: count('invoice_preview') },
    { key: 'invoice_save', label: 'Invoice saves', value: count('invoice_save') },
    { key: 'invoice_send', label: 'Invoice sends', value: count('invoice_send') },
    { key: 'upgrade_view', label: 'Upgrade views', value: count('upgrade_view') },
    { key: 'checkout_start', label: 'Checkout starts', value: count('checkout_start') },
    { key: 'login', label: 'Sign-ins', value: count('login') },
    { key: 'api_write', label: 'Form writes', value: count('api_write') },
    { key: 'form_error', label: 'Form errors', value: count('form_error') },
  ];
  const maxFunnel = Math.max(1, ...funnelItems.map((i) => i.value));

  const tabs: Array<{ id: TabId; label: string; icon: any; badge?: number; alert?: boolean }> = [
    { id: 'inbox', label: 'Inbox & Messages', icon: Inbox, badge: messages.length, alert: messages.length > 0 },
    { id: 'customers', label: 'Customers & Plans', icon: Users, badge: data.summary.totalUsers },
    { id: 'revenue', label: 'Revenue & Growth', icon: TrendingUp },
    {
      id: 'activity',
      label: 'Live Activity',
      icon: Activity,
      badge: formErrors > 0 ? formErrors : undefined,
      alert: formErrors > 0,
    },
  ];

  const kpis = [
    {
      label: 'Website Messages',
      value: data.summary.totalMessages,
      hint: data.summary.bugMessages > 0 ? `${data.summary.bugMessages} bug reports` : 'All caught up',
      icon: Inbox,
      accent: data.summary.totalMessages > 0 ? 'from-amber-500/20 via-orange-500/10 to-transparent border-amber-400/35' : 'from-white/[0.04] to-transparent border-white/[0.08]',
      iconCls: data.summary.totalMessages > 0 ? 'bg-amber-400/20 text-amber-300' : 'bg-white/[0.06] text-zinc-300',
    },
    {
      label: 'Estimated MRR',
      value: fmtMoney(data.billing.mrrUsd),
      hint: `${data.billing.paidCount} paid · ${data.billing.soloCount} Solo · ${data.billing.teamCount} Team`,
      icon: CreditCard,
      accent: 'from-emerald-500/15 via-teal-500/5 to-transparent border-emerald-400/25',
      iconCls: 'bg-emerald-400/15 text-emerald-300',
    },
    {
      label: 'Total Accounts',
      value: data.summary.totalUsers,
      hint: `+${data.summary.newUsers} in last ${days}d · ${data.billing.activeTrials} active trials`,
      icon: Users,
      accent: 'from-sky-500/15 via-blue-500/5 to-transparent border-sky-400/20',
      iconCls: 'bg-sky-400/15 text-sky-300',
    },
    {
      label: 'Live Online Now',
      value: data.summary.liveSessions,
      hint: `${data.summary.liveAccounts} signed-in · last 2 min`,
      icon: Activity,
      accent: 'from-violet-500/15 via-fuchsia-500/5 to-transparent border-violet-400/20',
      iconCls: 'bg-violet-400/15 text-violet-300',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Hero Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            Live telemetry · Auto-refreshes 60s
          </span>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">
            Owner CRM
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">
            Every customer message, Polar subscription, account, and product event in one place.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/[0.08] bg-[#101114] p-1">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  days === d ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={busy}
            aria-label="Refresh metrics"
            onClick={() => setRevision((v) => v + 1)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#101114] px-3.5 text-xs font-medium text-zinc-200 transition hover:border-white/20 hover:bg-white/[0.06] disabled:opacity-50"
          >
            <RefreshCw size={13} className={busy ? 'animate-spin' : ''} />
            Sync
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Spotlight Alert Banner when Website Messages Arrive */}
      {latestMessage && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-orange-500/10 to-rose-500/15 p-5 shadow-[0_0_50px_-14px_rgba(245,158,11,0.5)] backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 ring-1 ring-amber-300/40">
                <MessageSquareText size={22} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-950">
                    {messages.length} New {messages.length === 1 ? 'Message' : 'Messages'}
                  </span>
                  {data.summary.bugMessages > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-300/40 bg-rose-500/25 px-2.5 py-0.5 text-[10px] font-semibold text-rose-100">
                      <Bug size={11} /> {data.summary.bugMessages} Bug
                    </span>
                  )}
                  <span className="text-xs text-amber-100/75">{fmtDate(latestMessage.createdAt)}</span>
                </div>
                <h2 className="mt-1.5 truncate text-base font-semibold text-white">{latestMessage.title}</h2>
                <p className="mt-0.5 line-clamp-1 text-xs text-zinc-100/85">
                  {latestMessage.description}
                  {latestMessage.email ? ` — ${latestMessage.email}` : ''}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {latestMessage.email && (
                <a
                  href={`mailto:${latestMessage.email}?subject=${encodeURIComponent(`Re: ${latestMessage.title}`)}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-300"
                >
                  <Mail size={14} /> Reply
                </a>
              )}
              <button
                type="button"
                onClick={() => setTab('inbox')}
                className="inline-flex items-center gap-1 rounded-xl border border-amber-200/30 bg-black/40 px-4 py-2 text-xs font-medium text-amber-100 backdrop-blur transition hover:bg-black/60"
              >
                Open Inbox <ArrowUpRight size={14} />
              </button>
            </div>
          </div>
        </motion.div>
      )}

      {/* Bento KPI Grid */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.article
              key={card.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              className={`group relative overflow-hidden rounded-3xl border bg-gradient-to-br p-5 backdrop-blur-md transition hover:-translate-y-0.5 ${card.accent}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-400">{card.label}</span>
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconCls}`}>
                  <Icon size={17} />
                </span>
              </div>
              <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums text-white">
                {card.value}
              </p>
              <p className="mt-1.5 text-xs text-zinc-400">{card.hint}</p>
            </motion.article>
          );
        })}
      </section>

      {/* Animated Pill Tab Bar */}
      <nav
        aria-label="CRM sections"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.07] bg-[#0e1014]/90 p-1.5 backdrop-blur-xl"
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                active ? 'text-zinc-950' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="crm-active-tab"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white shadow-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-2">
                <Icon size={14} />
                {item.label}
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                      item.alert
                        ? active
                          ? 'bg-amber-400 text-zinc-950'
                          : 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/35'
                        : active
                        ? 'bg-zinc-900 text-white'
                        : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {tab === 'inbox' && (
          <motion.section
            key="inbox"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-white">Website Messages & Feedback</h2>
                <p className="text-xs text-zinc-400">
                  Every message sent through SmartInvoice lights up here with instant email reply.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['all', 'bug', 'feature', 'general', 'praise', 'other'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMsgFilter(t)}
                    className={`rounded-full px-3 py-1.5 text-[11px] font-medium capitalize transition ${
                      msgFilter === t
                        ? 'bg-amber-400 text-zinc-950 shadow-sm'
                        : 'border border-white/[0.08] bg-[#101114] text-zinc-400 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {filteredMessages.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredMessages.map((msg) => {
                  const style = MSG_TYPE_STYLES[(msg.type || 'general').toLowerCase()] || MSG_TYPE_STYLES.other;
                  const TypeIcon = style.icon;
                  return (
                    <article
                      key={msg.id}
                      className={`flex flex-col justify-between rounded-3xl border p-5 transition ${style.card}`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}>
                              <TypeIcon size={11} /> {style.label}
                            </span>
                            {msg.rating > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/30 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                                <Star size={10} fill="currentColor" /> {msg.rating}/5
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-zinc-500">{fmtDate(msg.createdAt)}</span>
                        </div>
                        <h3 className="mt-3.5 text-base font-semibold text-white">{msg.title}</h3>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                          {msg.description}
                        </p>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
                        <span className="inline-flex items-center gap-2 text-xs text-zinc-400">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 text-[10px] font-bold text-white">
                            {(msg.email || 'A').slice(0, 1).toUpperCase()}
                          </span>
                          <span className="text-zinc-200">{msg.email || 'Anonymous visitor'}</span>
                        </span>
                        <div className="flex items-center gap-2">
                          {msg.email && (
                            <a
                              href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: ${msg.title}`)}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400/15 px-3 py-1.5 text-xs font-medium text-amber-200 ring-1 ring-amber-400/30 transition hover:bg-amber-400/25"
                            >
                              <Mail size={13} /> Reply
                            </a>
                          )}
                          <button
                            type="button"
                            disabled={deletingId === msg.id}
                            onClick={() => void deleteMessage(msg.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-white/10 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-40"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-white/[0.12] bg-gradient-to-b from-white/[0.025] to-transparent px-6 py-20 text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300">
                  <Sparkles size={24} />
                </span>
                <h3 className="mt-4 text-base font-semibold text-white">Inbox Zero — crystal clear</h3>
                <p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-zinc-400">
                  When any visitor sends feedback, a bug report, or a feature request on SmartInvoice, it will automatically appear highlighted in this inbox and trigger the spotlight alert banner above.
                </p>
              </div>
            )}
          </motion.section>
        )}

        {tab === 'customers' && (
          <motion.section
            key="customers"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0e1014]/90 backdrop-blur-xl"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] p-5">
              <div>
                <h2 className="text-base font-semibold text-white">Customers & Accounts</h2>
                <p className="mt-0.5 text-xs text-zinc-400">
                  {data.userCount} accounts · Polar subscriptions, trials & email states
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {['all', 'paid', 'trial', 'expired', 'not started'].map((pf) => (
                  <button
                    key={pf}
                    type="button"
                    onClick={() => setPlanFilter(pf)}
                    className={`rounded-full px-3 py-1 text-[11px] font-medium capitalize transition ${
                      planFilter === pf
                        ? 'bg-emerald-400 text-zinc-950'
                        : 'border border-white/[0.08] bg-black/40 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {pf}
                  </button>
                ))}
                <label className="relative flex items-center rounded-xl border border-white/[0.08] bg-black/40 px-3">
                  <Search size={13} className="text-zinc-500" />
                  <input
                    aria-label="Search accounts"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name or email"
                    className="w-44 bg-transparent px-2 py-1.5 text-xs text-white outline-none placeholder:text-zinc-500"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch('')} aria-label="Clear search" className="text-zinc-500 hover:text-white">
                      <X size={13} />
                    </button>
                  )}
                </label>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-white/[0.06] bg-white/[0.015] text-[11px] uppercase tracking-wider text-zinc-500">
                  <tr>
                    {['Account', 'Plan', 'Invoices / Prop / PDFs', 'Clients', 'Joined', 'Last active', 'Emails'].map((h) => (
                      <th key={h} className="px-5 py-3.5 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.045]">
                  {filteredUsers.map((user: any) => (
                    <tr key={user.id} className="transition hover:bg-white/[0.025]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-emerald-500/20 to-sky-500/20 text-[11px] font-bold text-white">
                            {(user.name || user.email || '?').slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <strong className="block truncate font-medium text-white">{user.name}</strong>
                            <span className="block truncate text-[11px] text-zinc-400">{user.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold capitalize ${PLAN_STYLE[user.plan] || PLAN_STYLE['not started']}`}>
                          {user.plan}
                        </span>
                        {user.trialEndsAt && (
                          <span className="mt-1 block text-[10px] text-zinc-500">Ends {fmtDate(user.trialEndsAt)}</span>
                        )}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-zinc-200">
                        {user.invoices} <span className="text-zinc-600">/</span> {user.proposals} <span className="text-zinc-600">/</span> {user.downloads}
                      </td>
                      <td className="px-5 py-4 tabular-nums text-zinc-200">{user.clients}</td>
                      <td className="px-5 py-4 text-zinc-400">{fmtDate(user.createdAt)}</td>
                      <td className="px-5 py-4 text-zinc-400">{fmtDate(user.lastSeen)}</td>
                      <td className="px-5 py-4">
                        <span className={`text-[11px] ${user.notifications ? 'text-emerald-300' : 'text-zinc-500'}`}>
                          {user.notifications ? 'On' : 'Off'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filteredUsers.length && (
              <p className="p-12 text-center text-sm text-zinc-500">No matching accounts found.</p>
            )}
            <div className="flex items-center justify-between border-t border-white/[0.06] px-5 py-3.5 text-xs text-zinc-400">
              <span>Showing {filteredUsers.length} of {data.userCount}</span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1 || busy}
                  onClick={() => setPage((v) => v - 1)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-35"
                >
                  Previous
                </button>
                <span className="px-2 tabular-nums">{page} / {data.totalPages}</span>
                <button
                  disabled={page >= data.totalPages || busy}
                  onClick={() => setPage((v) => v + 1)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 transition hover:bg-white/5 disabled:opacity-35"
                >
                  Next
                </button>
              </div>
            </div>
          </motion.section>
        )}

        {tab === 'revenue' && (
          <motion.div
            key="revenue"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ['MRR (Polar)', fmtMoney(data.billing.mrrUsd), `${data.billing.paidCount} active subscriptions`, 'text-emerald-300'],
                ['Solo ($7/mo)', data.billing.soloCount, 'Active Solo workspaces', 'text-white'],
                ['Team ($15/mo)', data.billing.teamCount, 'Active Team workspaces', 'text-white'],
                ['Trials', `${data.billing.activeTrials} active`, `${data.billing.expiredTrials} expired`, 'text-sky-300'],
              ].map(([label, value, hint, color]: any) => (
                <article key={label} className="rounded-3xl border border-white/[0.08] bg-[#0e1014]/90 p-5">
                  <p className="text-xs text-zinc-400">{label}</p>
                  <p className={`mt-2.5 text-3xl font-semibold tracking-tight tabular-nums ${color}`}>{value}</p>
                  <p className="mt-1 text-xs text-zinc-500">{hint}</p>
                </article>
              ))}
            </section>

            <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
              <section className="rounded-3xl border border-white/[0.08] bg-[#0e1014]/90 p-5">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-white">Visits & PDF Downloads</h2>
                    <p className="text-xs text-zinc-500">Last {days} days trend</p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                    <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-emerald-400" /> Visits</span>
                    <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-sky-400" /> Downloads</span>
                  </div>
                </div>
                <div className="h-[240px] w-full">
                  {dailyChartData.length ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="crmVisitsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="crmDownloadsGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.24} />
                            <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#71717a', fontSize: 10 }} />
                        <Tooltip contentStyle={{ background: '#111318', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12, fontSize: 12 }} />
                        <Area type="monotone" dataKey="visits" name="Visits" stroke="#10b981" strokeWidth={2} fill="url(#crmVisitsGrad)" />
                        <Area type="monotone" dataKey="downloads" name="Downloads" stroke="#38bdf8" strokeWidth={2} fill="url(#crmDownloadsGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-white/[0.08] text-xs text-zinc-500">
                      Fresh start — daily visits & PDF downloads will plot here automatically.
                    </div>
                  )}
                </div>
              </section>

              <section className="rounded-3xl border border-white/[0.08] bg-[#0e1014]/90 p-5">
                <h2 className="text-sm font-semibold text-white">Popular Pages</h2>
                <p className="mt-0.5 text-xs text-zinc-500">Most visited routes</p>
                <div className="mt-4 space-y-3">
                  {data.pages.map((row: any) => (
                    <div key={row.path} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate text-zinc-300">{row.path}</span>
                        <span className="tabular-nums font-medium text-white">{row.count}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
                          style={{ width: `${Math.min(100, (row.count / Math.max(1, data.pages[0]?.count || 1)) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {!data.pages.length && (
                    <p className="pt-8 text-center text-xs text-zinc-500">No page visits yet.</p>
                  )}
                </div>
              </section>
            </div>

            <section className="rounded-3xl border border-white/[0.08] bg-[#0e1014]/90 p-5">
              <h2 className="text-sm font-semibold text-white">Feature Funnel</h2>
              <p className="mt-0.5 text-xs text-zinc-500">Relative usage across core SmartInvoice actions</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {funnelItems.map((item) => {
                  const isErr = item.key === 'form_error' && item.value > 0;
                  return (
                    <div
                      key={item.key}
                      className={`rounded-2xl border p-3.5 ${
                        isErr
                          ? 'border-rose-500/40 bg-rose-500/10'
                          : 'border-white/[0.06] bg-black/30'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className={isErr ? 'text-rose-200' : 'text-zinc-400'}>{item.label}</span>
                        <strong className="tabular-nums text-white">{item.value}</strong>
                      </div>
                      <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className={`h-full rounded-full ${isErr ? 'bg-rose-400' : 'bg-emerald-400/80'}`}
                          style={{ width: `${item.value > 0 ? Math.max(6, (item.value / maxFunnel) * 100) : 0}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </motion.div>
        )}

        {tab === 'activity' && (
          <motion.div
            key="activity"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            <section className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ['Invoices', data.summary.totalInvoices, FileText],
                ['Proposals', data.summary.totalProposals, Send],
                ['Expenses', data.summary.totalExpenses, Receipt],
                ['Clients', data.summary.totalClients, Users],
                ['Projects', data.summary.totalProjects, FolderKanban],
                ['Tasks', data.summary.totalTasks, ListTodo],
              ].map(([label, value, Icon]: any) => (
                <article key={label} className="rounded-2xl border border-white/[0.08] bg-[#0e1014]/90 p-4">
                  <div className="flex items-center justify-between text-zinc-500">
                    <span className="text-[11px]">{label}</span>
                    <Icon size={13} />
                  </div>
                  <p className="mt-2 text-2xl font-semibold tabular-nums text-white">{value}</p>
                </article>
              ))}
            </section>

            <section className="rounded-3xl border border-white/[0.08] bg-[#0e1014]/90 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Activity size={16} className="text-emerald-400" />
                  Live Product Timeline
                </h2>
                {formErrors > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-200">
                    <AlertTriangle size={12} /> {formErrors} errors
                  </span>
                )}
              </div>

              {data.activity.length ? (
                <div className="relative mt-5 space-y-2 before:absolute before:bottom-2 before:left-4 before:top-2 before:w-px before:bg-white/[0.07]">
                  {data.activity.map((event: any) => {
                    const meta = EVENT_META[event.name] || EVENT_META.page_view;
                    const Icon = meta.icon;
                    return (
                      <div key={event.id} className="relative flex items-center justify-between gap-3 pl-10 py-1.5">
                        <span className={`absolute left-0.5 flex h-7 w-7 items-center justify-center rounded-full ring-1 ${meta.color}`}>
                          <Icon size={12} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs text-zinc-200">
                            <strong className="font-medium capitalize text-white">
                              {event.name.replaceAll('_', ' ')}
                            </strong>{' '}
                            <span className="text-zinc-400">{event.path}</span>
                          </p>
                          <p className="text-[11px] text-zinc-500">{event.user?.name || 'Guest visitor'}</p>
                        </div>
                        <span className="shrink-0 text-[11px] text-zinc-500">{fmtDate(event.createdAt)}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-2xl border border-dashed border-white/[0.1] py-14 text-center text-xs text-zinc-500">
                  Fresh start — live product events will stream into this timeline automatically.
                </div>
              )}
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
