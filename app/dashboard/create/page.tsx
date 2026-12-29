'use client';
import {documentCurrency} from '@/lib/document-currency';
import {invoiceLogo} from '@/lib/invoice-logo';
import {editorDocumentKind, editorDocumentTitle, type EditorDocumentKind} from '@/lib/invoice-document-kind';
import { invoiceEditorCalculation, invoiceEditorError } from '@/lib/invoice-editor-validation';
import { DEFAULT_INVOICE_APPEARANCE, LEGACY_INVOICE_APPEARANCE, invoiceAppearancePreset, isInvoiceDesign, selectedInvoicePreset } from '@/lib/invoice-appearance';
import {invoiceHeaderCover} from '@/lib/invoice-header-cover';
import {InvoicePdfPreview} from './components/InvoicePdfPreview';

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
  const { session, user, loading: authLoading } = useAuth();
  const workspaceProfile=useWorkspaceProfile(user?.id);
  const seller=workspaceProfile.owner;
  const sellerDefaultsApplied=useRef(false);
  const automaticInvoiceNumber=useRef('');
  const numberSuggestionRequest=useRef(0);
  const appliedShowcaseDesign=useRef<string|null>(null);
  const [loading, setLoading] = useState(false);
  const [documentKind, setDocumentKind] = useState<EditorDocumentKind>('invoice');
  const initializedDocumentKind = useRef(false);
  const documentKindRef = useRef<EditorDocumentKind>('invoice');
  const documentNumbers = useRef<Partial<Record<EditorDocumentKind,string>>>({});
  const savedDocumentDrafts = useRef<Partial<Record<'quote'|'proposal', {id:string;number:string;version?:number}>>>({});
  const documentSaveBusy = useRef(false);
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
  const [pdfPreview,setPdfPreview]=useState<{url:string;blob:Blob}|null>(null);
  const [pdfPreviewOpen,setPdfPreviewOpen]=useState(false);
  useEffect(()=>()=>{if(pdfPreview)URL.revokeObjectURL(pdfPreview.url);},[pdfPreview]);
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
    ...DEFAULT_INVOICE_APPEARANCE,
    invoiceNumber: '',
    invoiceTitle: 'INVOICE',
    date: '',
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
    paymentMethod: 'Bank Transfer',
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

  useEffect(() => {
    const select = (value: unknown) => {
      const kind = editorDocumentKind(value);
      const previousKind = documentKindRef.current;
      documentKindRef.current = kind;
      setDocumentKind(kind);
      setInvoiceData(previous => {
        if (previousKind === kind) return previous;
        documentNumbers.current[previousKind] = previous.invoiceNumber;
        return {...previous, invoiceNumber:documentNumbers.current[kind]||'', invoiceTitle: editorDocumentTitle(kind).toUpperCase()};
      });
    };
    if (!initializedDocumentKind.current) {
      initializedDocumentKind.current = true;
      const params = new URLSearchParams(window.location.search);
      if (!params.has('edit') && params.has('document')) select(params.get('document'));
    }
    const onSelect = (event: Event) => select((event as CustomEvent).detail);
    window.addEventListener('invoice-document-select', onSelect);
    return () => window.removeEventListener('invoice-document-select', onSelect);
  }, []);

  const changeDocumentKind = (kind: EditorDocumentKind) => {
    window.dispatchEvent(new CustomEvent('invoice-document-select',{detail:kind}));
  };

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setInvoiceData(current => current.date ? current : { ...current, date: today });
  }, []);

  const calculation = useMemo(() => invoiceEditorCalculation(invoiceData), [invoiceData]);
  const totals = {
    subtotal: calculation?.subtotal ?? 0,
    discountAmount: calculation?.discountAmount ?? 0,
    taxAmount: calculation?.taxAmount ?? 0,
    total: calculation?.amount ?? 0,
  };
  const displayInvoiceData = {
    ...invoiceData,
    items: invoiceData.items.map((item, index) => ({ ...item, amount: calculation?.items[index]?.amount ?? 0 })),
  };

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
      companyLogo:previous.companyLogo||invoiceLogo(seller.businessLogo),
      notes:previous.notes==='Thank you for your business!'?String(invoicing.Notes??seller.defaultNotes??previous.notes):previous.notes,
      terms:previous.terms==='Payment due within 30 days'?seller.defaultTerms||previous.terms:previous.terms,
      taxRate:previous.taxRate||Number(invoicing['Default Tax Rate (%)']??seller.defaultTaxRate??0),
      clientCurrency:previous.clientCurrency==='$'?documentCurrency(String(invoicing.Currency||seller.currency||'USD')):previous.clientCurrency,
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
    const kind = documentKindRef.current;
    if (authLoading || new URLSearchParams(window.location.search).has('edit')) return;
    const cachedNumber = documentNumbers.current[kind];
    if (cachedNumber) {
      setInvoiceData(prev => prev.invoiceNumber ? prev : { ...prev, invoiceNumber: cachedNumber });
      return;
    }
    const requestId = ++numberSuggestionRequest.current;
    const requestedType = kind === 'invoice' ? invoiceData.invoiceType : kind;
    try {
      const token = getEffectiveToken();
      if (!token) {
        return;
      }
      const headers: Record<string, string> = {
        'Cache-Control': 'no-cache',
        Authorization: `Bearer ${token}`,
      };

      const response = await fetch('/api/invoices/generate-number?type=' + encodeURIComponent(requestedType), {
        headers,
        credentials: 'include',
      });
      if (response.ok) {
        const { invoiceNumber } = await response.json();
        if (requestId !== numberSuggestionRequest.current || documentKindRef.current !== kind || new URLSearchParams(window.location.search).has('edit')) return;
        if (invoiceNumber) {
          documentNumbers.current[kind] = invoiceNumber;
          setInvoiceData(prev => {
            if (kind === 'invoice' && prev.invoiceNumber && prev.invoiceNumber !== automaticInvoiceNumber.current) return prev;
            if (kind === 'invoice') automaticInvoiceNumber.current = invoiceNumber;
            return { ...prev, invoiceNumber };
          });
          return;
        }
      }
    } catch (error) {
      console.error('Error generating document number:', error);
    }
  }, [getEffectiveToken, authLoading, invoiceData.invoiceType, documentKind]);

  useEffect(() => {
    fetchClients();
    generateInvoiceNumber();

    // New documents are invoices; ignore selections saved by the old type picker.
    sessionStorage.removeItem('invoiceType');

    // Apply ?edit=<id> or ?theme=<id> when coming from invoices list / showcase
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const editId = params.get('edit');
      const requestedDesign=params.get('design');
      if(!editId&&isInvoiceDesign(requestedDesign)&&appliedShowcaseDesign.current!==requestedDesign){
        appliedShowcaseDesign.current=requestedDesign;
        if(!sessionStorage.getItem('pending_invoice_draft'))setInvoiceData(prev=>({...prev,...selectedInvoicePreset(prev,requestedDesign),appearanceTheme:'',pageBackgroundVideo:''}));
      }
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
                  ...LEGACY_INVOICE_APPEARANCE, appearanceTheme:undefined, pageBackgroundVideo:"", pageBackgroundBlur:0, pageBackgroundDarken:0,
                  ...invoiceAppearancePreset(inv.documentTemplate || 'modern'),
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
  }, [invoiceData.date, invoiceData.dueDate]);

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
      clientCurrency: documentCurrency(client.currency),
    }));
    setClientSearch(client.name);
  }, []);

  const handleClientSearch = useCallback((value: string) => {
    setSelectedClient(null);
    setClientSearch(value);
    setInvoiceData(prev => ({ ...prev, clientName: value }));
  }, []);

  const handleTemplateSelect = useCallback((_type: any, style: any) => {
    const newColors = themeSchemes[style as keyof typeof themeSchemes] || invoiceData.customColors;
    setInvoiceData(prev => ({
      ...prev,
      invoiceType: prev.invoiceType,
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
          const nextValue = (field === 'quantity' || field === 'rate')
            ? Math.max(0, Number(value) || 0)
            : value;
          const updatedItem = { ...item, [field]: nextValue };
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
    return invoiceEditorError(invoiceData);
  }, [invoiceData]);

  const saveDocumentDraft = async () => {
    if (documentKind !== 'quote' && documentKind !== 'proposal') return;
    if (documentSaveBusy.current) return;
    if (!user) { toast({title:'Sign in required',description:'Sign in to save document drafts.'}); return; }
    if (workspaceProfile.role === 'viewer') { toast({title:'Read-only workspace',variant:'destructive'}); return; }
    const error = validateForm();
    if (error) { toast({title:'Check document details',description:error,variant:'destructive'}); return; }
    if (documentKind === 'proposal' && documentCurrency(invoiceData.clientCurrency) !== 'USD') {
      toast({title:'Proposal currency',description:'The proposal workspace currently supports USD.',variant:'destructive'}); return;
    }
    const kind = documentKind;
    const saved = savedDocumentDrafts.current[kind];
    const body = kind === 'quote' ? {
      id:saved?.id, _version:saved?.version, number:invoiceData.invoiceNumber || saved?.number || '',
      client:invoiceData.clientName, email:invoiceData.clientEmail, address:invoiceData.clientAddress,
      date:invoiceData.date, validUntil:invoiceData.dueDate, currency:documentCurrency(invoiceData.clientCurrency),
      status:'draft', notes:invoiceData.notes, tax:invoiceData.taxRate, discount:totals.discountAmount,
      items:invoiceData.items.map(({id,description,quantity,rate})=>({id,description,quantity,rate})),
    } : {
      id:saved?.id, title:invoiceData.invoiceTitle || 'Proposal', clientName:invoiceData.clientName,
      clientEmail:invoiceData.clientEmail, clientAddress:invoiceData.clientAddress, date:invoiceData.date,
      validUntilDays:Math.max(1,Math.round((Date.parse(invoiceData.dueDate)-Date.parse(invoiceData.date))/86400000)),
      status:'draft', currency:'USD', taxRate:invoiceData.taxRate, discountRate:invoiceData.discountRate,
      terms:invoiceData.terms, scope:invoiceData.notes,
      items:invoiceData.items.map(({description,quantity,rate})=>({description,quantity,rate})),
    };
    documentSaveBusy.current=true; setLoading(true);
    try {
      const token=getEffectiveToken();
      const response=await fetch(kind==='quote'&&saved?`/api/quotes/${encodeURIComponent(saved.id)}`:`/api/${kind==='quote'?'quotes':'proposals'}`,{
        method:saved?'PUT':'POST', credentials:'include', headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})}, body:JSON.stringify(body),
      });
      const result=await response.json();
      if(!response.ok) throw new Error(result.error||'Unable to save draft.');
      const record=kind==='quote'?result:result.proposal;
      if(!record?.id) throw new Error('The server did not return a document ID.');
      const number=record.number||record.proposalNumber||'';
      savedDocumentDrafts.current[kind]={id:record.id,number,version:record._version};
      documentNumbers.current[kind]=number;
      if(documentKindRef.current===kind) setInvoiceData(previous=>({...previous,invoiceNumber:number}));
      toast({title:`${editorDocumentTitle(kind)} draft saved`});
    } catch(error) {
      toast({title:'Unable to save draft',description:error instanceof Error?error.message:'Please retry.',variant:'destructive'});
    } finally {documentSaveBusy.current=false;setLoading(false);}
  };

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
          autoNumber:!editingInvoiceId&&(!invoiceData.invoiceNumber||invoiceData.invoiceNumber===automaticInvoiceNumber.current),
          subtotal: totals.subtotal,
          discountAmount: totals.discountAmount,
          taxAmount: totals.taxAmount,
          amount: totals.total,
          status: 'draft',
        }),
      });

      if (response.ok) {
        const result = await response.json();
        void import('@/lib/product-tracking').then(({trackProductEvent})=>trackProductEvent('invoice_save','editor')).catch(()=>{});
        if (result.invoice?.invoiceNumber) {
          setInvoiceData(previous => ({...previous,invoiceNumber:result.invoice.invoiceNumber}));
        }
        const savedId = result.invoice?.id || editingInvoiceId;
        if (savedId) {
          setEditingInvoiceId(savedId);
          window.history.replaceState(null, '', '/dashboard/create?edit=' + encodeURIComponent(savedId));
        }
        if (status === 'sent' && savedId) {
          const sent = await fetch('/api/invoices/' + encodeURIComponent(savedId) + '/send', {method:'POST',headers,credentials:'include'});
          const delivery = await sent.json();
          if (!sent.ok) throw new Error(delivery.error || 'Invoice saved, but email delivery failed. You can retry from this draft.');
          void import('@/lib/product-tracking').then(({trackProductEvent})=>trackProductEvent('invoice_send','editor')).catch(()=>{});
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
      let blob:Blob;
      if(isInvoiceDesign(invoiceData.documentTemplate)){
        const payload:Record<string,any>={...invoiceData,clientCurrency:documentCurrency(invoiceData.clientCurrency),companyLogo:invoiceLogo(invoiceData.companyLogo)};
        for(const key of ['metadata','pageBackground','pageBackgroundVideo','pageBackgroundBlur','pageBackgroundDarken','floralCover','meadowCover','landscapeCover','midnightCover'])delete payload[key];
        const cover=invoiceHeaderCover(invoiceData);payload.headerCover=cover?'custom':'none';payload.headerCoverImage=cover||'';
        const response=await fetch('/api/invoices/preview',{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error||'The PDF could not be rendered. Please retry.');}
        blob=await response.blob();
      }else blob=await createSelectedInvoicePdf(paper);
      const name = String(invoiceData.invoiceNumber || 'draft').replace(/[^a-zA-Z0-9_-]/g,'-');
      if(preview){setPdfPreview({url:URL.createObjectURL(blob),blob});setPdfPreviewOpen(true);void import('@/lib/product-tracking').then(({trackProductEvent})=>trackProductEvent('invoice_preview','preview')).catch(()=>{});}
      else await downloadInvoicePdf(blob, documentKind + '-' + name + '.pdf');
      toast({title:preview?'Preview ready':'PDF ready',description:preview?'Review the PDF, then download or open it for printing.':'Your selected invoice design has been downloaded.'});
    } catch(error: any) {
      toast({title:'PDF export failed',description:error.message || 'Please try again.',variant:'destructive'});
    } finally {pdfExportBusy.current = false;setPreviewLoading(false);}
  };
  const handlePreview = async () => { await exportSelectedInvoice(true); };
  const handleSimplePDF = async () => { await exportSelectedInvoice(); };

  return (
    <div className="pb-10">
      {pdfPreview&&<InvoicePdfPreview url={pdfPreview.url} number={invoiceData.invoiceNumber||'Draft'} open={pdfPreviewOpen} onClose={()=>setPdfPreviewOpen(false)} onDownload={()=>{void import('@/lib/invoice-canvas-pdf').then(({downloadInvoicePdf})=>downloadInvoicePdf(pdfPreview.blob,'invoice-'+(invoiceData.invoiceNumber||'draft')+'.pdf'));}}/>}
      {!calculation && <p role="alert" className="mx-4 my-3 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-200">Amounts cannot be calculated. Check quantities, prices, tax, discount and other charges before saving or downloading.</p>}
      {user&&workspaceProfile.error&&<p role="alert" className="mx-4 my-3 rounded-xl border border-red-400/20 bg-red-400/5 p-3 text-xs text-red-200">{workspaceProfile.error} Invoice saving is paused until the active workspace details can be loaded.</p>}
      {workspaceProfile.role==='viewer'&&<p role="status" className="mx-4 my-3 rounded-xl border border-white/10 p-3 text-xs text-zinc-300">Viewer access: you can review and download invoices. An editor or owner must save changes.</p>}
      <RuneyInvoiceWorkspace
        documentKind={documentKind}
        onDocumentKindChange={changeDocumentKind}
        saveDocumentDraft={saveDocumentDraft}
        invoiceData={displayInvoiceData}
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
        invoiceData={displayInvoiceData}
        handleTemplateSelect={handleTemplateSelect}
        handlePreview={handlePreview}
        previewLoading={previewLoading}
      />
    </div>
  );
}
