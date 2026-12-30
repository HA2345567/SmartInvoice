'use client';
import {TableDirectorySkeleton} from '@/components/ui/dashboard-skeletons';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Calculator, 
  Download, 
  FileText, 
  TrendingUp, 
  DollarSign, 
  Calendar, 
  Loader2, 
  Filter, 
  PieChart, 
  BarChart3,
  RotateCw,
  ShieldCheck,
  Percent,
  Receipt,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface TaxSummary {
  totalRevenue: number;
  totalTaxCollected: number;
  taxableRevenue: number;
  exemptRevenue: number;
  taxBreakdown: { [rate: string]: { taxable: number; tax: number } };
}

interface GstSummary {
  rate: string;
  taxableAmount: number;
  taxAmount: number;
  taxType: string;
}

interface MonthlyTax {
  month: string;
  revenue: number;
  tax: number;
}

interface InvoiceTaxDetail {
  invoiceNumber: string;
  clientName: string;
  date: string;
  status: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  total: number;
}

export default function TaxCenterPage() {
  const { toast } = useToast();
  const { session } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState<TaxSummary | null>(null);
  const [gstSummary, setGstSummary] = useState<GstSummary[]>([]);
  const [monthlyTax, setMonthlyTax] = useState<MonthlyTax[]>([]);
  const [invoices, setInvoices] = useState<InvoiceTaxDetail[]>([]);
  const [currency,setCurrency]=useState('');
  const [currencies,setCurrencies]=useState<string[]>([]);

  const currentYear = new Date().getFullYear();
  const [datePreset, setDatePreset] = useState<'ytd' | '30d' | '90d' | 'all'>('ytd');
  const [startDate, setStartDate] = useState(`${currentYear}-01-01`);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  const handlePresetChange = (preset: 'ytd' | '30d' | '90d' | 'all') => {
    setDatePreset(preset);
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    setEndDate(todayStr);

    if (preset === 'ytd') {
      setStartDate(`${today.getFullYear()}-01-01`);
    } else if (preset === '30d') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      setStartDate(d.toISOString().split('T')[0]);
    } else if (preset === '90d') {
      const d = new Date();
      d.setDate(d.getDate() - 90);
      setStartDate(d.toISOString().split('T')[0]);
    } else if (preset === 'all') {
      setStartDate('2020-01-01');
    }
  };

  const getEffectiveToken = useCallback(() => {
    if (session?.access_token) return session.access_token;
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('auth-token') || localStorage.getItem('token');
      if (stored && stored !== 'null' && stored !== 'undefined') {
        return stored;
      }
    }
    return null;
  }, [session]);

  const fetchTaxReport = useCallback(async (isRefresh = false) => {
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

      const response = await fetch(
        `/api/tax/report?startDate=${startDate}&endDate=${endDate}&currency=${currency}`,
        {
          headers,
          credentials: 'include',
        }
      );

      if (response.ok) {
        const data = await response.json();
        setCurrency(data.currency);setCurrencies(data.currencies||[data.currency]);
        setSummary(data.summary);
        setGstSummary(data.gstSummary || []);
        setMonthlyTax(data.monthlyTax || []);
        setInvoices(data.invoices || []);

        if (isRefresh) {
          toast({
            title: 'Tax Ledger Updated',
            description: 'Tax liabilities recalculated from current invoices.',
          });
        }
      } else {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to fetch tax report');
      }
    } catch (error: any) {
      console.error('Error fetching tax report:', error);
      toast({
        title: 'Tax Sync Notice',
        description: error.message || 'Failed to fetch tax liability figures.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getEffectiveToken, startDate, endDate, toast,currency]);

  useEffect(() => {
    fetchTaxReport();
  }, [fetchTaxReport]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency||'USD',
    }).format(amount || 0);
  };

  const exportToCSV = () => {
    if (!invoices.length) {
      toast({
        title: 'No Data to Export',
        description: 'No tax entries found within the selected date range.',
      });
      return;
    }

    try {
      const headers = ['Currency','Invoice Number', 'Client Name', 'Invoice Date', 'Status', 'Subtotal', 'Tax Rate', 'Tax Amount', 'Total'];
      const rows = invoices.map(inv => [
        currency,
        `"${inv.invoiceNumber}"`,
        `"${inv.clientName.replace(/"/g, '""')}"`,
        `"${inv.date}"`,
        `"${inv.status}"`,
        inv.subtotal,
        `"${inv.taxRate}%"`,
        inv.taxAmount,
        inv.total,
      ]);

      const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\r\n');
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement('a');
      link.setAttribute('href', encodedUri);
      link.setAttribute('download', `SmartInvoice_Tax_Audit_${startDate}_to_${endDate}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({
        title: 'Export Complete',
        description: 'Tax audit report downloaded as CSV.',
      });
    } catch (err: any) {
      toast({
        title: 'Export Error',
        description: err.message || 'Could not export CSV.',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return <TableDirectorySkeleton />;
  }

  return (
    <div className="workspace-page space-y-6 pb-12 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[#d4d4d8] animate-pulse" />
            <span className="text-xs uppercase tracking-widest text-[#d4d4d8] font-bold">Tax Compliance & Filings</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            Tax Center
            <Badge
              variant="outline"
              className="text-xs border-[#d4d4d8]/30 bg-[#d4d4d8]/10 text-[#d4d4d8] font-bold"
            >
              <Calculator className="w-3 h-3 mr-1" />
              Auto-Calculated
            </Badge>
          </h1>
          <p className="text-sm sm:text-base text-[#939ea9]">
            GST/VAT schedules, collected liabilities, taxable breakdowns, and audit trails
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-sm text-white">Currency
            <select aria-label="Tax report currency" value={currency} onChange={event=>setCurrency(event.target.value)} className="h-10 rounded-lg border border-dashboard-border bg-dashboard-surface px-2">
              {currencies.map(code=><option key={code} value={code}>{code}</option>)}
            </select>
          </label>
          <Button
            variant="outline"
            onClick={() => fetchTaxReport(true)}
            disabled={refreshing || loading}
            className="border-dashboard-border bg-dashboard-surface hover:bg-[#222222] text-white rounded-full px-4 h-10 text-xs font-semibold"
          >
            <RotateCw className={`w-3.5 h-3.5 mr-2 text-[#d4d4d8] ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Recalculating...' : 'Sync'}
          </Button>
          <Button
            onClick={exportToCSV}
            className="bg-[#d4d4d8] text-black hover:bg-[#5c67d6] rounded-full px-4 h-10 text-xs font-bold uppercase tracking-wider"
          >
            <Download className="w-3.5 h-3.5 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Date Filter Strip */}
      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-200 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
        <span>
          Informational summary only &mdash; figures shown here are not a filed tax return and do not constitute tax, legal, or accounting advice.
        </span>
      </div>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-xl bg-dashboard-surface border border-dashboard-border text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-[#d4d4d8]" />
          <span className="font-semibold text-white">Period:</span>
          <div className="flex flex-wrap gap-1">
            {(['ytd', '30d', '90d', 'all'] as const).map((preset) => (
              <button
                key={preset}
                onClick={() => handlePresetChange(preset)}
                className={`px-3 py-1 rounded-full uppercase font-bold transition-colors ${
                  datePreset === preset
                    ? 'bg-[#d4d4d8] text-black'
                    : 'bg-dashboard-raised text-[#939ea9] hover:text-white'
                }`}
              >
                {preset === 'ytd' ? 'Year to Date' : preset === '30d' ? 'Last 30D' : preset === '90d' ? 'Last 90D' : 'All Time'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[#939ea9]">From</span>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setDatePreset('all');
              }}
              className="h-8 text-xs text-white bg-dashboard-raised border-dashboard-border rounded-lg w-36"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[#939ea9]">To</span>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setDatePreset('all');
              }}
              className="h-8 text-xs text-white bg-dashboard-raised border-dashboard-border rounded-lg w-36"
            />
          </div>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-dashboard-surface border-dashboard-border rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center text-xs uppercase tracking-wider text-[#939ea9]">
                <DollarSign className="w-4 h-4 mr-1.5 text-[#d4d4d8]" />
                Total Invoiced
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {formatCurrency(summary.totalRevenue)}
              </div>
              <p className="text-xs text-[#939ea9] mt-1">Gross volume for period</p>
            </CardContent>
          </Card>

          <Card className="bg-dashboard-surface border-dashboard-border rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center text-xs uppercase tracking-wider text-[#939ea9]">
                <Calculator className="w-4 h-4 mr-1.5 text-[#f59e0b]" />
                Tax Liability
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {formatCurrency(summary.totalTaxCollected)}
              </div>
              <p className="text-xs text-[#939ea9] mt-1">Total GST/VAT collected</p>
            </CardContent>
          </Card>

          <Card className="bg-dashboard-surface border-dashboard-border rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center text-xs uppercase tracking-wider text-[#939ea9]">
                <TrendingUp className="w-4 h-4 mr-1.5 text-blue-400" />
                Taxable Base
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {formatCurrency(summary.taxableRevenue)}
              </div>
              <p className="text-xs text-[#939ea9] mt-1">Subject to standard rates</p>
            </CardContent>
          </Card>

          <Card className="bg-dashboard-surface border-dashboard-border rounded-lg">
            <CardHeader className="pb-2">
              <CardTitle className="text-white flex items-center text-xs uppercase tracking-wider text-[#939ea9]">
                <FileText className="w-4 h-4 mr-1.5 text-purple-400" />
                Exempt / Zero-Rated
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {formatCurrency(summary.exemptRevenue)}
              </div>
              <p className="text-xs text-[#939ea9] mt-1">0% or non-taxable sales</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tax Rate Breakdown & Monthly Tax Velocity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GST / Tax Rate Tiers */}
        <Card className="bg-dashboard-surface border-dashboard-border rounded-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#d4d4d8]/10 flex items-center justify-center">
                <PieChart className="w-4 h-4 text-[#d4d4d8]" />
              </div>
              <div>
                <CardTitle className="text-white text-lg">Tax Rate Tiers</CardTitle>
                <CardDescription className="text-xs text-[#939ea9]">
                  Segregated taxable value and tax collected by tax rate percentage
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {gstSummary.length === 0 ? (
              <div className="text-center py-8">
                <Percent className="w-8 h-8 text-[#939ea9] mx-auto mb-2 opacity-50" />
                <p className="text-xs text-[#939ea9]">No active tax rate tiers in this period.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {gstSummary.map((item, index) => (
                  <div
                    key={index}
                    className="p-4 rounded-xl bg-dashboard-raised border border-white/5 space-y-2 hover:border-dashboard-border transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{item.rate}</span>
                      <Badge className="bg-[#d4d4d8]/10 text-[#d4d4d8] border-transparent text-xs font-bold">
                        {item.taxType}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="text-[#939ea9]">Taxable Base:</span>
                        <span className="font-mono text-white">{formatCurrency(item.taxableAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#939ea9]">Tax Collected:</span>
                        <span className="font-mono font-bold text-[#d4d4d8]">{formatCurrency(item.taxAmount)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Monthly Tax Collected Trend */}
        <Card className="bg-dashboard-surface border-dashboard-border rounded-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-yellow-400" />
              </div>
              <div>
                <CardTitle className="text-white text-lg">Monthly Tax Inflows</CardTitle>
                <CardDescription className="text-xs text-[#939ea9]">
                  Monthly collected GST/VAT liability trail
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {monthlyTax.length === 0 ? (
              <div className="text-center py-8">
                <BarChart3 className="w-8 h-8 text-[#939ea9] mx-auto mb-2 opacity-50" />
                <p className="text-xs text-[#939ea9]">Monthly tax collection data will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {monthlyTax.slice(-6).map((item, index) => {
                  const maxTax = Math.max(...monthlyTax.map(m => m.tax), 1);
                  const width = (item.tax / maxTax) * 100;
                  return (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-white font-semibold">{item.month}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-[#939ea9]">Base: {formatCurrency(item.revenue)}</span>
                          <span className="font-mono font-bold text-yellow-400">{formatCurrency(item.tax)}</span>
                        </div>
                      </div>
                      <div className="w-full bg-[#2e3338] rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-yellow-400 h-2 rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(width, 2)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Invoice Tax Audit Ledger */}
      <Card className="bg-dashboard-surface border-dashboard-border rounded-lg overflow-hidden">
        <CardHeader className="border-b border-white/5 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#d4d4d8]/10 flex items-center justify-center">
                <Receipt className="w-4 h-4 text-[#d4d4d8]" />
              </div>
              <div>
                <CardTitle className="text-white text-lg">Tax Audit Ledger</CardTitle>
                <CardDescription className="text-xs text-[#939ea9]">
                  Invoice-by-invoice tax computation and audit trail for filing verification
                </CardDescription>
              </div>
            </div>
            <span className="text-xs text-[#939ea9]">
              {invoices.length} {invoices.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Calculator className="w-10 h-10 mb-3 text-[#939ea9] opacity-40" />
              <p className="text-sm font-bold text-white">No Tax Records Found</p>
              <p className="text-xs text-[#939ea9] mt-1 max-w-sm">
                Invoices with tax rates will automatically populate this audit ledger once created and sent.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#212121] border-b border-dashboard-border text-xs font-bold text-[#939ea9] uppercase tracking-wider">
                    <th className="text-left p-4">Invoice</th>
                    <th className="text-left p-4">Client</th>
                    <th className="text-left p-4">Date</th>
                    <th className="text-left p-4">Status</th>
                    <th className="text-right p-4">Subtotal</th>
                    <th className="text-right p-4">Rate</th>
                    <th className="text-right p-4">Tax Amount</th>
                    <th className="text-right p-4">Gross Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-sm">
                  {invoices.map((inv, index) => (
                    <tr key={index} className="hover:bg-white/5 transition-colors">
                      <td className="p-4 font-mono font-semibold text-white">{inv.invoiceNumber}</td>
                      <td className="p-4 text-white">{inv.clientName}</td>
                      <td className="p-4 text-[#939ea9] font-mono text-xs">
                        {inv.date ? format(new Date(inv.date), 'MMM dd, yyyy') : 'N/A'}
                      </td>
                      <td className="p-4">
                        <Badge
                          variant="outline"
                          className="text-xs uppercase"
                          style={{
                            background: inv.status === 'paid' ? 'rgba(212,212,216,0.15)' : 'rgba(59,130,246,0.15)',
                            color: inv.status === 'paid' ? '#d4d4d8' : '#3b82f6',
                            border: `1px solid ${inv.status === 'paid' ? 'rgba(212,212,216,0.3)' : 'rgba(59,130,246,0.3)'}`,
                          }}
                        >
                          {inv.status}
                        </Badge>
                      </td>
                      <td className="p-4 font-mono text-white text-right">{formatCurrency(inv.subtotal)}</td>
                      <td className="p-4 font-mono text-[#939ea9] text-right">{inv.taxRate}%</td>
                      <td className="p-4 font-mono font-bold text-[#d4d4d8] text-right">{formatCurrency(inv.taxAmount)}</td>
                      <td className="p-4 font-mono font-bold text-white text-right">{formatCurrency(inv.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
