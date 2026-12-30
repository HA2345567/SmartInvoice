'use client';
import {TableDirectorySkeleton} from '@/components/ui/dashboard-skeletons';
import RuneyPageOverview from '../components/RuneyPageOverview';
import { documentMoney } from '@/lib/document-currency';
import { AI_FEATURES_ENABLED } from '@/lib/product-availability';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { FileText, Eye, Download, Send, Trash2, Search, Filter, Plus, CircleCheck as CheckCircle, Clock, TriangleAlert as AlertTriangle, CreditCard as Edit, Calendar, DollarSign, CreditCard, FileDown, Sparkles, TrendingUp, Users, Zap, CircleAlert as AlertCircle, ChartBar as BarChart3, Loader2, RotateCw, Copy } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';

// Helper function to safely format dates
const formatDate = (dateString: string | null | undefined, formatString: string = 'MMM dd, yyyy') => {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return format(date, formatString);
  } catch (error) {
    return 'Invalid Date';
  }
};

// Helper function to safely format currency amounts
const formatCurrency = documentMoney;

interface Analytics {
  totalRevenue: number;
  totalInvoices: number;
  paidInvoices: number;
  pendingInvoices: number;
  averageInvoiceValue: number;
  monthlyData: Array<{
    month: string;
    revenue: number;
    invoices: number;
  }>;
  topClients: Array<{
    id: string;
    name: string;
    company?: string;
    totalAmount: number;
    totalInvoices: number;
  }>;
  invoiceStatusDistribution: {
    paid: number;
    pending: number;
    draft: number;
    overdue: number;
  };
}

interface Invoice {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  clientCompany?: string;
  clientAddress?: string;
  clientGST?: string;
  clientCurrency?: string;
  items?: any[];
  notes?: string;
  terms?: string;
  taxRate?: number;
  discountRate?: number;
  theme?: string;
  invoiceType?: string;
  amount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  date: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: string;
  createdAt: string;
}

const statusConfig = {
  draft: {
    label: 'Draft',
    color: 'bg-gray-500/20 text-gray-300 border-gray-500/30',
    icon: Edit,
    description: 'Invoice not yet sent'
  },
  sent: {
    label: 'Sent',
    color: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    icon: Send,
    description: 'Invoice sent, awaiting payment'
  },
  paid: {
    label: 'Paid',
    color: 'bg-green-500/20 text-green-300 border-green-500/30',
    icon: CheckCircle,
    description: 'Payment received'
  },
  overdue: {
    label: 'Overdue',
    color: 'bg-red-500/20 text-red-300 border-red-500/30',
    icon: AlertTriangle,
    description: 'Payment overdue'
  }
};

