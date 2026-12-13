'use client';
import { RuneyExpenseDialog } from '../components/RuneyExpenseDialog';
import RuneyPageOverview from '../components/RuneyPageOverview';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Receipt, Plus, Sparkles, Search, Filter, Calendar, DollarSign, Tag, TrendingUp, TrendingDown, ChartPie as PieChartIcon, CreditCard as Edit, Trash2, Recycle, X, Loader as Loader2, Upload, RotateCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { AiExpenseDropzone } from '@/components/ai/expenses/AiExpenseDropzone';
import { AiExpenseReview, ExpenseItem } from '@/components/ai/expenses/AiExpenseReview';

interface Expense {
  id: string;
  description: string;
  amount: number;
  currency: string;
  category: string;
  subcategory?: string;
  date: string;
  vendor?: string;
  notes?: string;
  isRecurring: boolean;
  recurringFrequency?: string;
  tags?: string[];
  aiCategorized: boolean;
  createdAt: string;
}

interface ExpenseSummary {
  total: number;
  count: number;
  categoryBreakdown: { [key: string]: number };
}

const CATEGORIES = [
  'Travel',
  'Food',
  'Office',
  'Equipment',
  'Software',
  'Marketing',
  'Professional',
  'Utilities',
  'Entertainment',
  'Healthcare',
  'Education',
  'Contractors',
  'Other',
];

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'AUD', 'CAD'];

