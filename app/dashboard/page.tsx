'use client';
import {DashboardOverviewSkeleton} from '@/components/ui/dashboard-skeletons';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { RuneyDashboard } from './components/RuneyDashboard';
import type {ActivityDocument} from './components/RecentDocumentActivity';

type Analytics = {
  totalRevenue?: number;
  totalInvoices?: number;
  paidInvoices?: number;
  pendingInvoices?: number;
  monthlyData?: Array<{ month: string; revenue: number; invoices: number }>;
};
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
type Expense = { id:string; description?:string; amount: number; date?: string; createdAt?:string; currency?: string };
type Quote = { id: string; date: string; total: number; currency: string; client?:string; number?:string; status?:string; createdAt?:string };
type Proposal = {id:string;title:string;clientName:string;status:string;amount:number;currency:string;createdAt?:string};
type ExpenseResponse = { expenses?: Expense[] };

export default function Dashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [quotes, setQuotes] = useState<Quote[] | null>(null);
  const [proposals,setProposals]=useState<Proposal[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const { toast } = useToast();
  const { user, session, loading: authLoading } = useAuth();

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('auth-token') || localStorage.getItem('token') || '' : '');
    const headers: Record<string, string> = { 'Cache-Control': 'no-cache' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const DASHBOARD_FETCH_TIMEOUT_MS = 60000;
    const load = async <T,>(url: string): Promise<T | null> => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), DASHBOARD_FETCH_TIMEOUT_MS);
      try {
        const response = await fetch(url, { headers, credentials: 'include', signal: controller.signal });
        if (!response.ok) return null;
        return await response.json() as T;
      } catch {
        return null;
      } finally {
        window.clearTimeout(timeout);
      }
    };

    const loadQuotes = async (): Promise<Quote[] | null> => {
      const records: Quote[] = [];
      let cursor = '';
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), DASHBOARD_FETCH_TIMEOUT_MS);
      try {
        do {
          const response = await fetch(`/api/quotes${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, { headers, credentials: 'include', signal: controller.signal });
          if (!response.ok) return null;
          const page = await response.json();
          if (!Array.isArray(page)) return null;
          records.push(...page);
          cursor = response.headers.get('X-Next-Cursor') || '';
        } while (cursor);
        return records;
      } catch { return null; }
      finally { window.clearTimeout(timeout); }
    };
    const [analyticsData, invoiceData, clientData, projectData, taskData, expenseData, quoteData, proposalData] = await Promise.all([
      load<Analytics>('/api/analytics'),
      load<Invoice[]>('/api/invoices'),
      load<Client[]>('/api/clients'),
      load<Project[]>('/api/projects'),
      load<Task[]>('/api/tasks'),
      load<Expense[] | ExpenseResponse>('/api/expenses'),
      loadQuotes(),
      load<Proposal[]>('/api/proposals'),
    ]);
    setQuotes(quoteData);
    if(Array.isArray(proposalData))setProposals(proposalData);
    if (analyticsData) setAnalytics(analyticsData);
    if (Array.isArray(invoiceData)) setInvoices(invoiceData);
    if (Array.isArray(clientData)) setClients(clientData);
    if (Array.isArray(projectData)) setProjects(projectData);
    if (Array.isArray(taskData)) setTasks(taskData);
    if (Array.isArray(expenseData)) setExpenses(expenseData);
    else if (expenseData && Array.isArray((expenseData as ExpenseResponse).expenses)) setExpenses((expenseData as ExpenseResponse).expenses || []);
    setRefreshing(false);
    setInitialLoading(false);

    if (isRefresh) {
      const hasData = Boolean(analyticsData || invoiceData || clientData || projectData || taskData || expenseData);
      toast({
        title: hasData ? 'Dashboard updated' : 'Could not refresh dashboard',
        description: hasData ? 'Latest business activity is up to date.' : 'Some dashboard data could not be reached. You can try again.',
        variant: hasData ? 'default' : 'destructive',
      });
    }
  }, [session?.access_token, toast]);

  useEffect(() => {
    if (authLoading || !user) return;
    void fetchDashboardData();
  }, [authLoading, user, fetchDashboardData]);

  useEffect(() => {
    const onWorkspaceChanged = () => {
      setInitialLoading(true);
      setAnalytics(null);
      setInvoices([]);
      setClients([]);
      setProjects([]);
      setTasks([]);
      setExpenses([]);
      setQuotes(null);
      setProposals([]);
      if (!authLoading && user) void fetchDashboardData();
    };
    window.addEventListener('smartinvoice:workspace-changed', onWorkspaceChanged);
    return () => window.removeEventListener('smartinvoice:workspace-changed', onWorkspaceChanged);
  }, [authLoading, user, fetchDashboardData]);

  const documents:ActivityDocument[]=[
    ...invoices.map(i=>({id:i.id,kind:'Invoice',title:i.clientName,status:i.status,amount:Number(i.amount),currency:i.clientCurrency||'USD',date:i.createdAt||i.date,href:'/dashboard/create?edit='+encodeURIComponent(i.id)})),
    ...(quotes||[]).map(q=>({id:q.id,kind:'Quote',title:q.client||q.number||'Quote',status:q.status||'draft',amount:Number(q.total||0),currency:q.currency||'USD',date:q.date||q.createdAt,href:'/dashboard/quotes'})),
    ...proposals.map(p=>({id:p.id,kind:'Proposal',title:p.title||p.clientName,status:p.status,amount:Number(p.amount),currency:p.currency||'USD',date:p.createdAt,href:'/dashboard/proposals'})),
    ...expenses.map(e=>({id:e.id,kind:'Expense',title:e.description||'Expense',status:'recorded',amount:Number(e.amount),currency:e.currency||'USD',date:e.createdAt||e.date,href:'/dashboard/expenses'})),
  ];
  if (initialLoading) return <DashboardOverviewSkeleton />;

  return <RuneyDashboard
    documents={documents}
    userName={user?.name?.split(' ')[0] || 'there'}
    totalRevenue={Number(analytics?.totalRevenue || 0)}
    totalInvoices={Number(analytics?.totalInvoices || invoices.length)}
    paidInvoices={Number(analytics?.paidInvoices || invoices.filter((invoice) => invoice.status === 'paid').length)}
    pendingInvoices={Number(analytics?.pendingInvoices || invoices.filter((invoice) => ['sent', 'pending'].includes(invoice.status)).length)}
    expenses={expenses}
    quotes={quotes}
    monthlyData={analytics?.monthlyData || []}
    invoices={invoices}
    clients={clients}
    projects={projects}
    tasks={tasks}
    onRefresh={() => void fetchDashboardData(true)}
    refreshing={refreshing}
  />;
}
