'use client';
import {CardGridSkeleton} from '@/components/ui/dashboard-skeletons';
import {ResourceWorkspace} from '../components/ResourceSidebar';
import {CustomerDirectory} from '../components/CustomerDirectory';
import RuneyPageOverview from '../components/RuneyPageOverview';
import CustomerContacts from '../components/CustomerContacts';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  Users,
  Search,
  Mail,
  MapPin,
  FileText,
  DollarSign,
  Plus,
  Edit,
  Trash2,
  Download,
  Building,
  CreditCard,
  RotateCw,
  Loader2,
  X,
  CheckCircle,
  TrendingUp,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import {useQuickCreate} from '@/hooks/use-quick-create';
import { Client } from '@/lib/types';

const currencies = [
  { value: 'USD', label: 'USD - US Dollar ($)' },
  { value: 'EUR', label: 'EUR - Euro (€)' },
  { value: 'GBP', label: 'GBP - British Pound (£)' },
  { value: 'INR', label: 'INR - Indian Rupee (₹)' },
  { value: 'CAD', label: 'CAD - Canadian Dollar ($)' },
  { value: 'AUD', label: 'AUD - Australian Dollar ($)' },
  { value: 'JPY', label: 'JPY - Japanese Yen (¥)' },
];

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  useQuickCreate('/dashboard/clients',()=>openDialog());
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const { toast } = useToast();
  const { session } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    address: '',
    gstNumber: '',
    currency: 'USD',
  });

  const getEffectiveToken = useCallback(() => {
    if (session?.access_token) return session.access_token;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth-token') || localStorage.getItem('token') || '';
    }
    return '';
  }, [session?.access_token]);

  const fetchClients = useCallback(async (isRefresh = false) => {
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

      const response = await fetch('/api/clients', {
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        setClients(Array.isArray(data) ? data : []);
        if (isRefresh) {
          toast({
            title: 'Clients Synced',
            description: 'Latest client directory loaded from database.',
          });
        }
      } else {
        throw new Error('Failed to fetch clients');
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      toast({
        title: 'Error',
        description: 'Failed to fetch clients from database.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [getEffectiveToken, toast]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  const filteredClients = useMemo(() => {
    if (!searchTerm.trim()) return clients;
    const term = searchTerm.toLowerCase();
    return clients.filter(
      client =>
        client.name.toLowerCase().includes(term) ||
        client.email.toLowerCase().includes(term) ||
        (client.company && client.company.toLowerCase().includes(term)) ||
        (client.gstNumber && client.gstNumber.toLowerCase().includes(term))
    );
  }, [clients, searchTerm]);

  // KPI Calculations
  const stats = useMemo(() => {
    const total = clients.length;
    const active = clients.filter(c => c.isActive !== false).length;
    const totalInvoices = clients.reduce((acc, c) => acc + (c.totalInvoices || 0), 0);
    const totalBilled = clients.reduce((acc, c) => acc + (c.totalAmount || 0), 0);

    return {
      total,
      active,
      totalInvoices,
      totalBilled,
    };
  }, [clients]);

  const formatCurrency = (amount: number, currencyCode: string = 'USD') => {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currencyCode || 'USD',
        maximumFractionDigits: 0,
      }).format(amount);
    } catch {
      return `${currencyCode} ${amount.toLocaleString()}`;
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      company: '',
      address: '',
      gstNumber: '',
      currency: 'USD',
    });
    setEditingClient(null);
  };

  const openDialog = (client?: Client) => {
    if (client) {
      setEditingClient(client);
      setFormData({
        name: client.name,
        email: client.email,
        company: client.company || '',
        address: client.address || '',
        gstNumber: client.gstNumber || '',
        currency: client.currency || 'USD',
      });
    } else {
      resetForm();
    }
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    resetForm();
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Client name is required.',
        variant: 'destructive',
      });
      return false;
    }

    if (!formData.email.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Client email is required.',
        variant: 'destructive',
      });
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email.trim())) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a valid email address.',
        variant: 'destructive',
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setFormLoading(true);

    try {
      const url = editingClient ? `/api/clients/${editingClient.id}` : '/api/clients';
      const method = editingClient ? 'PUT' : 'POST';

      const token = getEffectiveToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(url, {
        method,
        headers,
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast({
          title: editingClient ? 'Client Updated' : 'Client Added',
          description: result.message || 'Client information successfully saved.',
        });
        closeDialog();
        fetchClients();
      } else {
        throw new Error(result.error || 'Failed to save client');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: error instanceof Error ? error.message : 'Failed to save client. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (client: Client) => {
    if (!confirm(`Are you sure you want to delete ${client.name}? This action cannot be undone.`)) {
      return;
    }

    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`/api/clients/${client.id}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast({
          title: 'Client Deleted',
          description: result.message || 'Client removed successfully.',
        });
        fetchClients();
      } else {
        throw new Error(result.error || 'Failed to delete client');
      }
    } catch (error) {
      toast({
        title: 'Delete Failed',
        description: error instanceof Error ? error.message : 'Failed to delete client',
        variant: 'destructive',
      });
    }
  };

  const handleExportClients = async () => {
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch('/api/export/clients', {
        headers,
        credentials: 'include',
      });

      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `clients-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast({
          title: 'Export Complete',
          description: 'Client roster successfully exported as CSV.',
        });
      } else {
        throw new Error('Failed to export clients');
      }
    } catch (error) {
      toast({
        title: 'Export Error',
        description: 'Failed to export clients. Please try again.',
        variant: 'destructive',
      });
    }
  };

  if (loading) {
    return <CardGridSkeleton />;
  }

  return (
    <ResourceWorkspace title="Customers" items={clients.map(c=>({id:c.id,name:c.name}))} onCreate={()=>openDialog()} onOpen={id=>{const client=clients.find(c=>c.id===id);if(client)openDialog(client);}}><div className="workspace-page space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-semibold tracking-tight text-white">Customers</h1>
            <Badge
              variant="outline"
              className="text-xs"
              style={{ background: 'rgba(212,212,216,0.15)', color: '#d4d4d8', border: '1px solid rgba(212,212,216,0.3)' }}
            >
              {clients.length} {clients.length === 1 ? 'Client' : 'Clients'}
            </Badge>
          </div>
          <p className="text-base mt-1" style={{ color: '#939ea9' }}>
            Manage your client relationships and track their activity.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant="outline"
            onClick={() => fetchClients(true)}
            disabled={refreshing}
            className="reference-secondary border-dashboard-border hover:bg-white/5 text-white"
            style={{ borderRadius: '9999px' }}
          >
            <RotateCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin text-[#d4d4d8]' : ''}`} />
            {refreshing ? 'Syncing...' : 'Sync'}
          </Button>

          <Button
            variant="outline"
            onClick={handleExportClients}
            className="reference-secondary border-dashboard-border hover:bg-white/5 text-white"
            style={{ borderRadius: '9999px' }}
          >
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => openDialog()}
                className="font-bold text-sm"
                style={{
                  background: '#d4d4d8',
                  color: '#000',
                  borderRadius: '9999px',
                  textTransform: 'uppercase',
                  letterSpacing: '1.4px',
                }}
              >
                <Plus className="w-4 h-4 mr-2 stroke-[3]" />
                New Customer
              </Button>
            </DialogTrigger>

            <DialogContent
              className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]"
              style={{ background: '#262626', border: '1px solid #303030', borderRadius: '24px' }}
            >
              <DialogHeader>
                <DialogTitle className="text-white">
                  {editingClient ? 'Edit Customer' : 'New Customer'}
                </DialogTitle>
                <DialogDescription style={{ color: '#939ea9' }}>
                  Add a company and its contacts. You can edit everything later.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="border-b border-white/[.06] pb-3"><h3 className="text-sm font-semibold text-zinc-200">Business</h3><p className="mt-1 text-xs text-zinc-500">Company details and billing info</p></div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-sm font-bold" style={{ color: '#939ea9' }}>
                      Name *
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g. Acme Corp / Jane Doe"
                      className="h-11 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm font-bold" style={{ color: '#939ea9' }}>
                      Email *
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="billing@client.com"
                      className="h-11 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="company" className="text-sm font-bold" style={{ color: '#939ea9' }}>
                    Company
                  </Label>
                  <Input
                    id="company"
                    value={formData.company}
                    onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                    placeholder="Legal entity or brand name"
                    className="h-11 text-white"
                    style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-sm font-bold" style={{ color: '#939ea9' }}>
                    Billing Address
                  </Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="Street, City, Postal Code, Country"
                    rows={2}
                    className="text-white"
                    style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="gstNumber" className="text-sm font-bold" style={{ color: '#939ea9' }}>
                      GST / Tax ID
                    </Label>
                    <Input
                      id="gstNumber"
                      value={formData.gstNumber}
                      onChange={(e) => setFormData(prev => ({ ...prev, gstNumber: e.target.value }))}
                      placeholder="Tax ID (optional)"
                      className="h-11 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="currency" className="text-sm font-bold" style={{ color: '#939ea9' }}>
                      Default Currency
                    </Label>
                    <select
                      id="currency"
                      value={formData.currency}
                      onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                      className="w-full h-11 px-3 text-white"
                      style={{ background: '#303030', border: '1px solid #3b424a', borderRadius: '8px' }}
                    >
                      {currencies.map(c => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <CustomerContacts customerId={editingClient?.id || `draft-${formData.company || 'new'}`} fallbackId={`draft-${formData.company || 'new'}`} name={formData.name} email={formData.email} onPrimaryChange={(name,email)=>setFormData(previous=>({...previous,name,email}))} />
                <DialogFooter className="pt-3">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={closeDialog}
                    style={{ color: '#939ea9' }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={formLoading}
                    className="font-bold text-sm"
                    style={{ background: '#d4d4d8', color: '#000', borderRadius: '9999px' }}
                  >
                    {formLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : editingClient ? (
                      'Update Client'
                    ) : (
                      'New Customer'
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <RuneyPageOverview kind="customers" records={clients} />

      <CustomerDirectory clients={clients} onEdit={openDialog} onDelete={handleDelete} onCreate={()=>openDialog()}/>
    </div></ResourceWorkspace>
  );
}
