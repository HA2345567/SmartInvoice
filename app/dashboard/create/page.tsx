'use client';

import { invoiceAdjustments, adjustmentCurrency } from '@/lib/invoice-adjustments';
import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus, Trash2, Save, Eye, Send, CircleAlert as AlertCircle, User, FileText, Download, Sparkles, LayoutGrid as Layout } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {useWorkspaceProfile} from '@/hooks/useWorkspaceProfile';
import { InvoiceItem, Client } from '@/types/invoice';

// Modular Sub-components
import { SpecializedFields } from './components/SpecializedFields';
import { ThemeSelector } from './components/ThemeSelector';
import { DESIGN_STYLES } from '@/components/invoices/config/styleConfig';
import { getThemeColorScheme } from '@/components/invoices/config/designTokens';
import { MacIcon } from '@/components/ui/mac-icon';
import { ProfessionalFeatures } from './components/ProfessionalFeatures';
import { InvoiceFormHeader } from './components/InvoiceFormHeader';
import { InvoiceDetailsCard } from './components/InvoiceDetailsCard';
import { ClientInformationCard } from './components/ClientInformationCard';
import { InvoiceItemsCard } from './components/InvoiceItemsCard';
import { AdditionalInfoCard } from './components/AdditionalInfoCard';
import { InvoiceSidebarCards } from './components/InvoiceSidebarCards';
import { LivePreviewPane } from './components/LivePreviewPane';
import { RuneyInvoiceWorkspace } from './components/RuneyInvoiceWorkspace';

const PreviewDialogs = dynamic(
  () => import('./components/PreviewDialogs').then((mod) => mod.PreviewDialogs),
  { ssr: false }
);


