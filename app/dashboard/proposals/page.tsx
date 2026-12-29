'use client';
import {CardGridSkeleton} from '@/components/ui/dashboard-skeletons';
import {useQuickCreate} from '@/hooks/use-quick-create';
import {calculateProposalFinancials} from '@/lib/proposal-financials';
import RuneyPageOverview from '../components/RuneyPageOverview';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
import {
  FileText,
  Plus,
  Sparkles,
  Search,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Trash2,
  Send,
  RotateCw,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

interface ProposalItem {
  id?: string;
  description: string;
  quantity: number;
  rate: number;
  amount?: number;
}

interface Proposal {
  id: string;
  proposalNum: string;
  proposalNumber?: string;
  clientId?: string;
  clientName: string;
  clientEmail: string;
  clientCompany?: string;
  clientAddress?: string;
  title: string;
  description?: string;
  items: ProposalItem[];
  subtotal?: number;
  discountAmount?: number;
  taxAmount?: number;
  amount: number;
  taxRate?: number;
  discountRate?: number;
  currency?: string;
  status: 'draft' | 'sent' | 'viewed' | 'accepted' | 'declined' | 'expired';
  date: string;
  validUntil: string;
  validUntilDays?: number;
  validDays?: number;
  scope?: string;
  terms?: string;
  notes?: string;
  aiSummary?: string;
  aiSuggestions?: string[];
  acceptedAt?: string;
  viewedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ProposalSummary {
  total: number;
  count: number;
  accepted: number;
  pending: number;
  winRate: string;
}

export default function ProposalsPage() {
  const { toast } = useToast();
  const { session } = useAuth();
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [summary, setSummary] = useState<ProposalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  useQuickCreate('/dashboard/proposals',()=>{resetForm();setIsAddDialogOpen(true);});
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    clientName: '',
    clientEmail: '',
    clientCompany: '',
    title: '',
    description: '',
    items: [{ description: '', quantity: 1, rate: 0 }],
    taxRate: 0,
    discountRate: 0,
    currency: 'USD',
    validDays: 30,
    terms: '',
    notes: '',
    generateAI: true,
  });

  const getEffectiveToken = useCallback(() => {
    if (session?.access_token) return session.access_token;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth-token') || localStorage.getItem('token') || '';
    }
    return '';
  }, [session?.access_token]);

  const fetchProposals = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const token = getEffectiveToken();
      let url = '/api/proposals';
      if (selectedStatus && selectedStatus !== 'all') {
        url += `?status=${selectedStatus}`;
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
        const proposalList: Proposal[] = Array.isArray(data) ? data : (data.proposals || []);
        setProposals(proposalList);

        if (data.summary) {
          setSummary(data.summary);
        } else {
          const total = proposalList.reduce((sum, p) => sum + (p.amount || 0), 0);
          const count = proposalList.length;
          const accepted = proposalList.filter(p => p.status === 'accepted').length;
          const pending = proposalList.filter(p => ['draft', 'sent', 'viewed'].includes(p.status)).length;
          const winRate = count > 0 ? Math.round((accepted / count) * 100).toString() : '0';
          setSummary({ total, count, accepted, pending, winRate });
        }

        if (isRefresh) {
          toast({
            title: 'Proposals Synced',
            description: 'Latest proposals loaded from database.',
          });
        }
      } else {
        throw new Error('Failed to fetch proposals');
      }
    } catch (error) {
      console.error('Error fetching proposals:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch proposals',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getEffectiveToken, selectedStatus, toast]);

  useEffect(() => {
    fetchProposals();
  }, [fetchProposals]);

  const handleAddProposal = async () => {
    if (!formData.clientName || !formData.clientEmail || !formData.title) {
      toast({
        title: 'Validation Error',
        description: 'Client name, email, and title are required',
        variant: 'destructive',
      });
      return;
    }

    if (formData.items.length === 0 || !formData.items[0].description) {
      toast({
        title: 'Validation Error',
        description: 'At least one item with description is required',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/proposals', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Proposal created successfully',
        });
        setIsAddDialogOpen(false);
        resetForm();
        fetchProposals();
      } else {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create proposal');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to create proposal',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(status === 'sent' ? `/api/proposals/${encodeURIComponent(id)}/send` : '/api/proposals', {
        method: status === 'sent' ? 'POST' : 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({ id, status }),
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: `Proposal marked as ${status}`,
        });
        fetchProposals();
      } else {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || 'Failed to update proposal');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to update proposal',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteProposal = async (id: string) => {
    if (!confirm('Are you sure you want to delete this proposal? This action cannot be undone.')) return;

    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/proposals?id=${id}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        toast({
          title: 'Success',
          description: 'Proposal deleted',
        });
        fetchProposals();
      } else {
        throw new Error('Failed to delete proposal');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to delete proposal',
        variant: 'destructive',
      });
    }
  };

  const resetForm = () => {
    setFormData({
      clientName: '',
      clientEmail: '',
      clientCompany: '',
      title: '',
      description: '',
      items: [{ description: '', quantity: 1, rate: 0 }],
      taxRate: 0,
      discountRate: 0,
      currency: 'USD',
      validDays: 30,
      terms: '',
      notes: '',
      generateAI: true,
    });
  };

  const addItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { description: '', quantity: 1, rate: 0 }],
    });
  };

  const removeItem = (index: number) => {
    if (formData.items.length > 1) {
      const newItems = formData.items.filter((_, i) => i !== index);
      setFormData({ ...formData, items: newItems });
    }
  };

  const updateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const calculateTotal = () => {
    try{return calculateProposalFinancials(formData.items,formData).financials.amount;}catch{return 0;}
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted': return '#d4d4d8';
      case 'declined': return '#ef4444';
      case 'sent': return '#3b82f6';
      case 'viewed': return '#f59e0b';
      case 'expired': return '#6b7280';
      default: return '#939ea9';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'accepted': return CheckCircle;
      case 'declined': return XCircle;
      case 'sent': return Send;
      case 'viewed': return Eye;
      case 'expired': return Clock;
      default: return FileText;
    }
  };

  const filteredProposals = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return proposals;
    return proposals.filter(p => {
      const num = p.proposalNum || p.proposalNumber || '';
      const title = p.title || '';
      const client = p.clientName || '';
      return title.toLowerCase().includes(query) ||
        client.toLowerCase().includes(query) ||
        num.toLowerCase().includes(query);
    });
  }, [proposals, searchQuery]);

  const formatCurrency = (amount: number, currency: string = 'USD') => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency || 'USD',
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString()}`;
    }
  };

  if (loading) {
    return <CardGridSkeleton />;
  }

  return (
    <div className="workspace-page reference-proposals space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-tight text-white flex items-center gap-3">
            Proposals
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
            Track proposed value, acceptance and pipeline.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span id="overview-controls-proposals"/>
          <Button
            variant="outline"
            onClick={() => fetchProposals(true)}
            disabled={refreshing}
            className="reference-secondary border-dashboard-border hover:bg-white/5 text-white"
            style={{ borderRadius: '9999px' }}
          >
            <RotateCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin text-[#d4d4d8]' : ''}`} />
            {refreshing ? 'Syncing...' : 'Sync'}
          </Button>

          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button
                className="font-bold text-sm"
                style={{
                  background: '#d4d4d8',
                  color: '#000',
                  borderRadius: '9999px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.4px',
                }}
                onClick={() => resetForm()}
              >
                <Plus className="w-4 h-4 mr-2" />
                New Proposal
              </Button>
            </DialogTrigger>

            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" style={{ background: '#262626', border: '1px solid #3b424a' }}>
              <DialogHeader>
                <DialogTitle className="text-white">Create Proposal</DialogTitle>
                <DialogDescription style={{ color: '#939ea9' }}>
                  Fill in client and scope details. AI will automatically generate summary and recommendations.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Client Name *</Label>
                    <Input
                      aria-label="Client name" value={formData.clientName}
                      onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
                      className="h-12 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                      placeholder="Client name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Client Email *</Label>
                    <Input
                      type="email"
                      aria-label="Client email" value={formData.clientEmail}
                      onChange={(e) => setFormData({ ...formData, clientEmail: e.target.value })}
                      className="h-12 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                      placeholder="client@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Proposal Title *</Label>
                  <Input
                    aria-label="Proposal title" value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="h-12 text-white"
                    style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    placeholder="e.g., Website Redesign Project"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Client Company</Label>
                  <Input
                    aria-label="Client company" value={formData.clientCompany}
                    onChange={(e) => setFormData({ ...formData, clientCompany: e.target.value })}
                    className="h-12 text-white"
                    style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    placeholder="e.g., Acme Corp"
                  />
                </div>

                {/* Items */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Deliverables / Line Items *</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={addItem}
                      className="text-xs"
                      style={{ color: '#d4d4d8' }}
                    >
                      <Plus className="w-3 h-3 mr-1" /> Add Item
                    </Button>
                  </div>
                  {formData.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-12 gap-2 items-center rounded-xl border border-white/10 p-3 sm:rounded-none sm:border-0 sm:p-0">
                      <div className="col-span-12 sm:col-span-6">
                        <Input
                          placeholder="Item description"
                          aria-label={`Item ${index + 1} description`}
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                          className="h-10 text-white"
                          style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                        />
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <Input
                          type="number"
                          placeholder="Qty"
                          aria-label={`Item ${index + 1} quantity`}
                          value={item.quantity}
                          onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                          className="h-10 text-white"
                          style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                        />
                      </div>
                      <div className="col-span-6 sm:col-span-3">
                        <Input
                          type="number"
                          placeholder="Rate"
                          aria-label={`Item ${index + 1} rate`}
                          value={item.rate}
                          onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value) || 0)}
                          className="h-10 text-white"
                          style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 flex justify-center">
                        {formData.items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(index)}
                            aria-label={`Remove item ${index + 1}`}
                            className="text-red-400 hover:text-red-300 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Validity (Days)</Label>
                    <Input
                      type="number"
                      aria-label="Validity days" value={formData.validDays}
                      onChange={(e) => setFormData({ ...formData, validDays: parseInt(e.target.value) || 30 })}
                      className="h-12 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Tax Rate (%)</Label>
                    <Input
                      type="number"
                      aria-label="Tax rate percentage" value={formData.taxRate}
                      onChange={(e) => setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })}
                      className="h-12 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Discount (%)</Label>
                    <Input
                      type="number"
                      aria-label="Discount percentage" value={formData.discountRate}
                      onChange={(e) => setFormData({ ...formData, discountRate: parseFloat(e.target.value) || 0 })}
                      className="h-12 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    />
                  </div>
                </div>

                {/* Total Preview */}
                <div className="p-3 rounded-lg flex justify-between items-center" style={{ background: '#303030', border: '1px solid #3b424a' }}>
                  <span className="text-sm font-bold text-white">Estimated Total:</span>
                  <span className="text-lg font-bold" style={{ color: '#d4d4d8' }}>
                    {formatCurrency(calculateTotal(), formData.currency)}
                  </span>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Terms & Conditions</Label>
                  <Textarea
                    value={formData.terms}
                    onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                    className="text-white"
                    style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    rows={2}
                    placeholder="Payment terms, revisions policy, milestones..."
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-bold" style={{ color: '#939ea9' }}>Notes</Label>
                  <Textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="text-white"
                    style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    rows={2}
                    placeholder="Internal notes or special instructions..."
                  />
                </div>
              </div>

              <DialogFooter>
                <Button
                  variant="ghost"
                  onClick={() => setIsAddDialogOpen(false)}
                  style={{ color: '#939ea9' }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddProposal}
                  disabled={saving}
                  className="font-bold text-sm"
                  style={{ background: '#d4d4d8', color: '#000', borderRadius: '9999px' }}
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create Proposal'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <RuneyPageOverview kind="proposals" records={proposals} />

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5" style={{ color: '#939ea9' }} />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 pl-10 text-white"
            style={{ background: '#262626', border: '1px solid #3b424a', borderRadius: '8px' }}
            placeholder="Search proposals by title, client, or number..."
          />
        </div>
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="h-10 w-full min-w-0 px-3 text-white sm:w-auto sm:min-w-[180px]"
          style={{ background: '#262626', border: '1px solid #3b424a', borderRadius: '8px' }}
        >
          <option value="all">All Statuses</option>
          <option value="draft">Draft</option>
          <option value="sent">Sent</option>
          <option value="viewed">Viewed</option>
          <option value="accepted">Accepted</option>
          <option value="declined">Declined</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {/* Proposals List */}
      <Card style={{ background: '#262626', border: '1px solid #3b424a', borderRadius: '8px' }}>
        <CardContent className="p-0">
          {filteredProposals.length === 0 ? (
            <div className="runey-empty">
              <span className="runey-empty-icon"><FileText/></span>
              <h2>{proposals.length ? 'No matching proposals' : 'No proposals yet'}</h2>
              <p className="text-sm" style={{ color: '#939ea9' }}>
                {searchQuery || selectedStatus !== 'all'
                  ? 'No proposals match your current filters.'
                  : 'Create your first proposal to start winning more business.'}
              </p>
              {!proposals.length && <button onClick={()=>setIsAddDialogOpen(true)} className="runey-primary"><Plus className="h-4 w-4"/>Create Proposal</button>}
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: '#3b424a' }}>
              {filteredProposals.map((proposal) => {
                const StatusIcon = getStatusIcon(proposal.status);
                const statusColor = getStatusColor(proposal.status);
                const isExpired = proposal.validUntil && new Date(proposal.validUntil) < new Date() && proposal.status === 'sent';

                const validUntilLabel = (() => {
                  try {
                    if (!proposal.validUntil) return null;
                    const d = new Date(proposal.validUntil);
                    if (isNaN(d.getTime())) return null;
                    return `Valid until ${format(d, 'MMM dd')}`;
                  } catch {
                    return null;
                  }
                })();

                return (
                  <div
                    key={proposal.id}
                    className="p-4 hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center"
                          style={{ background: `${statusColor}20` }}
                        >
                          <StatusIcon className="w-5 h-5" style={{ color: statusColor }} />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-white">{proposal.title}</p>
                            {proposal.aiSummary && (
                              <Badge
                                variant="outline"
                                className="text-[10px] px-1.5"
                                style={{ background: 'rgba(212,212,216,0.15)', color: '#d4d4d8', border: '1px solid rgba(212,212,216,0.3)' }}
                              >
                                <Sparkles className="w-3 h-3 mr-0.5" />
                                AI
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge
                              variant="outline"
                              className="text-xs"
                              style={{
                                background: `${statusColor}15`,
                                color: statusColor,
                                border: `1px solid ${statusColor}30`
                              }}
                            >
                              {proposal.status.charAt(0).toUpperCase() + proposal.status.slice(1)}
                            </Badge>
                            <span className="text-xs" style={{ color: '#939ea9' }}>
                              {proposal.proposalNum || proposal.proposalNumber || 'PROP'}
                            </span>
                            <span className="text-xs" style={{ color: '#939ea9' }}>
                              for {proposal.clientName}
                            </span>
                            {proposal.acceptedAt && <span className="text-xs text-zinc-400">Client accepted {new Date(proposal.acceptedAt).toLocaleString()}</span>}
                            {isExpired && (
                              <Badge
                                variant="outline"
                                className="text-xs"
                                style={{ background: 'rgba(239,68,68,0.15)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }}
                              >
                                <AlertCircle className="w-3 h-3 mr-1" />
                                Expired
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-lg font-bold text-white">{formatCurrency(proposal.amount, proposal.currency)}</p>
                          {validUntilLabel && (
                            <p className="text-xs" style={{ color: '#939ea9' }}>
                              {validUntilLabel}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {proposal.status === 'draft' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleStatusChange(proposal.id, 'sent')}
                              title="Send proposal"
                              style={{ color: '#3b82f6' }}
                            >
                              <Send className="w-4 h-4" />
                            </Button>
                          )}
                          {proposal.status === 'sent' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleStatusChange(proposal.id, 'accepted')}
                                title="Mark as accepted"
                                style={{ color: '#d4d4d8' }}
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleStatusChange(proposal.id, 'declined')}
                                title="Mark as declined"
                                style={{ color: '#ef4444' }}
                              >
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteProposal(proposal.id)}
                            style={{ color: '#939ea9' }}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    {proposal.aiSummary && (
                      <div
                        className="mt-3 p-3 rounded-lg text-sm"
                        style={{ background: 'rgba(212,212,216,0.05)', border: '1px solid rgba(212,212,216,0.15)' }}
                      >
                        <p style={{ color: '#939ea9' }}>{proposal.aiSummary}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
