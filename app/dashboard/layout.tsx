'use client';

import './workspace.css';

import { useEffect, useMemo, useCallback, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  FileText,
  Home,
  Plus,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  BarChart3,
  Download,
  FileDown,
  Bell,
  Zap,
  Receipt,
  Calculator,
  Loader2,
  Search,
  ChevronLeft,
  ChevronRight,
  FolderKanban,
  ListTodo,
  Timer,
  Crown,
  Globe2,
  Package,
  CircleHelp,
  Quote,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { LogoMarkOnly } from '@/components/Logo';
import { MacIcon } from '@/components/ui/mac-icon';
import {WorkspaceSelector} from './components/WorkspaceSelector';
import { DashboardOverviewSkeleton } from '@/components/ui/dashboard-skeletons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const FeedbackWidget = dynamic(
  () => import('@/components/FeedbackWidget').then((m) => m.FeedbackWidget),
  { ssr: false }
);
const CommandDialog = dynamic(
  () => import('@/components/ui/command').then((m) => m.CommandDialog),
  { ssr: false }
);
const CommandEmpty = dynamic(
  () => import('@/components/ui/command').then((m) => m.CommandEmpty),
  { ssr: false }
);
const CommandGroup = dynamic(
  () => import('@/components/ui/command').then((m) => m.CommandGroup),
  { ssr: false }
);
const CommandInput = dynamic(
  () => import('@/components/ui/command').then((m) => m.CommandInput),
  { ssr: false }
);
const CommandItem = dynamic(
  () => import('@/components/ui/command').then((m) => m.CommandItem),
  { ssr: false }
);
const CommandList = dynamic(
  () => import('@/components/ui/command').then((m) => m.CommandList),
  { ssr: false }
);