const paymentMethods = [
  'Bank Transfer',
  'Credit Card',
  'PayPal',
  'Stripe',
  'Razorpay',
  'Cash',
  'Check',
  'Other'
];

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [paymentData, setPaymentData] = useState({
    paidDate: new Date().toISOString().split('T')[0],
    paymentMethod: '',
    notes: ''
  });
  const { toast } = useToast();
  const router = useRouter();
  const { session, loading: authLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const getEffectiveToken = useCallback(() => {
    if (session?.access_token) return session.access_token;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth-token') || localStorage.getItem('token') || '';
    }
    return '';
  }, [session?.access_token]);

  const fetchInvoices = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {
        'Cache-Control': 'no-cache',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/invoices?view=list', {
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setInvoices(Array.isArray(data) ? data : []);
        if (isRefresh) {
          toast({
            title: 'Invoices Synced',
            description: 'Latest invoices loaded from database.',
          });
        }
      } else {
        throw new Error('Failed to fetch invoices');
      }
    } catch (error) {
      console.error('Fetch invoices error:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch invoices',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getEffectiveToken, toast]);

  useEffect(() => {
    if (!authLoading) {
      fetchInvoices();
    }
  }, [authLoading, fetchInvoices]);

  const filteredInvoices = useMemo(() => {
    let filtered = invoices;

    if (searchTerm) {
      const lowercasedSearchTerm = searchTerm.toLowerCase();
      filtered = filtered.filter(
        invoice =>
          (invoice.invoiceNumber || '').toLowerCase().includes(lowercasedSearchTerm) ||
          (invoice.clientName || '').toLowerCase().includes(lowercasedSearchTerm) ||
          (invoice.clientEmail || '').toLowerCase().includes(lowercasedSearchTerm)
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(invoice => invoice.status === statusFilter);
    }

    return filtered;
  }, [invoices, searchTerm, statusFilter]);

  const handleDuplicateInvoice = async (invoiceId: string) => {
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;

      const response = await fetch(`/api/invoices/${invoiceId}`, {
        headers,
        credentials: 'include',
      });
      if (!response.ok) throw new Error('Failed to load invoice details');

      const invoice = await response.json();
      const draftCopy = {
        clientName: invoice.clientName || '',
        clientEmail: invoice.clientEmail || '',
        clientCompany: invoice.clientCompany || '',
        clientAddress: invoice.clientAddress || '',
        clientGST: invoice.clientGST || '',
        clientCurrency: invoice.clientCurrency || '$',
        items: Array.isArray(invoice.items) ? invoice.items : [],
        notes: invoice.notes || 'Thank you for your business!',
        terms: invoice.terms || 'Payment due within 30 days',
        taxRate: invoice.taxRate || 0,
        discountRate: invoice.discountRate || 0,
        theme: invoice.theme || 'ultra-luxury',
        invoiceType: invoice.invoiceType || 'sales',
      };
      sessionStorage.setItem('pending_invoice_draft', JSON.stringify(draftCopy));
      router.push('/dashboard/create');
    } catch {
      toast({ title: 'Error', description: 'Could not duplicate invoice', variant: 'destructive' });
    }
  };

  const handleDownloadPDF = async (invoiceId: string, invoiceNumber: string) => {
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/invoices/${invoiceId}/pdf`, {
        headers,
        credentials: 'include',
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoiceNumber}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        void import('@/lib/product-tracking').then(({trackProductEvent})=>trackProductEvent('pdf_download','saved_invoice')).catch(()=>{});
        
        toast({
          title: 'Success',
          description: 'Branded PDF downloaded successfully',
        });
      } else {
        throw new Error('Failed to download PDF');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to download PDF',
        variant: 'destructive',
      });
    }
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/export/invoices', {
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoices-export-${formatDate(new Date().toISOString(), 'yyyy-MM-dd')}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        toast({
          title: 'Success',
          description: 'All invoices exported to CSV successfully',
        });
      } else {
        throw new Error('Failed to export invoices');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to export invoices',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleBulkDownloadPDFs = async () => {
    if (filteredInvoices.length === 0) {
      toast({
        title: 'No Invoices',
        description: 'No invoices to download',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);
    let successCount = 0;
    let errorCount = 0;

    for (const invoice of filteredInvoices) {
      try {
        await handleDownloadPDF(invoice.id, invoice.invoiceNumber);
        successCount++;
        // Add small delay to prevent overwhelming the browser
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        errorCount++;
      }
    }

    setIsExporting(false);
    
    if (successCount > 0) {
      toast({
        title: 'Bulk Download Complete',
        description: `${successCount} PDFs downloaded successfully${errorCount > 0 ? `, ${errorCount} failed` : ''}`,
      });
    } else {
      toast({
        title: 'Download Failed',
        description: 'Failed to download PDFs',
        variant: 'destructive',
      });
    }
  };

  const handleSendInvoice = async (invoiceId: string) => {
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/invoices/${invoiceId}/send`, {
        method: 'POST',
        headers,
        credentials: 'include',
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast({
          title: 'Success',
          description: result.message,
        });
        
        if (result.warning) {
          toast({
            title: 'Warning',
            description: result.warning,
            variant: 'destructive',
          });
        }
        
        fetchInvoices();
      } else {
        throw new Error(result.error || 'Failed to send invoice');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to send invoice',
        variant: 'destructive',
      });
    }
  };

  const handleMarkAsPaid = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setPaymentData({
      paidDate: new Date().toISOString().split('T')[0],
      paymentMethod: '',
      notes: ''
    });
    setIsPaymentDialogOpen(true);
  };

  const handleChangeStatus = (invoice: Invoice) => {
    setSelectedInvoice(invoice);
    setIsStatusDialogOpen(true);
  };

  const submitPayment = async () => {
    if (!selectedInvoice) return;

    if (!paymentData.paymentMethod) {
      toast({
        title: 'Validation Error',
        description: 'Please select a payment method',
        variant: 'destructive',
      });
      return;
    }

    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/invoices/${selectedInvoice.id}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          status: 'paid',
          paidDate: paymentData.paidDate,
          paymentMethod: paymentData.paymentMethod,
          paymentNotes: paymentData.notes,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Payment recorded successfully',
        });
        setIsPaymentDialogOpen(false);
        setSelectedInvoice(null);
        fetchInvoices();
      } else {
        throw new Error(result.error || 'Failed to record payment');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to record payment',
        variant: 'destructive',
      });
    }
  };

  const submitStatusChange = async (newStatus: string) => {
    if (!selectedInvoice) return;
    if (newStatus === 'paid') {
      setIsStatusDialogOpen(false);
      handleMarkAsPaid(selectedInvoice);
      return;
    }

    try {
      const updateData: any = { status: newStatus };
      
      // If changing from paid to another status, clear payment data
      if (selectedInvoice.status === 'paid' && newStatus !== 'paid') {
        updateData.paidDate = null;
        updateData.paymentMethod = null;
        updateData.paymentNotes = null;
      }

      const token = getEffectiveToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/invoices/${selectedInvoice.id}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify(updateData),
      });

      const result = await response.json();

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Invoice status updated to ${statusConfig[newStatus as keyof typeof statusConfig].label}`,
        });
        setIsStatusDialogOpen(false);
        setSelectedInvoice(null);
        fetchInvoices();
      } else {
        throw new Error(result.error || 'Failed to update status');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update status',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    if (!confirm('Are you sure you want to delete this invoice? This action cannot be undone.')) return;

    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/invoices/${invoiceId}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Invoice deleted successfully',
        });
        fetchInvoices();
      } else {
        throw new Error('Failed to delete invoice');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete invoice',
        variant: 'destructive',
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status as keyof typeof statusConfig];
    if (!config) {
      return (
        <Badge className="bg-gray-500/20 text-gray-300 border-gray-500/30">
          Unknown
        </Badge>
      );
    }
    const Icon = config.icon;
    
    return (
      <Badge className={`${config.color} flex items-center space-x-1`}>
        <Icon className="w-3 h-3" />
        <span>{config.label}</span>
      </Badge>
    );
  };

  const getDaysOverdue = (dueDate: string) => {
    if (!dueDate) return 0;
    
    try {
      const due = new Date(dueDate);
      if (isNaN(due.getTime())) return 0;
      
      const today = new Date();
      const diffTime = today.getTime() - due.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays;
    } catch (error) {
      return 0;
    }
  };

  const getPaymentRiskIndicator = (dueDateStr: string, status: string) => {
    if (status === 'draft') return null;
    const days = getDaysOverdue(dueDateStr);
    
    if (days < 0) {
      const remainingDays = Math.abs(days);
      if (remainingDays > 5) {
        return (
          <span className="flex items-center text-xs text-green-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-green-500 mr-1.5 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse" />
            Low Risk
          </span>
        );
      } else {
        return (
          <span className="flex items-center text-xs text-yellow-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-yellow-500 mr-1.5 shadow-[0_0_8px_rgba(234,179,8,0.6)] animate-pulse" />
            Medium Risk
          </span>
        );
      }
    } else {
      return (
        <span className="flex items-center text-xs text-red-400 font-medium">
          <span className="w-2 h-2 rounded-full bg-red-500 mr-1.5 shadow-[0_0_8px_rgba(239,68,68,0.6)] animate-pulse" />
          High Risk
        </span>
      );
    }
  };

  const calculatePredictedPaymentDate = (createdAtStr: string, status: string) => {
    if (!createdAtStr) return 'N/A';
    try {
      const baseDate = new Date(createdAtStr);
      if (isNaN(baseDate.getTime())) return 'N/A';
      
      const daysToAdd = status === 'overdue' ? 35 : 14;
      const predictedDate = new Date(baseDate);
      predictedDate.setDate(baseDate.getDate() + daysToAdd);
      
      return formatDate(predictedDate.toISOString());
    } catch {
      return 'N/A';
    }
  };

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" style={{ color: '#d4d4d8' }} />
          <p style={{ color: '#939ea9' }}>Authenticating...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <TableDirectorySkeleton />;
  }

  return (
    <div className="workspace-page reference-invoices space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-white">Invoices</h1>
          <p className="text-green-muted text-lg">Track invoiced revenue, collections, and outstanding balances.</p>
        </div>
        <div className="flex items-center space-x-3 flex-wrap gap-y-2">
          <span id="overview-controls-invoices"/>
          <Button
            variant="outline"
            onClick={() => fetchInvoices(true)}
            disabled={refreshing}
            className="reference-secondary border-dashboard-border hover:bg-white/5 text-white"
            style={{ borderRadius: '9999px' }}
          >
            <RotateCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin text-[#d4d4d8]' : ''}`} />
            {refreshing ? 'Syncing...' : 'Sync'}
          </Button>
          <Button
            variant="outline"
            onClick={handleExportCSV}
            disabled={isExporting || invoices.length === 0}
            className="reference-secondary btn-green-secondary"
          >
            <FileDown className="w-4 h-4 mr-2" />
            {isExporting ? 'Exporting...' : 'Export CSV'}
          </Button>
          <Button
            variant="outline"
            onClick={handleBulkDownloadPDFs}
            disabled={isExporting || filteredInvoices.length === 0}
            className="reference-secondary btn-green-secondary"
          >
            <Download className="w-4 h-4 mr-2" />
            {isExporting ? 'Downloading...' : 'Download All PDFs'}
          </Button>
          <Button asChild className="btn-green-primary green-glow">
            <Link href="/dashboard/create">
              <Plus className="w-4 h-4 mr-2" />
              Create Invoice
            </Link>
          </Button>
        </div>
      </div>

      <RuneyPageOverview kind="invoices" records={invoices} />

      {/* Invoices List */}
      <Card className="linear-card">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <FileText className="w-5 h-5 mr-2 text-green-primary" />
            {filteredInvoices.length} Invoice{filteredInvoices.length !== 1 ? 's' : ''}
          </CardTitle>
          <CardDescription className="text-green-muted">
            {statusFilter !== 'all' ? `Filtered by ${statusConfig[statusFilter as keyof typeof statusConfig]?.label} status` : 'All invoices'}
          </CardDescription>
          <div className="reference-invoice-filters"><div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-green-muted w-4 h-4" />
                <Input
                  placeholder="Search invoices by number, client name, or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 input-green"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40 input-green">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-green-900 border-green-500/30">
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="overdue">Overdue</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div></div>
        </CardHeader>
        <CardContent>
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-green-muted mx-auto mb-4" />
              <h3 className="text-lg font-medium text-white mb-2">No invoices found</h3>
              <p className="text-green-muted mb-6">
                {searchTerm || statusFilter !== 'all'
                  ? 'Try adjusting your search or filter criteria'
                  : 'Create your first invoice to get started'}
              </p>
              <Button asChild className="btn-green-primary">
                <Link href="/dashboard/create">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Invoice
                </Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInvoices.map((invoice) => (
                <div
                  key={invoice.id}
                  className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-6 border border-green-500/20 rounded-lg hover:bg-green-500/5 transition-all duration-200 group"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="w-12 h-12 bg-green-500/20 rounded-xl flex items-center justify-center group-hover:green-glow transition-all duration-300">
                      <FileText className="w-6 h-6 text-green-primary" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <p className="font-semibold text-white text-lg">{invoice.clientName || 'No Client'}</p>
                        {getStatusBadge(invoice.status)}
                      </div>
                      <p className="text-xs text-green-muted">{invoice.invoiceNumber || '---'}</p>
                      <div className="flex min-w-0 items-center gap-3 text-sm text-green-muted mt-1">
                        <span className="flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          Created {formatDate(invoice.createdAt)}
                        </span>
                        <span className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          Due {formatDate(invoice.dueDate)}
                          {invoice.status === 'overdue' && (
                            <span className="ml-1 text-red-400">
                              ({getDaysOverdue(invoice.dueDate)} days overdue)
                            </span>
                          )}
                        </span>
                      </div>
                      {AI_FEATURES_ENABLED && invoice.status !== 'paid' && invoice.status !== 'draft' && (
                        <div className="flex items-center space-x-3 text-xs mt-2 bg-purple-950/25 border border-purple-500/10 px-2.5 py-1 rounded-md w-fit backdrop-blur-sm">
                          <span className="flex items-center text-purple-300">
                            <Sparkles className="w-3 h-3 mr-1.5 text-purple-400 animate-pulse" />
                            AI Forecast: Pay by {calculatePredictedPaymentDate(invoice.createdAt || invoice.date, invoice.status)}
                          </span>
                          <span className="text-gray-600">|</span>
                          {getPaymentRiskIndicator(invoice.dueDate, invoice.status)}
                        </div>
                      )}
                      {invoice.paidDate && (
                        <div className="flex items-center space-x-2 text-sm text-green-400 mt-1">
                          <CheckCircle className="w-3 h-3" />
                          <span>Paid on {formatDate(invoice.paidDate)}</span>
                          {invoice.paymentMethod && (
                            <span className="text-green-muted">via {invoice.paymentMethod}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="text-right">
                      <p className="font-bold text-white text-xl flex items-center">
                          {formatCurrency(invoice.amount, invoice.clientCurrency)}
                      </p>
                      <p className="text-sm text-green-muted">
                        Due {formatDate(invoice.dueDate, 'MMM dd')}
                      </p>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-zinc-400 hover:text-white"
                        onClick={() => handleDownloadPDF(invoice.id, invoice.invoiceNumber)}
                        title="Download Branded PDF"
                      >
                        <Download className="w-4 h-4" />
                      </Button><details className="reference-row-actions"><summary aria-label={`Actions for ${invoice.invoiceNumber}`}>•••</summary><div>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-zinc-400 hover:text-white"
                        onClick={() => router.push(`/dashboard/create?edit=${invoice.id}`)}
                        title="Edit Invoice"
                      >
                        <FileText className="w-4 h-4" />
                      </Button>

                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-zinc-400 hover:text-white"
                        onClick={() => handleDuplicateInvoice(invoice.id)}
                        title="Duplicate Invoice"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      
                      {invoice.status === 'draft' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-muted hover:text-blue-400"
                          onClick={() => handleSendInvoice(invoice.id)}
                          title="Send Invoice"
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      )}
                      
                      {(invoice.status === 'sent' || invoice.status === 'overdue') && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-green-muted hover:text-green-400"
                          onClick={() => handleMarkAsPaid(invoice)}
                          title="Mark as Paid"
                        >
                          <CreditCard className="w-4 h-4" />
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-green-muted hover:text-yellow-400"
                        onClick={() => handleChangeStatus(invoice)}
                        title="Change Status"
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-green-muted hover:text-red-400"
                        onClick={() => handleDeleteInvoice(invoice.id)}
                        title="Delete Invoice"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
</div></details>                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment Dialog */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="sm:max-w-[500px] bg-[#17191c] border-white/10 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center">
              <CreditCard className="w-5 h-5 mr-2 text-green-primary" />
              Record Payment
            </DialogTitle>
            <DialogDescription className="text-green-muted">
              Record payment details for invoice {selectedInvoice?.invoiceNumber}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="paidDate" className="text-white">Payment Date *</Label>
              <Input
                id="paidDate"
                type="date"
                value={paymentData.paidDate}
                onChange={(e) => setPaymentData(prev => ({ ...prev, paidDate: e.target.value }))}
                className="input-green"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="paymentMethod" className="text-white">Payment Method *</Label>
              <Select
                value={paymentData.paymentMethod}
                onValueChange={(value) => setPaymentData(prev => ({ ...prev, paymentMethod: value }))}
              >
                <SelectTrigger className="input-green">
                  <SelectValue placeholder="Select payment method" />
                </SelectTrigger>
                <SelectContent className="bg-green-900 border-green-500/30">
                  {paymentMethods.map((method) => (
                    <SelectItem key={method} value={method}>
                      {method}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="paymentNotes" className="text-white">Notes (Optional)</Label>
              <Input
                id="paymentNotes"
                value={paymentData.notes}
                onChange={(e) => setPaymentData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional payment notes"
                className="input-green"
              />
            </div>
            
            {selectedInvoice && (
              <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                <div className="flex justify-between items-center">
                  <span className="text-green-muted">Invoice Amount:</span>
                  <span className="text-white font-bold text-lg">{formatCurrency(selectedInvoice.amount, selectedInvoice.clientCurrency)}</span>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsPaymentDialogOpen(false)}
              className="btn-green-secondary"
            >
              Cancel
            </Button>
            <Button
              onClick={submitPayment}
              className="btn-green-primary"
            >
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Status Change Dialog */}
      <Dialog open={isStatusDialogOpen} onOpenChange={setIsStatusDialogOpen}>
        <DialogContent className="sm:max-w-[400px] bg-[#17191c] border-white/10 text-zinc-100">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center">
              <Edit className="w-5 h-5 mr-2 text-green-primary" />
              Change Status
            </DialogTitle>
            <DialogDescription className="text-green-muted">
              Update the status for invoice {selectedInvoice?.invoiceNumber}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-3 py-4">
            {Object.entries(statusConfig).map(([status, config]) => {
              const Icon = config.icon;
              const isCurrentStatus = selectedInvoice?.status === status;
              
              return (
                <Button
                  key={status}
                  variant="outline"
                  className={`w-full justify-start h-auto p-4 ${
                    isCurrentStatus 
                      ? 'border-green-500 bg-green-500/20 text-green-primary' 
                      : 'border-green-500/30 text-green-muted hover:border-green-500/50 hover:bg-green-500/10'
                  }`}
                  onClick={() => submitStatusChange(status)}
                  disabled={isCurrentStatus}
                >
                  <div className="flex items-center space-x-3">
                    <Icon className="w-5 h-5" />
                    <div className="text-left">
                      <p className="font-medium">{config.label}</p>
                      <p className="text-sm opacity-75">{config.description}</p>
                    </div>
                  </div>
                  {isCurrentStatus && (
                    <CheckCircle className="w-4 h-4 ml-auto" />
                  )}
                </Button>
              );
            })}
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsStatusDialogOpen(false)}
              className="btn-green-secondary"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
