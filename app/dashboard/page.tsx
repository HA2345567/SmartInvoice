'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { RuneyDashboard } from './components/RuneyDashboard';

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
  status: string;
  date?: string;
  dueDate?: string;
  paidDate?: string;
  createdAt?: string;
};
type Client = { id: string; name: string; company?: string | null; email?: string | null; updatedAt?: string };
type Project = { id: string; name: string; status: string; updatedAt?: string; client?: { name?: string; company?: string } | null; _count?: { tasks?: number } };
type Task = { id: string; title: string; status: string; dueDate?: string | null; project?: { id?: string; name?: string; client?: { name?: string } } };
type Expense = { amount: number };
type ExpenseResponse = { expenses?: Expense[] };

export default function Dashboard() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { toast } = useToast();
  const { user, session, loading: authLoading } = useAuth();

  const fetchDashboardData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);

    const token = session?.access_token || (typeof window !== 'undefined' ? localStorage.getItem('auth-token') || localStorage.getItem('token') || '' : '');
    const headers: Record<string, string> = { 'Cache-Control': 'no-cache' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const load = async <T,>(url: string): Promise<T | null> => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7000);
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

    const [analyticsData, invoiceData, clientData, projectData, taskData, expenseData] = await Promise.all([
      load<Analytics>('/api/analytics'),
      load<Invoice[]>('/api/invoices'),
      load<Client[]>('/api/clients'),
      load<Project[]>('/api/projects'),
      load<Task[]>('/api/tasks'),
      load<Expense[] | ExpenseResponse>('/api/expenses'),
    ]);
    if (analyticsData) setAnalytics(analyticsData);
    if (Array.isArray(invoiceData)) setInvoices(invoiceData);
    if (Array.isArray(clientData)) setClients(clientData);
    if (Array.isArray(projectData)) setProjects(projectData);
    if (Array.isArray(taskData)) setTasks(taskData);
    if (Array.isArray(expenseData)) setExpenses(expenseData);
    else if (expenseData && Array.isArray((expenseData as ExpenseResponse).expenses)) setExpenses((expenseData as ExpenseResponse).expenses || []);
    setRefreshing(false);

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
      setAnalytics(null);
      setInvoices([]);
      setClients([]);
      setProjects([]);
      setTasks([]);
      setExpenses([]);
      if (!authLoading && user) void fetchDashboardData();
    };
    window.addEventListener('smartinvoice:workspace-changed', onWorkspaceChanged);
    return () => window.removeEventListener('smartinvoice:workspace-changed', onWorkspaceChanged);
  }, [authLoading, user, fetchDashboardData]);

  return <RuneyDashboard
    userName={user?.name?.split(' ')[0] || 'Harsh'}
    totalRevenue={Number(analytics?.totalRevenue || 0)}
    totalInvoices={Number(analytics?.totalInvoices || invoices.length)}
    paidInvoices={Number(analytics?.paidInvoices || invoices.filter((invoice) => invoice.status === 'paid').length)}
    pendingInvoices={Number(analytics?.pendingInvoices || invoices.filter((invoice) => ['sent', 'pending'].includes(invoice.status)).length)}
    expenseTotal={expenses.reduce((sum, expense) => sum + Number(expense.amount || 0), 0)}
    taxTotal={invoices.reduce((sum, invoice) => sum + Number(invoice.taxAmount || 0), 0)}
    monthlyData={analytics?.monthlyData || []}
    invoices={invoices}
    clients={clients}
    projects={projects}
    tasks={tasks}
    onRefresh={() => void fetchDashboardData(true)}
    refreshing={refreshing}
  />;
}