type NavItem = { name: string; href: string; icon: LucideIcon; badge?: string };

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, signOut, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workspaceSidebarExpanded, setWorkspaceSidebarExpanded] = useState(true);
  const [editorSidebarExpanded, setEditorSidebarExpanded] = useState(false);
  const [sidebarReady, setSidebarReady] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const isInvoiceEditor = pathname === '/dashboard/create';
  const sidebarExpanded = isInvoiceEditor ? editorSidebarExpanded : workspaceSidebarExpanded;
  const setSidebarExpanded = isInvoiceEditor ? setEditorSidebarExpanded : setWorkspaceSidebarExpanded;
  const { toast } = useToast();
  const allowDashboardPreview = pathname === '/dashboard';

  useEffect(() => {
    const saved = window.localStorage.getItem('smartinvoice-sidebar-expanded-v4');
    if (saved !== null) setWorkspaceSidebarExpanded(saved === 'true');
    setSidebarReady(true);
  }, []);

  useEffect(() => {
    if (sidebarReady) window.localStorage.setItem('smartinvoice-sidebar-expanded-v4', String(workspaceSidebarExpanded));
  }, [workspaceSidebarExpanded, sidebarReady]);

  // Show Coming Soon for non-create dashboard routes when unauthenticated (Guest invoice creation allowed)
  useEffect(() => {
    if (!loading && !user && !pathname.startsWith('/dashboard/create') && !allowDashboardPreview) {
      router.replace('/coming-soon');
    }
  }, [user, loading, pathname, router, allowDashboardPreview]);

  // Cmd+K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setCommandOpen((open) => !open);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const workspaceNav = useMemo(
    () => [
      { name: 'Dashboard', href: '/dashboard', icon: Home },
      { name: 'Customers', href: '/dashboard/clients', icon: Users },
      { name: 'Projects', href: '/dashboard/projects', icon: FolderKanban },
      { name: 'Tasks', href: '/dashboard/tasks', icon: ListTodo },
      { name: 'Time', href: '/dashboard/time', icon: Timer },
      { name: 'Pages', href: '/dashboard/pages', icon: Globe2 },
    ],
    []
  );

  const documentNav = useMemo(
    () => [
      { name: 'Create Invoice', href: '/dashboard/create', icon: Plus },
      { name: 'Invoices', href: '/dashboard/invoices', icon: FileText },
      { name: 'Expenses', href: '/dashboard/expenses', icon: Receipt },
      { name: 'Quotes', href: '/dashboard/quotes', icon: Quote },
      { name: 'Proposals', href: '/dashboard/proposals', icon: FileText },
      { name: 'Products', href: '/dashboard/products', icon: Package },
    ],
    []
  );

  const systemNav = useMemo(
    () => [
      { name: 'Tax Center', href: '/dashboard/tax', icon: Calculator },
      { name: 'Reminders', href: '/dashboard/reminders', icon: Bell },
      { name: 'Reports', href: '/dashboard/reports', icon: BarChart3 },
      { name: 'Analytics', href: '/dashboard/analytics', icon: BarChart3 },
      { name: 'AI Agent', href: '/dashboard/agent', icon: Zap },
      { name: 'Settings', href: '/dashboard/settings', icon: Settings },
      { name: 'Help', href: '/dashboard/help', icon: CircleHelp },
    ],
    []
  );

  const allNav = useMemo(() => [...workspaceNav, ...documentNav, ...systemNav], [workspaceNav, documentNav, systemNav]);

  const handleExportInvoices = useCallback(async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/export/invoices');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoices-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast({ title: 'Success', description: 'Invoices exported successfully' });
      } else {
        throw new Error('Export failed');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to export invoices', variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  }, [toast]);

  const handleExportClients = useCallback(async () => {
    setIsExporting(true);
    try {
      const response = await fetch('/api/export/clients');
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `clients-export-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        toast({ title: 'Success', description: 'Clients exported successfully' });
      } else {
        throw new Error('Export failed');
      }
    } catch {
      toast({ title: 'Error', description: 'Failed to export clients', variant: 'destructive' });
    } finally {
      setIsExporting(false);
    }
  }, [toast]);

  const isActiveRoute = useCallback(
    (href: string) => {
      if (href === '/dashboard') return pathname === '/dashboard';
      return pathname.startsWith(href);
    },
    [pathname]
  );

  const handleLogout = useCallback(async () => {
    await signOut();
  }, [signOut]);

  if (loading && !pathname.startsWith('/dashboard/create') && !allowDashboardPreview) {
    return (
      <div className="min-h-screen bg-[#08090a] p-6">
        <div className="max-w-7xl mx-auto">
          <DashboardOverviewSkeleton />
        </div>
      </div>
    );
  }

  if (!user && !pathname.startsWith('/dashboard/create') && !allowDashboardPreview) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#08090a]">
        <div className="text-center">
          <Loader2 className="w-6 h-6 animate-spin mx-auto mb-3 text-zinc-400" />
          <p className="text-xs text-zinc-500">Redirecting to sign in...</p>
        </div>
      </div>
    );
  }

  const renderNavGroup = (label: string, items: NavItem[]) => (
    <div className="mb-5">
      <div className={`hidden px-2.5 mb-1.5 text-[10px] font-medium uppercase tracking-[.14em] text-zinc-600 ${sidebarExpanded ? 'lg:block' : 'lg:hidden'}`}>{label}</div>
      <div className="space-y-0.5">
        {items.map((item) => {
          const isActive = isActiveRoute(item.href);
          const Icon = item.icon;
          return (
            <Button
              key={item.name}
              variant="ghost"
              asChild
              className={`group h-9 w-full justify-start gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${sidebarExpanded ? 'lg:justify-start lg:px-2.5' : 'lg:justify-center lg:px-0'} ${
                isActive
                  ? 'bg-zinc-800/80 text-white font-medium shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70'
              }`}
            >
              <Link href={item.href} title={item.name} aria-label={item.name} onClick={() => setSidebarOpen(false)}>
              <MacIcon icon={Icon} tint={isActive ? 'green' : 'slate'} size="sm" className="shrink-0" />
              <span className={`truncate flex-1 ${sidebarExpanded ? 'lg:block' : 'lg:hidden'}`}>{item.name}</span>
              {item.badge && (
                <Badge variant="secondary" className={`h-5 rounded px-1.5 text-[10px] font-medium bg-zinc-800 text-zinc-300 border-zinc-700/70 ${sidebarExpanded ? 'lg:inline-flex' : 'lg:hidden'}`}>
                  {item.badge}
                </Badge>
              )}
              {isActive && <ChevronRight className={`w-3.5 h-3.5 text-zinc-500 shrink-0 ${sidebarExpanded ? 'lg:inline-block' : 'lg:hidden'}`} />}
              </Link>
            </Button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="dashboard-dark min-h-screen flex bg-[#08090a] text-zinc-100">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/60 backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Obsidian Sidebar */}
      <aside
        className={`fixed lg:top-0 lg:h-screen inset-y-0 left-0 z-50 w-64 ${sidebarExpanded ? 'lg:w-[224px]' : 'lg:w-[72px]'} bg-[#0C0C0E] border-r border-zinc-800/80 transform transition-[width,transform] duration-200 lg:transform-none flex flex-col ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className={`flex items-center justify-between h-14 px-4 flex-shrink-0 ${sidebarExpanded ? 'lg:px-4' : 'lg:justify-center lg:px-0'}`}>
          <Link href="/dashboard" aria-label="SmartInvoice home" title="SmartInvoice" className="flex items-center gap-2.5">
            <LogoMarkOnly size={24} />
            <span className={`text-sm font-semibold tracking-tight text-white ${sidebarExpanded ? 'lg:inline' : 'lg:hidden'}`}>SmartInvoice</span>
          </Link>
          <button
            aria-label={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
            title={sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-zinc-900 transition-colors"
            onClick={() => {
              if (window.matchMedia('(min-width: 1024px)').matches) setSidebarExpanded((expanded) => !expanded);
              else setSidebarOpen(false);
            }}
          >
            {sidebarExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </button>
        </div>

        {/* Quick create */}
        <div className="relative px-3 pb-2">
          <button type="button" aria-expanded={quickCreateOpen} aria-label="New" title="New" onClick={() => setQuickCreateOpen((open) => !open)} className="flex h-8 w-full items-center justify-center gap-2 rounded-full border border-white/[0.035] bg-[#202124] px-2.5 text-[13px] font-medium text-zinc-200 transition hover:bg-[#2a2b2e] hover:text-white focus-visible:outline-zinc-400">
            <Plus className="h-4 w-4 shrink-0 text-zinc-200" />
            <span className={sidebarExpanded ? 'lg:inline' : 'lg:hidden'}>New</span>
          </button>
          {quickCreateOpen && <div className={`absolute top-10 z-[60] w-52 rounded-xl border border-zinc-700/80 bg-[#171719] p-1.5 shadow-2xl ${sidebarExpanded ? 'left-3 lg:left-[calc(100%-12px)]' : 'left-12 lg:left-[calc(100%+4px)]'}`}>
            {[["Invoice", "/dashboard/create", FileText], ["Proposal", "/dashboard/proposals", FileText], ["Project", "/dashboard/projects", FolderKanban], ["Task", "/dashboard/tasks", ListTodo]].map(([label, href, Icon]) => {
              const ItemIcon = Icon as LucideIcon;
              return <Link key={label as string} href={href as string} onClick={() => { setQuickCreateOpen(false); setSidebarOpen(false); }} className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-zinc-300 transition hover:bg-zinc-800 hover:text-white"><MacIcon icon={ItemIcon} tint="slate" size="sm" />{label as string}</Link>;
            })}
          </div>}
        </div>

        {/* Navigation */}
        <nav className={`flex-1 py-2 overflow-y-auto ${sidebarExpanded ? 'px-3 lg:px-3' : 'px-3 lg:px-1.5'}`}>
          {renderNavGroup('Workspace', workspaceNav)}
          {renderNavGroup('Documents & finance', documentNav)}
          {renderNavGroup('Tools', systemNav)}

          {/* Export Links */}
          {user && (
            <div className={`mt-4 pt-3 border-t border-zinc-800/70 space-y-0.5 ${sidebarExpanded ? '' : 'lg:hidden'}`}>
              <button
                onClick={handleExportInvoices}
                disabled={isExporting}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70 transition-colors"
              >
                <FileDown className="w-3.5 h-3.5 text-zinc-500" />
                <span>{isExporting ? 'Exporting...' : 'Export Invoices CSV'}</span>
              </button>
              <button
                onClick={handleExportClients}
                disabled={isExporting}
                className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-xs text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/70 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-zinc-500" />
                <span>{isExporting ? 'Exporting...' : 'Export Clients CSV'}</span>
              </button>
            </div>
          )}
        </nav>

        {/* User Profile Footer */}
        <div className="p-3 border-t border-zinc-800/80 flex-shrink-0 lg:p-1.5">
          {user ? (
            <div className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 ${sidebarExpanded ? 'lg:justify-start' : 'lg:justify-center lg:border-transparent lg:bg-transparent lg:px-0'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-md bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                  {(user.name || 'U').charAt(0).toUpperCase()}
                </div>
                <div className={`min-w-0 ${sidebarExpanded ? 'lg:block' : 'lg:hidden'}`}>
                  <p className="text-xs font-medium text-zinc-100 truncate">{user.name || 'User'}</p>
                  <p className="text-[10px] text-zinc-500 truncate">{user.email || ''}</p>
                </div>
              </div>
              <button
                onClick={handleLogout}
                title="Log out"
                className={`p-1.5 rounded-md text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800/70 transition-colors ${sidebarExpanded ? 'lg:inline-flex' : 'lg:hidden'}`}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className={`space-y-2 p-2 rounded-lg bg-zinc-900/60 border border-zinc-800/80 ${sidebarExpanded ? '' : 'lg:bg-transparent lg:border-transparent lg:px-0'}`}>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className={`text-[11px] font-medium text-zinc-200 ${sidebarExpanded ? '' : 'lg:hidden'}`}>Guest Mode</span>
              </div>
              <p className={`text-[11px] text-zinc-500 ${sidebarExpanded ? '' : 'lg:hidden'}`}>Download PDFs free. Sign in to save.</p>
              <div className={`grid grid-cols-2 gap-1.5 ${sidebarExpanded ? '' : 'lg:hidden'}`}>
                <Link
                  href="/auth/login"
                  className="px-2.5 py-1.5 rounded-md text-center text-xs font-medium bg-zinc-800 text-zinc-200 hover:bg-zinc-700 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/signup"
                  className="px-2.5 py-1.5 rounded-md text-center text-xs font-medium bg-white text-zinc-950 hover:bg-zinc-200 transition-colors"
                >
                  Sign Up
                </Link>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Top Bar */}
        <header className={`sticky top-0 z-30 h-14 flex items-center justify-between bg-[#08090a]/90 pr-4 backdrop-blur-md border-b border-zinc-800/80 sm:pr-6 ${sidebarExpanded ? 'pl-4 sm:pl-6 lg:pl-[248px]' : 'pl-4 sm:pl-6 lg:pl-[96px]'}`}>
          <div id={isInvoiceEditor ? 'invoice-toolbar-host' : undefined} className="flex min-w-0 flex-1 items-center gap-3">
            <button
              className="lg:hidden p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900"
              onClick={() => setSidebarOpen(true)}
            >
              <MacIcon icon={Menu} tint="slate" size="sm" />
            </button>
            {!user && !isInvoiceEditor && (
              <div className="hidden md:flex items-center gap-2 px-2.5 py-1 rounded-md text-xs bg-zinc-900 border border-zinc-800 text-zinc-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Guest Mode — Download PDFs free</span>
                <Link href="/auth/signup" className="text-white font-medium underline underline-offset-2 ml-1">
                  Sign up to save
                </Link>
              </div>
            )}
          </div>

          {user && (
            <div className="flex items-center gap-2">
              <WorkspaceSelector/>
              <Link href="/dashboard/settings#billing" className="runey-primary hidden h-9 gap-1.5 px-3 text-xs sm:inline-flex"><Crown className="h-3.5 w-3.5"/>Upgrade</Link>
              <Button variant="outline" size="sm" asChild className="hidden h-9 gap-2 rounded-full border-white/[0.07] bg-[#141414] px-3 text-[11px] text-zinc-300 hover:bg-[#1b1b1b] hover:text-white sm:inline-flex">
                <Link href="/dashboard/time" aria-label="Time tracker" title="Time tracker"><MacIcon icon={Timer} tint="slate" size="sm" /><span className={isInvoiceEditor ? 'sr-only' : ''}>Time tracker</span></Link>
              </Button>
              <button type="button" onClick={() => setCommandOpen(true)} aria-label="Search pages" title="Search pages (⌘K)" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.07] bg-[#141414] text-zinc-400 transition hover:bg-[#1b1b1b] hover:text-white">
                <Search className="h-4 w-4" />
              </button>
              <Button variant="outline" size="icon" asChild className="h-9 w-9 rounded-full border-white/[0.07] bg-[#141414] text-zinc-300 hover:bg-[#1b1b1b] hover:text-white">
                <Link href="/dashboard/reminders">
                  <MacIcon icon={Bell} tint="slate" size="sm" />
                  <span className="sr-only">Reminders</span>
                </Link>
              </Button>
              <div aria-label={user.name || 'User account'} title={user.name || 'User account'} className="ml-1 flex h-9 w-9 items-center justify-center rounded-full border border-[#335b24] bg-[#78ba39] text-[13px] font-medium text-[#14220d]">{(user.name || 'U').charAt(0).toUpperCase()}</div>
            </div>
          )}
        </header>

        {/* Page Content */}
        <main className={`workspace-shell-main min-w-0 flex-1 pb-12 pt-2 pr-6 pl-6 ${sidebarExpanded ? 'lg:pl-[248px]' : 'lg:pl-[96px]'}`}>
          <div className="mx-auto w-full max-w-[1351px]">{children}</div>
        </main>
      </div>

      {/* Command Palette (⌘K) */}
      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Jump to a page or action..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Navigation">
            {allNav.map((item) => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.href}
                  onSelect={() => {
                    setCommandOpen(false);
                    router.push(item.href);
                  }}
                >
                  <MacIcon icon={Icon} tint="slate" size="sm" className="mr-2" />
                  <span>{item.name}</span>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>

      <FeedbackWidget />
    </div>
  );
}