export default function ExpensesPage() {
  const { toast } = useToast();
  const { session } = useAuth();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [saving, setSaving] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedExpenses, setScannedExpenses] = useState<ExpenseItem[]>([]);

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

  const handleFilesSelected = async (files: File[]) => {
    const token = getEffectiveToken();
    if (!token) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to scan receipts.',
        variant: 'destructive',
      });
      return;
    }
    setIsScanning(true);
    
    const newScanned: ExpenseItem[] = [];
    
    for (const file of files) {
      try {
        const formData = new FormData();
        formData.append('file', file);
        
        const response = await fetch('/api/expenses/scan', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        });
        
        const resData = await response.json().catch(() => ({}));
        if (response.ok) {
          newScanned.push(resData);
        } else {
          throw new Error(resData?.details || resData?.error || 'Failed to scan file');
        }
      } catch (error: any) {
        console.error('File scan error:', error);
        toast({
          title: 'Scanning Error',
          description: error?.message || `Could not parse receipt ${file.name}`,
          variant: 'destructive',
        });
      }
    }
    
    if (newScanned.length > 0) {
      setScannedExpenses(prev => [...prev, ...newScanned]);
      toast({
        title: 'Receipts Scanned',
        description: `Successfully parsed ${newScanned.length} receipt(s)`,
      });
    }
    
    setIsScanning(false);
  };

  const handleApproveScanned = async (id: string, correctedData?: Partial<ExpenseItem>) => {
    const expense = scannedExpenses.find(e => e.id === id);
    if (!expense) return;

    const token = getEffectiveToken();
    if (!token) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to approve expenses.',
        variant: 'destructive',
      });
      return;
    }

    const dataToSave = {
      ...expense,
      ...correctedData
    };

    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          description: dataToSave.merchant,
          amount: (Number(dataToSave.amount) || 0).toString(),
          currency: dataToSave.currency || 'USD',
          category: dataToSave.category,
          date: dataToSave.date,
          vendor: dataToSave.merchant,
          notes: `Receipt uploaded: ${dataToSave.fileName}`,
          aiCategorized: true
        }),
      });

      const resBody = await response.json().catch(() => ({}));
      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Expense approved and saved',
        });
        setScannedExpenses(prev => prev.filter(e => e.id !== id));
        fetchExpenses();
      } else {
        throw new Error(resBody?.error || 'Failed to save approved expense');
      }
    } catch (error) {
      console.error('Approve scan error:', error);
      toast({
        title: 'Error',
        description: 'Failed to save expense',
        variant: 'destructive',
      });
    }
  };

  const handleRejectScanned = (id: string) => {
    setScannedExpenses(prev => prev.filter(e => e.id !== id));
    toast({
      title: 'Discarded',
      description: 'Receipt suggestion discarded',
    });
  };

  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    currency: 'USD',
    category: '',
    date: new Date().toISOString().split('T')[0],
    vendor: '',
    notes: '',
    isRecurring: false,
    recurringFrequency: '',
  });

  const fetchExpenses = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const token = getEffectiveToken();
      let url = '/api/expenses';
      if (selectedCategory && selectedCategory !== 'all') {
        url += `?category=${selectedCategory}`;
      }

      const headers: Record<string, string> = {
        'Cache-Control': 'no-cache',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setExpenses(data.expenses || []);
        setSummary(data.summary || null);
        if (isRefresh) {
          toast({
            title: 'Expenses Refreshed',
            description: 'Latest expenses loaded from database.',
          });
        }
      } else {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to fetch expenses');
      }
    } catch (error: any) {
      console.error('Error fetching expenses:', error);
      toast({
        title: 'Data Notice',
        description: error.message || 'Failed to fetch expenses',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getEffectiveToken, selectedCategory, toast]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleAddExpense = async () => {
    const token = getEffectiveToken();
    if (!token) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to add expenses.',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.description || !formData.amount || !formData.date) {
      toast({
        title: 'Validation Error',
        description: 'Description, amount, and date are required',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        const data = await response.json();
        toast({
          title: 'Success',
          description: data.message,
        });
        setIsAddDialogOpen(false);
        resetForm();
        fetchExpenses();
      } else {
        throw new Error('Failed to add expense');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add expense',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEditExpense = async () => {
    const token = getEffectiveToken();
    if (!token || !editingExpense) return;

    setSaving(true);
    try {
      const response = await fetch('/api/expenses', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: editingExpense.id,
          ...formData,
        }),
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Expense updated successfully',
        });
        setIsEditDialogOpen(false);
        setEditingExpense(null);
        resetForm();
        fetchExpenses();
      } else {
        throw new Error('Failed to update expense');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update expense',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    const token = getEffectiveToken();
    if (!token) return;

    if (!confirm('Are you sure you want to delete this expense?')) return;

    try {
      const response = await fetch(`/api/expenses?id=${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Expense deleted',
        });
        fetchExpenses();
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete expense',
        variant: 'destructive',
      });
    }
  };

  const openEditDialog = (expense: Expense) => {
    setEditingExpense(expense);
    setFormData({
      description: expense.description,
      amount: expense.amount.toString(),
      currency: expense.currency,
      category: expense.category,
      date: expense.date,
      vendor: expense.vendor || '',
      notes: expense.notes || '',
      isRecurring: expense.isRecurring,
      recurringFrequency: expense.recurringFrequency || '',
    });
    setIsEditDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      description: '',
      amount: '',
      currency: 'USD',
      category: '',
      date: new Date().toISOString().split('T')[0],
      vendor: '',
      notes: '',
      isRecurring: false,
      recurringFrequency: '',
    });
  };

  const getCategoryColor = (category: string) => {
    const colors: { [key: string]: string } = {
      Travel: '#3b82f6',
      Food: '#f59e0b',
      Office: '#8b5cf6',
      Equipment: '#ec4899',
      Software: '#06b6d4',
      Marketing: '#f97316',
      Professional: '#64748b',
      Utilities: '#14b8a6',
      Entertainment: '#a855f7',
      Healthcare: '#ef4444',
      Education: '#22c55e',
      Contractors: '#6366f1',
      Other: '#6b7280',
    };
    return colors[category] || colors.Other;
  };

  const filteredExpenses = expenses.filter(exp =>
    exp.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    exp.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (exp.vendor && exp.vendor.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4" style={{ color: '#d4d4d8' }} />
          <p style={{ color: '#939ea9' }}>Loading expenses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="workspace-page space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-white flex items-center gap-3">
            Expenses
            <Badge
              variant="outline"
              className="text-xs"
              style={{ background: 'rgba(212,212,216,0.15)', color: '#d4d4d8', border: '1px solid rgba(212,212,216,0.3)' }}
            >
              <Sparkles className="w-3 h-3 mr-1" />
              AI Powered
            </Badge>
          </h1>
          <p className="text-base" style={{ color: '#939ea9' }}>
            Track spending, vendors and categories across your business.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={() => fetchExpenses(true)}
            disabled={refreshing}
            className="border-dashboard-border hover:bg-white/5 text-white"
            style={{ borderRadius: '9999px' }}
          >
            <RotateCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin text-[#d4d4d8]' : ''}`} />
            {refreshing ? 'Syncing...' : 'Sync'}
          </Button>

          <button onClick={()=>{resetForm();setIsAddDialogOpen(true);}} className="runey-primary"><Plus className="h-4 w-4"/>Add</button><RuneyExpenseDialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen} value={formData} onChange={setFormData} onSave={handleAddExpense} busy={saving} categories={CATEGORIES}/>
        </div>
      </div>

      <RuneyPageOverview kind="expenses" records={expenses} />

      <details className="rounded-2xl border border-white/5 bg-[#151515] p-4"><summary className="cursor-pointer text-xs text-zinc-500">Receipt tools</summary>{/* AI Receipt Scanning Area */}
      <Card style={{ background: '#1c1c1f', border: '1px solid #3b424a', borderRadius: '8px' }} className="p-6">
        <h2 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
          <Sparkles className="w-5 h-5" style={{ color: '#d4d4d8' }} />
          AI Receipt Scanner
        </h2>
        <p className="text-sm mb-4" style={{ color: '#939ea9' }}>
          Upload PDF or images of receipts, and Gemini will automatically extract description, amount, date, and category.
        </p>
        <AiExpenseDropzone onFilesSelected={handleFilesSelected} isScanning={isScanning} />
        
        {scannedExpenses.length > 0 && (
          <div className="mt-6 pt-6 border-t border-[#3b424a] space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Scanned Receipts (Pending Approval)
            </h3>
            <AiExpenseReview
              expenses={scannedExpenses}
              onApprove={handleApproveScanned}
              onReject={handleRejectScanned}
            />
          </div>
        )}
      </Card>

      </details>{/* Category Breakdown */}
      {summary && Object.keys(summary.categoryBreakdown).length > 0 && (
        <Card style={{ background: '#1c1c1f', border: '1px solid #3b424a', borderRadius: '8px' }}>
          <CardHeader>
            <CardTitle className="text-white flex items-center text-sm font-bold">
              <PieChartIcon className="w-4 h-4 mr-2" style={{ color: '#d4d4d8' }} />
              Spending by Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(summary.categoryBreakdown)
                .sort((a, b) => b[1] - a[1])
                .map(([category, amount]) => (
                  <div
                    key={category}
                    className="p-3 rounded-lg"
                    style={{ background: '#1f2024', borderLeft: `3px solid ${getCategoryColor(category)}` }}
                  >
                    <p className="text-xs font-bold" style={{ color: '#939ea9' }}>{category}</p>
                    <p className="text-lg font-bold text-white">{formatCurrency(amount)}</p>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#939ea9' }} />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 pl-10 text-white"
            style={{ background: '#1c1c1f', border: '1px solid #3b424a', borderRadius: '8px' }}
            placeholder="Search expenses..."
          />
        </div>
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="h-10 w-full min-w-0 px-3 text-white sm:w-auto sm:min-w-[180px]"
          style={{ background: '#1c1c1f', border: '1px solid #3b424a', borderRadius: '8px' }}
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Expenses List */}
      <Card style={{ background: '#1c1c1f', border: '1px solid #3b424a', borderRadius: '8px' }}>
        <CardContent className="p-0">
          {filteredExpenses.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Receipt className="w-12 h-12 mb-4" style={{ color: '#3b424a' }} />
              <p className="text-lg font-bold text-white">No expenses yet</p>
              <p className="text-sm" style={{ color: '#939ea9' }}>
                Add your first expense to start tracking
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: '#3b424a' }}>
              {filteredExpenses.map((expense) => (
                <div
                  key={expense.id}
                  className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center"
                      style={{ background: `${getCategoryColor(expense.category)}20` }}
                    >
                      <Receipt className="w-5 h-5" style={{ color: getCategoryColor(expense.category) }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-white">{expense.description}</p>
                        {expense.aiCategorized && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0"
                            style={{ background: 'rgba(212,212,216,0.15)', color: '#d4d4d8', border: '1px solid rgba(212,212,216,0.3)' }}
                          >
                            <Sparkles className="w-3 h-3 mr-0.5" />
                            AI
                          </Badge>
                        )}
                        {expense.isRecurring && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0"
                            style={{ background: 'rgba(59,130,246,0.15)', color: '#3b82f6', border: '1px solid rgba(59,130,246,0.3)' }}
                          >
                            <Recycle className="w-3 h-3 mr-0.5" />
                            {expense.recurringFrequency}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge
                          variant="outline"
                          className="text-xs"
                          style={{
                            background: `${getCategoryColor(expense.category)}15`,
                            color: getCategoryColor(expense.category),
                            border: `1px solid ${getCategoryColor(expense.category)}30`
                          }}
                        >
                          {expense.category}
                          {expense.subcategory && ` / ${expense.subcategory}`}
                        </Badge>
                        <span className="text-xs" style={{ color: '#939ea9' }}>
                          {format(new Date(expense.date), 'MMM dd, yyyy')}
                        </span>
                        {expense.vendor && (
                          <span className="text-xs" style={{ color: '#939ea9' }}>
                            - {expense.vendor}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-bold text-white">{formatCurrency(expense.amount, expense.currency)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(expense)}
                        style={{ color: '#939ea9' }}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteExpense(expense.id)}
                        style={{ color: '#ef4444' }}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md" style={{ background: '#1c1c1f', border: '1px solid #3b424a' }}>
          <DialogHeader>
            <DialogTitle className="text-white">Edit Expense</DialogTitle>
            <DialogDescription style={{ color: '#939ea9' }}>
              Update expense details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Description</Label>
              <Input
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="h-12 text-white"
                style={{ background: '#1f2024', border: '1px solid #3b424a', borderRadius: '8px' }}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Amount</Label>
                <Input
                  type="number"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="h-12 text-white"
                  style={{ background: '#1f2024', border: '1px solid #3b424a', borderRadius: '8px' }}
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Category</Label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full h-12 px-3 text-white"
                  style={{ background: '#1f2024', border: '1px solid #3b424a', borderRadius: '8px' }}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Date</Label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="h-12 text-white"
                style={{ background: '#1f2024', border: '1px solid #3b424a', borderRadius: '8px' }}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Vendor</Label>
              <Input
                value={formData.vendor}
                onChange={(e) => setFormData({ ...formData, vendor: e.target.value })}
                className="h-12 text-white"
                style={{ background: '#1f2024', border: '1px solid #3b424a', borderRadius: '8px' }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setIsEditDialogOpen(false)}
              style={{ color: '#939ea9' }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleEditExpense}
              disabled={saving}
              className="font-bold text-sm"
              style={{ background: '#d4d4d8', color: '#000', borderRadius: '9999px' }}
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Changes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