export default function CreateInvoice() {
  const { toast } = useToast();
  const router = useRouter();
  const { session, user } = useAuth();
  const workspaceProfile=useWorkspaceProfile(user?.id);
  const seller=workspaceProfile.owner;
  const sellerDefaultsApplied=useRef(false);
  const [loading, setLoading] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [clients, setClients] = useState<Client[]>([]);

  const getEffectiveToken = useCallback(() => {
    if (session?.access_token) return session.access_token;
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth-token') || localStorage.getItem('token') || '';
    }
    return '';
  }, [session?.access_token]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [itemSuggestions, setItemSuggestions] = useState<any[]>([]);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const pdfExportBusy = useRef(false);
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);

  // Theme configuration derived from unified design tokens
  const themeSchemes = useMemo(() => {
    const schemes: Record<string, { primary: string; secondary: string; accent: string; background: string }> = {};
    for (const style of DESIGN_STYLES) {
      schemes[style.id] = getThemeColorScheme(style.id);
    }
    return schemes;
  }, []);

  const [invoiceData, setInvoiceData] = useState({
    invoiceNumber: '',
    date: new Date().toISOString().split('T')[0],
    dueDate: '',
    companyName: '',
    companyEmail: '',
    companyAddress: '',
    companyGST: '',
    clientName: '',
    clientEmail: '',
    clientCompany: '',
    clientAddress: '',
    clientGST: '',
    clientCurrency: '$',
    items: [
      { id: '1', description: '', quantity: 1, rate: 0, amount: 0 }
    ] as InvoiceItem[],
    notes: 'Thank you for your business!',
    terms: 'Payment due within 30 days',
    taxRate: 0,
    discountRate: 0,
    shippingAmount: 0,
    withholdingRate: 0,
    showSignature: false,
    signatureName: '',
    paymentLink: '',
    theme: 'ultra-luxury' as any,
    customColors: themeSchemes['ultra-luxury'],
    companyLogo: '',
    whiteLabelMode: false,
    invoiceType: 'sales' as any,
    // Specialized Fields (Phase 1 & 2)
    validityPeriod: '',
    estimatedDelivery: '',
    notForPaymentNote: false,
    projectName: '',
    projectId: '',
    milestoneDescription: '',
    percentComplete: 0,
    totalProjectValue: 0,
    previouslyInvoiced: 0,
    workPeriod: '',
    projectStartDate: '',
    projectEndDate: '',
    subscriptionPeriod: '',
    billingCycle: '',
    nextBillingDate: '',
    subscriptionDetails: '',
    autoRenewal: false,
    cancellationPolicy: '',
    originalInvoiceNumber: '',
    originalInvoiceDate: '',
    creditReason: '',
    originalDueDate: '',
    daysOverdue: 0,
    lateFeeAmount: 0,
    lateFeePercentage: 0,
    urgentNote: '',
    hsCode: '',
    countryOfOrigin: '',
    totalWeight: '',
    totalDimensions: '',
    shippingTerms: '',
    declaredValue: 0,
    exportLicenseNumber: '',
    destinationCountry: '',
    portOfLoading: '',
    portOfDischarge: '',
    sellerTaxId: '',
    buyerTaxId: '',
    taxBreakdown: [] as any[],
    totalTaxableAmount: 0,
    totalTaxAmount: 0,
    timeEntries: [] as any[],
    totalHours: 0,
    hourlyRate: 0,
    consultantName: '',
    timesheetPeriodStart: '',
    timesheetPeriodEnd: '',
    retainerPeriodStart: '',
    retainerPeriodEnd: '',
    servicesIncluded: [] as string[],
    retainerAmount: 0,
    unusedHours: 0,
    carryoverPolicy: '',
    retainerTerms: '',
    expenses: [] as any[],
    totalExpenses: 0,
    reimbursementMethod: '',
    employeeName: '',
    employeeId: '',
    approvedBy: '',
    approvalDate: ''
  });

  const totals = useMemo(() => {
    const subtotal = invoiceData.items.reduce((sum, item) => sum + item.amount, 0);
    const discountAmount = invoiceData.discountRate ? (subtotal * invoiceData.discountRate) / 100 : 0;
    const subtotalAfterDiscount = subtotal - discountAmount;
    const taxAmount = invoiceData.taxRate ? (subtotalAfterDiscount * invoiceData.taxRate) / 100 : 0;
    const {total} = invoiceAdjustments(subtotal, discountAmount, taxAmount, adjustmentCurrency(invoiceData.clientCurrency || 'USD'), invoiceData.shippingAmount, invoiceData.withholdingRate);
    return { subtotal, discountAmount, taxAmount, total };
  }, [invoiceData.items, invoiceData.discountRate, invoiceData.taxRate, invoiceData.shippingAmount, invoiceData.withholdingRate, invoiceData.clientCurrency]);

  useEffect(()=>{
    if(!seller||sellerDefaultsApplied.current||new URLSearchParams(window.location.search).has('edit'))return;
    sellerDefaultsApplied.current=true;
    const invoicing=workspaceProfile.preferences.find(record=>record.id==='invoicing')?.values||{};
    setInvoiceData(previous=>({...previous,
      companyName:previous.companyName||seller.company||seller.name||'',
      companyEmail:previous.companyEmail||seller.email||'',
      companyAddress:previous.companyAddress||seller.companyAddress||'',
      companyGST:previous.companyGST||seller.companyGST||'',
      companyPhone:(previous as any).companyPhone||seller.companyPhone||'',
      companyWebsite:(previous as any).companyWebsite||seller.companyWebsite||'',
      companyLogo:previous.companyLogo||seller.businessLogo||'',
      notes:previous.notes==='Thank you for your business!'?String(invoicing.Notes??seller.defaultNotes??previous.notes):previous.notes,
      terms:previous.terms==='Payment due within 30 days'?seller.defaultTerms||previous.terms:previous.terms,
      taxRate:previous.taxRate||Number(invoicing['Default Tax Rate (%)']??seller.defaultTaxRate??0),
      clientCurrency:previous.clientCurrency==='$'?seller.currency||previous.clientCurrency:previous.clientCurrency,
    }));
  },[seller,workspaceProfile.preferences]);

  const fetchClients = useCallback(async () => {
    try {
      const token = getEffectiveToken();
      if (!token) return;
      const headers: Record<string, string> = {
        'Cache-Control': 'no-cache',
        Authorization: `Bearer ${token}`,
      };

      const response = await fetch('/api/clients', {
        headers,
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setClients(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
    }
  }, [getEffectiveToken]);

  const generateInvoiceNumber = useCallback(async () => {
    try {
      const token = getEffectiveToken();
      if (!token) {
        setInvoiceData(prev => ({
          ...prev,
          invoiceNumber: prev.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`
        }));
        return;
      }
      const headers: Record<string, string> = {
        'Cache-Control': 'no-cache',
        Authorization: `Bearer ${token}`,
      };

      const response = await fetch('/api/invoices/generate-number', {
        headers,
        credentials: 'include',
      });
      if (response.ok) {
        const { invoiceNumber } = await response.json();
        if (invoiceNumber) {
          setInvoiceData(prev => ({ ...prev, invoiceNumber }));
          return;
        }
      }
      setInvoiceData(prev => ({
        ...prev,
        invoiceNumber: prev.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`
      }));
    } catch (error) {
      console.error('Error generating invoice number:', error);
      setInvoiceData(prev => ({
        ...prev,
        invoiceNumber: prev.invoiceNumber || `INV-${Date.now().toString().slice(-6)}`
      }));
    }
  }, [getEffectiveToken]);

  useEffect(() => {
    fetchClients();
    generateInvoiceNumber();

    const savedType = sessionStorage.getItem('invoiceType');
    if (savedType) {
      setInvoiceData(prev => ({ ...prev, invoiceType: savedType as any }));
    }

    // Apply ?edit=<id> or ?theme=<id> when coming from invoices list / showcase
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const editId = params.get('edit');
      if (editId) {
        setEditingInvoiceId(editId);
        const token = getEffectiveToken();
        if (token) {
          fetch(`/api/invoices/${encodeURIComponent(editId)}`, {
            headers: { Authorization: `Bearer ${token}` },
            credentials: 'include',
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((inv) => {
              if (inv) {
                setClientSearch(inv.clientName || '');
                setInvoiceData((prev) => ({
                  ...prev,
                  ...inv,
                  items: Array.isArray(inv.items) && inv.items.length > 0 ? inv.items : prev.items,
                }));
              }
            })
            .catch(() => {});
        }
      }

      const requestedTheme = params.get('theme') as keyof typeof themeSchemes | null;
      if (requestedTheme && themeSchemes[requestedTheme]) {
        setInvoiceData(prev => ({
          ...prev,
          theme: requestedTheme as any,
          customColors: themeSchemes[requestedTheme],
        }));
      }

      const pendingDraft = sessionStorage.getItem('pending_invoice_draft');
      if (pendingDraft) {
        try {
          const parsed = JSON.parse(pendingDraft);
          setClientSearch(parsed.clientName || '');
          setInvoiceData(prev => ({ ...prev, ...parsed }));
          sessionStorage.removeItem('pending_invoice_draft');
        } catch {
          // ignore malformed draft
        }
      }
    }
  }, [fetchClients, generateInvoiceNumber, getEffectiveToken, themeSchemes]);

  useEffect(() => {
    if (invoiceData.date && !invoiceData.dueDate) {
      const dueDate = new Date(invoiceData.date);
      dueDate.setDate(dueDate.getDate() + 30);
      setInvoiceData(prev => ({
        ...prev,
        dueDate: dueDate.toISOString().split('T')[0]
      }));
    }
  }, [invoiceData.date]);

  // Warn before leaving with unsaved invoice data
  useEffect(() => {
    const hasUnsavedInput =
      Boolean(invoiceData.clientName?.trim()) ||
      Boolean(invoiceData.clientEmail?.trim()) ||
      invoiceData.items.some((it) => Boolean(it.description?.trim()) || Number(it.rate) > 0);
    if (!hasUnsavedInput) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [invoiceData.clientName, invoiceData.clientEmail, invoiceData.items]);

  const fetchItemSuggestions = async (query: string) => {
    if (query.length < 2) {
      setItemSuggestions([]);
      return;
    }
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const response = await fetch(`/api/suggestions/items?q=${encodeURIComponent(query)}`, {
        headers,
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setItemSuggestions(Array.isArray(data) ? data.slice(0, 5) : []);
      }
    } catch (error) {
      console.error('Error fetching item suggestions:', error);
    }
  };

  const selectClient = useCallback((client: Client) => {
    setSelectedClient(client);
    setInvoiceData(prev => ({
      ...prev,
      clientName: client.name,
      clientEmail: client.email,
      clientCompany: client.company || '',
      clientAddress: client.address,
      clientGST: client.gstNumber || '',
      clientCurrency: client.currency || '$',
    }));
    setClientSearch(client.name);
  }, []);

  const handleClientSearch = useCallback((value: string) => {
    setClientSearch(value);
    setInvoiceData(prev => ({ ...prev, clientName: value }));
  }, []);

  const handleTemplateSelect = useCallback((type: any, style: any) => {
    const newColors = themeSchemes[style as keyof typeof themeSchemes] || invoiceData.customColors;
    setInvoiceData(prev => ({
      ...prev,
      invoiceType: type,
      theme: style || prev.theme,
      customColors: newColors
    }));
    setShowTemplateDialog(false);
  }, [themeSchemes, invoiceData.customColors]);

  const updateItem = useCallback((id: string, field: keyof InvoiceItem, value: string | number) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.map(item => {
        if (item.id === id) {
          const updatedItem = { ...item, [field]: value };
          if (field === 'quantity' || field === 'rate') {
            updatedItem.amount = Number(updatedItem.quantity) * Number(updatedItem.rate);
          }
          return updatedItem;
        }
        return item;
      })
    }));
  }, []);

  const addItem = useCallback(() => {
    setInvoiceData(prev => ({
      ...prev,
      items: [...prev.items, { id: Date.now().toString(), description: '', quantity: 1, rate: 0, amount: 0 }]
    }));
  }, []);

  const removeItem = useCallback((id: string) => {
    setInvoiceData(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id)
    }));
  }, []);

  const validateForm = useCallback(() => {
    if (!invoiceData.clientName.trim()) return 'Client name is required.';
    if (!invoiceData.dueDate || invoiceData.dueDate.trim() === '') return 'Due date is required.';
    if (!invoiceData.clientEmail.trim()) return 'Client email is required.';

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(invoiceData.clientEmail)) return 'Please enter a valid email address.';

    if (invoiceData.items.length === 0) return 'At least one invoice item is required.';

    for (let i = 0; i < invoiceData.items.length; i++) {
      const item = invoiceData.items[i];
      if (!item.description.trim()) return `Item ${i + 1} description is required.`;
      if (item.quantity <= 0) return `Item ${i + 1} quantity must be greater than 0.`;
      if (item.rate < 0) return `Item ${i + 1} rate cannot be negative.`;
    }
    return null;
  }, [invoiceData]);

  const handlePreviewInModal = () => { void handlePreview(); };

  const handleSave = async (status: 'draft' | 'sent' = 'draft') => {
    if(user&&(!seller||workspaceProfile.error||workspaceProfile.role==='viewer')){
      toast({title:'Workspace unavailable',description:workspaceProfile.error||(workspaceProfile.role==='viewer'?'Viewers cannot create or change workspace invoices.':'Wait for your workspace seller details to load.'),variant:'destructive'});return;
    }
    const error = validateForm();
    if (error) {
      toast({ title: 'Validation Error', description: error, variant: 'destructive' });
      return;
    }

    if (!user) {
      try {
        sessionStorage.setItem('pending_invoice_draft', JSON.stringify(invoiceData));
      } catch {
        // ignore storage quota errors
      }
      toast({
        title: 'Sign in required',
        description: 'You can download PDFs without an account. Sign in or sign up to save or send invoices.',
      });
      router.push('/auth/login?redirect=/dashboard/create');
      return;
    }

    setLoading(true);
    try {
      const token = getEffectiveToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const endpoint = editingInvoiceId
        ? `/api/invoices/${encodeURIComponent(editingInvoiceId)}`
        : '/api/invoices';
      const response = await fetch(endpoint, {
        method: editingInvoiceId ? 'PUT' : 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          ...invoiceData,
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          taxAmount: totals.taxAmount,
          amount: totals.total,
          status: 'draft',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        const savedId = result.invoice?.id || editingInvoiceId;
        if (savedId) {
          setEditingInvoiceId(savedId);
          window.history.replaceState(null, '', '/dashboard/create?edit=' + encodeURIComponent(savedId));
        }
        if (status === 'sent' && savedId) {
          const sent = await fetch('/api/invoices/' + encodeURIComponent(savedId) + '/send', {method:'POST',headers,credentials:'include'});
          const delivery = await sent.json();
          if (!sent.ok) throw new Error(delivery.error || 'Invoice saved, but email delivery failed. You can retry from this draft.');
          toast({title:'Invoice sent',description:delivery.message || 'Your invoice has been emailed to the client.'});
        } else {
          toast({title:'Draft saved',description:'Your invoice is saved in your workspace.'});
        }
        router.push('/dashboard/invoices');
      } else {
        const data = await response.json();
        throw new Error(data.error || 'Failed to save invoice');
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const exportSelectedInvoice = async (preview = false) => {
    if (pdfExportBusy.current) return;
    const error = validateForm();
    if (error) { toast({ title: 'Validation Error', description: error, variant: 'destructive' }); return; }
    const paper = document.querySelector<HTMLElement>('[data-invoice-paper]');
    if (!paper) { toast({title:'Invoice unavailable',description:'Wait for the invoice to finish loading.',variant:'destructive'});return; }
    pdfExportBusy.current = true;
    setPreviewLoading(true);
    try {
      toast({title:'Generating PDF',description:'Preparing your selected invoice design…'});
      const {createSelectedInvoicePdf,downloadInvoicePdf} = await import('@/lib/invoice-canvas-pdf');
      const blob = await createSelectedInvoicePdf(paper);
      const name = String(invoiceData.invoiceNumber || 'draft').replace(/[^a-zA-Z0-9_-]/g,'-');
      downloadInvoicePdf(blob, (preview ? 'preview-' : 'invoice-') + name + '.pdf');
      toast({title:'PDF ready',description:'Your selected invoice design has been downloaded.'});
    } catch(error: any) {
      toast({title:'PDF export failed',description:error.message || 'Please try again.',variant:'destructive'});
    } finally {pdfExportBusy.current = false;setPreviewLoading(false);}
  };
  const handlePreview = async () => { await exportSelectedInvoice(true); };
  const handleSimplePDF = async () => { await exportSelectedInvoice(); };

  return (
    <div className="pb-10">
      {user&&workspaceProfile.error&&<p role="alert" className="mx-4 my-3 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-200">{workspaceProfile.error} Invoice saving is paused until the active workspace details can be loaded.</p>}
      {workspaceProfile.role==='viewer'&&<p role="status" className="mx-4 my-3 rounded-xl border border-white/10 p-3 text-xs text-zinc-300">Viewer access: you can review and download invoices. An editor or owner must save changes.</p>}
      <RuneyInvoiceWorkspace
        invoiceData={invoiceData}
        setInvoiceData={setInvoiceData}
        clients={clients}
        selectClient={selectClient}
        clientSearch={clientSearch}
        handleClientSearch={handleClientSearch}
        addItem={addItem}
        updateItem={updateItem}
        removeItem={removeItem}
        totals={totals}
        themeSchemes={themeSchemes}
        user={user?seller||{}:null}
        readOnly={workspaceProfile.role==='viewer'}
        loading={loading||Boolean(user&&(!seller||workspaceProfile.loading||workspaceProfile.error))}
        previewLoading={previewLoading}
        handleSave={handleSave}
        handleSimplePDF={handleSimplePDF}
        handlePreview={handlePreview}
        handlePreviewInModal={handlePreviewInModal}
        openTemplates={() => setShowTemplateDialog(true)}
      />

      <PreviewDialogs
        showPreviewDialog={showPreviewDialog}
        setShowPreviewDialog={setShowPreviewDialog}
        showTemplateDialog={showTemplateDialog}
        setShowTemplateDialog={setShowTemplateDialog}
        invoiceData={invoiceData}
        handleTemplateSelect={handleTemplateSelect}
        handlePreview={handlePreview}
        previewLoading={previewLoading}
      />
    </div>
  );
}
