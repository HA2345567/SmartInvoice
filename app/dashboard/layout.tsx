'use client';

import './workspace.css';
import './reference-system.css';
import './sidebar-account.css';
import './workspace-header.css';

import { useEffect, useMemo, useCallback, useState, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  FileText,
  Home,
  Plus,
  Users,
  Settings,
  LogOut,
  LogIn,
  Menu,
  X,
  BarChart3,
  Download,
  FileDown,
  Bell,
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
  Quote,
  ReceiptText,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useWorkspacePlan } from '@/hooks/useWorkspacePlan';
import { UserAvatar } from '@/components/UserAvatar';
import { LogoMarkOnly } from '@/components/Logo';
import { MacIcon } from '@/components/ui/mac-icon';
import {WorkspaceHeaderActions} from './components/WorkspaceHeaderActions';
import { WorkspaceShellSkeleton } from '@/components/ui/dashboard-skeletons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';

const FeedbackWidget = dynamic(
  () => import('@/components/FeedbackWidget').then((m) => m.FeedbackWidget),
  { ssr: false }
);

type NavItem = { name: string; href: string; icon: LucideIcon; badge?: string };
const quickActions:NavItem[]=[
  {name:'Invoice',href:'/dashboard/create',icon:FileText},
  {name:'Quote',href:'/dashboard/create?document=quote',icon:Quote},
  {name:'Receipt',href:'/dashboard/create?document=receipt',icon:ReceiptText},
  {name:'Proposal',href:'/dashboard/create?document=proposal',icon:FileText},
  {name:'Project',href:'/dashboard/projects#new',icon:FolderKanban},
  {name:'Customer',href:'/dashboard/clients#new',icon:Users},
  {name:'Product',href:'/dashboard/products#new',icon:Package},
  {name:'Expense',href:'/dashboard/expenses#new',icon:Receipt},
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, signOut, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workspaceSidebarExpanded, setWorkspaceSidebarExpanded] = useState(false);
  const [editorSidebarExpanded, setEditorSidebarExpanded] = useState(false);
  const [sidebarReady, setSidebarReady] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const plan = useWorkspacePlan(user?.id);
  const freeRoute = pathname==='/dashboard/create'||pathname.startsWith('/dashboard/create/')||
    pathname==='/dashboard/invoices'||pathname.startsWith('/dashboard/invoices/')||pathname==='/dashboard/upgrade'||pathname==='/dashboard/crm'||pathname.startsWith('/dashboard/settings');
  const needsUpgrade = plan.status==='expired'&&!freeRoute;
  useEffect(()=>{
    if(needsUpgrade)router.replace('/dashboard/upgrade?from='+encodeURIComponent(pathname));
  },[needsUpgrade,pathname,router]);
  const isInvoiceEditor = pathname === '/dashboard/create';
  const sidebarExpanded = isInvoiceEditor ? editorSidebarExpanded : workspaceSidebarExpanded;
  const setSidebarExpanded = isInvoiceEditor ? setEditorSidebarExpanded : setWorkspaceSidebarExpanded;
  const { toast } = useToast();
  const isGuestInvoiceRoute = pathname === '/dashboard/create' || pathname.startsWith('/dashboard/create/');
  const sidebarRef = useRef<HTMLElement>(null);
  const quickRef=useRef<HTMLDivElement>(null);
  const quickButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!quickCreateOpen)return;
    const pointer=(event:PointerEvent)=>{if(!quickRef.current?.contains(event.target as Node))setQuickCreateOpen(false);};
    const key=(event:KeyboardEvent)=>{if(event.key==='Escape'){event.stopPropagation();setQuickCreateOpen(false);quickButton.current?.focus();}};
    document.addEventListener('pointerdown',pointer);document.addEventListener('keydown',key,true);
    return()=>{document.removeEventListener('pointerdown',pointer);document.removeEventListener('keydown',key,true);};
  },[quickCreateOpen]);
  useEffect(()=>{setQuickCreateOpen(false);},[pathname,sidebarOpen]);

  useEffect(() => {
    if (!sidebarOpen || window.matchMedia('(min-width: 1024px)').matches) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const focusable = () => Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex="0"]') || []).filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden');
    document.body.style.overflow = 'hidden';
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setSidebarOpen(false); }
      if (event.key !== 'Tab') return;
      const items = focusable(), first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, [sidebarOpen]);

  useEffect(() => {
    const saved = window.localStorage.getItem('smartinvoice-sidebar-expanded-v5');
    if (saved !== null) setWorkspaceSidebarExpanded(saved === 'true');
    setSidebarReady(true);
  }, []);

  useEffect(() => {
    if (sidebarReady) window.localStorage.setItem('smartinvoice-sidebar-expanded-v5', String(workspaceSidebarExpanded));
  }, [workspaceSidebarExpanded, sidebarReady]);

  // Match middleware protection after a session expires during client navigation.
  useEffect(() => {
    if (!loading && !user && !isGuestInvoiceRoute) {
      router.replace(`/auth/login?redirect=${encodeURIComponent(pathname + window.location.search)}`);
    }
  }, [user, loading, pathname, router, isGuestInvoiceRoute]);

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
    ],
    []
  );

  const documentNav = useMemo(
    () => [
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
      { name: 'Upgrade', href: '/dashboard/upgrade', icon: Crown },
      { name: 'Settings', href: '/dashboard/settings', icon: Settings },
    ],
    []
  );

  const allNav = useMemo(() => [...workspaceNav, ...documentNav, ...systemNav,{name:'Create Invoice',href:'/dashboard/create',icon:Plus}], [workspaceNav, documentNav, systemNav]);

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
    try { await signOut(); if(user?.id)sessionStorage.removeItem('smartinvoice-welcome-'+user.id); }
    catch { toast({ title: 'Unable to log out', description: 'Your session is still active. Please retry.', variant: 'destructive' }); }
  }, [signOut, toast, user?.id]);

  if (loading && !isGuestInvoiceRoute) {
    return <WorkspaceShellSkeleton pathname={pathname} />;
  }

  if (!user && !isGuestInvoiceRoute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#212121]">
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
              <Link href={item.href} title={item.name} aria-label={item.name} aria-current={isActive ? 'page' : undefined} onClick={() => setSidebarOpen(false)}>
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
    <div data-sidebar-expanded={sidebarExpanded} className="dashboard-dark min-h-screen flex bg-[#212121] text-zinc-100">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden bg-black/60 backdrop-blur-xs"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Obsidian Sidebar */}
      <aside
        ref={sidebarRef}
        aria-label="Workspace navigation"
        className={`fixed lg:top-0 lg:h-screen inset-y-0 left-0 z-50 w-64 ${sidebarExpanded ? 'lg:w-[224px]' : 'lg:w-[72px]'} bg-[#262626] border-r border-zinc-800/80 transform transition-[width,transform] duration-200 lg:transform-none flex flex-col ${
          sidebarOpen ? 'visible translate-x-0' : 'invisible -translate-x-full lg:visible lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className={`flex items-center justify-between h-14 px-4 flex-shrink-0 ${sidebarExpanded ? 'lg:px-4' : 'lg:justify-center lg:px-0'}`}>
          <Link href="/dashboard" aria-label="SmartInvoice home" title="SmartInvoice" className="flex items-center gap-2.5">
            <LogoMarkOnly size={24} />
            <span className={`text-sm font-semibold tracking-tight text-white ${sidebarExpanded ? 'lg:inline' : 'lg:hidden'}`}>SmartInvoice</span>
          </Link>
          <button
            aria-label={sidebarOpen ? 'Close navigation' : sidebarExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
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
        <div ref={quickRef} className="sidebar-quick-create relative px-3 pb-2">
          <button ref={quickButton} type="button" aria-expanded={quickCreateOpen} aria-controls="sidebar-create-options" aria-label="New" title="New" onClick={() => setQuickCreateOpen((open) => !open)} className="flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/[0.08] bg-[#242526] px-2.5 text-[13px] font-medium text-zinc-200 transition hover:bg-[#2a2b2e] hover:text-white focus-visible:outline-zinc-400">
            <Plus className="h-4 w-4 shrink-0 text-zinc-200" />
            <span className={sidebarExpanded ? 'lg:inline' : 'lg:hidden'}>New</span>
          </button>
          {quickCreateOpen && <div id="sidebar-create-options" aria-label="Create new" className={`sidebar-create-options absolute top-12 z-[60] w-52 rounded-xl border border-zinc-700/80 bg-[#171719] p-1.5 shadow-2xl ${sidebarExpanded ? 'left-3 lg:left-[calc(100%-12px)]' : 'left-3 lg:left-[calc(100%+4px)]'}`}>
            <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">Create new</p>
            <div className="sidebar-create-grid">{quickActions.map(({name,href,icon:Icon})=><Link key={name} href={href} onClick={event=>{if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;if(window.location.pathname==='/dashboard/create'&&href.startsWith('/dashboard/create')){event.preventDefault();window.dispatchEvent(new CustomEvent('invoice-document-select',{detail:new URL(href,window.location.origin).searchParams.get('document')||'invoice'}));}else if(href.includes('#')&&window.location.pathname===href.split('#')[0]){event.preventDefault();window.location.hash=href.split('#')[1];}setQuickCreateOpen(false);setSidebarOpen(false);}}><Icon size={20} strokeWidth={1.6} aria-hidden="true"/><span>{name}</span></Link>)}</div>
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
            <div className={`sidebar-account-card ${sidebarExpanded ? '' : 'sidebar-account-compact'}`}>
              <Link href="/dashboard/settings#account" className="sidebar-account-profile" title="Account settings" onClick={()=>setSidebarOpen(false)}>
                <UserAvatar name={user.name} src={user.avatar} className="sidebar-account-photo"/>
                <span className="sidebar-account-details">
                  <span className="sidebar-account-name">{user.name || 'User'}</span>
                  <span className="sidebar-account-email">{user.email || ''}</span>
                </span>
              </Link>
              <button
                onClick={handleLogout}
                title="Log out"
                aria-label="Log out"
                className="sidebar-account-logout"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className={`sidebar-guest-card ${sidebarExpanded ? '' : 'sidebar-guest-compact'}`}>
              <div className="sidebar-guest-copy">
                <span className="sidebar-guest-mark" aria-hidden="true"><Users size={15}/></span>
                <div><span className="sidebar-guest-title">Guest workspace</span><p>Sign in to save your work.</p></div>
              </div>
              <div className="sidebar-guest-actions">
                <Link
                  href="/auth/login"
                  className="sidebar-sign-in"
                >
                  <LogIn size={16} aria-hidden="true"/><span>Sign In</span>
                </Link>
                <Link
                  href="/auth/signup"
                  className="sidebar-sign-up"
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
        <header className={`workspace-topbar sticky top-0 z-30 h-14 flex items-center justify-between gap-2 bg-[#212121]/90 pr-4 backdrop-blur-md border-b border-zinc-800/80 sm:pr-6 ${sidebarExpanded ? 'pl-4 sm:pl-6 lg:pl-[248px]' : 'pl-4 sm:pl-6 lg:pl-[96px]'}`}>
          <div id={isInvoiceEditor ? 'invoice-toolbar-host' : undefined} className="flex min-w-0 flex-1 items-center gap-3">
            <button
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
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

          {user && <WorkspaceHeaderActions user={user} plan={plan} onSearch={()=>setCommandOpen(true)} onLogout={()=>void handleLogout()}/>}
        </header>

        {/* Page Content */}
        <main className={`workspace-shell-main min-w-0 flex-1 pb-12 pt-2 pr-6 pl-6 ${sidebarExpanded ? 'lg:pl-[248px]' : 'lg:pl-[96px]'}`}>
          <div className="mx-auto w-full max-w-[1351px]">{needsUpgrade?<p role="status" className="p-6 text-sm text-zinc-400">Opening workspace plans…</p>:children}</div>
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
