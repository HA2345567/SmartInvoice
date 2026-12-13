'use client';
import SettingsWorkspace from '../components/SettingsWorkspace';
import './settings.css';
import { RuneySettingsSection, settingsNavigation } from '../components/RuneySettingsSections';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Save,
  Building,
  Mail,
  Bell,
  Sparkles,
  Zap,
  Settings as SettingsIcon,
  User,
  Loader2,
  Eye,
  EyeOff,
  Upload,
  Trash2,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { MacIcon } from '@/components/ui/mac-icon';

interface Settings {
  name: string;
  company: string;
  phone: string;
  address: string;
  gstNumber: string;
  currency: string;
  invoicePrefix: string;
  defaultTerms: string;
  defaultNotes: string;
  defaultGstRate: number;
  defaultTaxRate: number;
  emailNotifications: boolean;
  reminderEmails: boolean;
  reminderDays: number;
  autoGenerateNumbers: boolean;
  aiProvider: string;
  aiApiKey: string;
  aiModel: string;
  aiBaseUrl: string;
  avatar?: string;
}

const defaultSettings: Settings = {
  name: '',
  company: '',
  phone: '',
  address: '',
  gstNumber: '',
  currency: 'USD',
  invoicePrefix: 'INV',
  defaultTerms: 'Payment due within 30 days',
  defaultNotes: 'Thank you for your business!',
  defaultGstRate: 18,
  defaultTaxRate: 0,
  emailNotifications: true,
  reminderEmails: true,
  reminderDays: 7,
  autoGenerateNumbers: true,
  aiProvider: 'gemini',
  aiApiKey: '',
  aiModel: 'gemini-2.0-flash',
  aiBaseUrl: '',
  avatar: '',
};

const PROVIDER_DEFAULTS: Record<string, { model: string; placeholder: string; baseUrl: string }> = {
  gemini: {
    model: 'gemini-2.0-flash',
    placeholder: 'AIzaSy...',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
  },
  openai: {
    model: 'gpt-4o-mini',
    placeholder: 'sk-...',
    baseUrl: 'https://api.openai.com/v1',
  },
  claude: {
    model: 'claude-3-5-sonnet-20241022',
    placeholder: 'sk-ant-...',
    baseUrl: 'https://api.anthropic.com/v1',
  },
  groq: {
    model: 'llama-3.3-70b-versatile',
    placeholder: 'gsk_...',
    baseUrl: 'https://api.groq.com/openai/v1',
  },
  openrouter: {
    model: 'google/gemini-2.5-flash',
    placeholder: 'sk-or-v1-...',
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  deepseek: {
    model: 'deepseek-chat',
    placeholder: 'sk-...',
    baseUrl: 'https://api.deepseek.com/v1',
  },
  custom: {
    model: 'llama3',
    placeholder: 'sk-...',
    baseUrl: 'http://localhost:11434/v1',
  },
};

export default function SettingsPage() {
  return <SettingsWorkspace account={<AccountSettings />} />;
}

function AccountSettings() {
  const { toast } = useToast();
  const { user, session, refreshUser } = useAuth();
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('workspace');
  useEffect(() => {
    const selectSection = () => {
      const section = window.location.hash.slice(1);
      if (settingsNavigation.some(item => item.id === section)) setActiveTab(section);
    };
    selectSection();
    window.addEventListener('hashchange', selectSection);
    return () => window.removeEventListener('hashchange', selectSection);
  }, []);
  const [showApiKey, setShowApiKey] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [testingAi, setTestingAi] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchSettings = useCallback(async () => {
    const token =
      session?.access_token ||
      (typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null);
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/user/settings', {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setSettings({
          name: data.name || '',
          company: data.company || '',
          phone: data.phone || '',
          address: data.address || '',
          gstNumber: data.gstNumber || '',
          currency: data.currency || 'USD',
          invoicePrefix: data.invoicePrefix || 'INV',
          defaultTerms: data.defaultTerms || 'Payment due within 30 days',
          defaultNotes: data.defaultNotes || 'Thank you for your business!',
          defaultGstRate: data.defaultGstRate ?? 18,
          defaultTaxRate: data.defaultTaxRate ?? 0,
          emailNotifications: data.emailNotifications ?? true,
          reminderEmails: data.reminderEmails ?? true,
          reminderDays: data.reminderDays || 7,
          autoGenerateNumbers: data.autoGenerateNumbers ?? true,
          aiProvider: data.aiProvider || 'gemini',
          aiApiKey: data.aiApiKey || '',
          aiModel: data.aiModel || 'gemini-2.0-flash',
          aiBaseUrl: data.aiBaseUrl || '',
          avatar: data.avatar || '',
        });
      }
    } catch (error) {
      console.error('Error fetching settings:', error);
    } finally {
      setLoading(false);
    }
  }, [session?.access_token]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleSave = async () => {
    const token =
      session?.access_token ||
      (typeof window !== 'undefined' ? localStorage.getItem('auth-token') : null);
    if (!token) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to save your settings.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch('/api/user/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      const data = await response.json();

      if (response.ok) {
        await refreshUser();
        toast({
          title: 'Settings Saved',
          description: 'Your preferences have been updated across your account.',
        });
      } else {
        throw new Error(data.details || data.error || 'Failed to save settings');
      }
    } catch (error: any) {
      toast({
        title: 'Error Saving Settings',
        description: error.message || 'Failed to save settings. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof Settings, value: string | number | boolean) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast({
        title: 'File Too Large',
        description: 'Logo file size must be less than 2MB.',
        variant: 'destructive',
      });
      return;
    }

    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = session?.access_token;
      const res = await fetch('/api/upload/logo', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        handleInputChange('avatar', data.url);
        toast({
          title: 'Logo Uploaded',
          description: 'Company logo uploaded. Click Save Changes to persist.',
        });
      } else {
        const errData = await res.json();
        throw new Error(errData.error || 'Failed to upload logo');
      }
    } catch (error: any) {
      toast({
        title: 'Upload Failed',
        description: error.message || 'Could not upload logo',
        variant: 'destructive',
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleTestAiKey = async () => {
    if (!settings.aiApiKey) {
      toast({
        title: 'Missing API Key',
        description: 'Please enter an API key first before testing connection.',
        variant: 'destructive',
      });
      return;
    }

    setTestingAi(true);
    try {
      const token = session?.access_token || localStorage.getItem('auth-token');
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/ai/enhance', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          text: 'Thank you for your business!',
          mode: 'formal',
          provider: settings.aiProvider,
          apiKey: settings.aiApiKey.trim(),
          model: settings.aiModel.trim(),
          baseUrl: settings.aiBaseUrl.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        toast({
          title: 'AI Connection Verified',
          description: `Connected to ${settings.aiProvider.toUpperCase()} (${settings.aiModel || 'default'}).`,
        });
      } else {
        throw new Error(data.details || data.error || 'Failed to verify AI provider connection');
      }
    } catch (error: any) {
      toast({
        title: 'AI Connection Failed',
        description: error.message || 'Verification failed. Check your API key and provider.',
        variant: 'destructive',
      });
    } finally {
      setTestingAi(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[420px]">
        <div className="text-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin mx-auto text-zinc-400" />
          <p className="text-xs text-zinc-400">Loading settings...</p>
        </div>
      </div>
    );
  }

  const activeProviderDefaults = PROVIDER_DEFAULTS[settings.aiProvider] || PROVIDER_DEFAULTS.gemini;

  return (
    <div className="workspace-page max-w-none mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white">Settings</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Manage your profile, business tax details, invoice defaults, and BYOK AI keys
          </p>
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-white text-zinc-950 hover:bg-zinc-200 rounded-lg text-xs font-medium h-10 px-5 shrink-0"
        >
          {saving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="runey-settings-layout">
        <TabsList className="runey-settings-nav">{settingsNavigation.map(item => { const Icon=item.icon; return <TabsTrigger key={item.id} value={item.id} className="runey-settings-link"><Icon className="h-4 w-4"/>{item.label}</TabsTrigger>; })}</TabsList><div className="runey-settings-body">{settingsNavigation.filter(item => !['profile','business','invoices','notifications','ai'].includes(item.id)).map(item => <TabsContent key={item.id} value={item.id} className="mt-0"><RuneySettingsSection section={item.id}/></TabsContent>)}

        {/* Profile Tab */}
        <TabsContent value="profile" className="space-y-6 mt-0">
          <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <MacIcon icon={User} tint="blue" size="md" />
                <div>
                  <CardTitle className="text-white text-base font-semibold">Profile Information</CardTitle>
                  <CardDescription className="text-zinc-400 text-xs mt-0.5">
                    Your personal account details and company branding avatar
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                <div className="shrink-0">
                  {settings.avatar ? (
                    <img
                      src={settings.avatar}
                      alt={`${settings.company || settings.name || 'Company'} logo`}
                      className="w-16 h-16 rounded-lg object-cover border border-zinc-700"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-zinc-800 border border-zinc-700 text-white font-semibold text-xl flex items-center justify-center">
                      {(settings.name || user?.email || 'U').charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-sm font-semibold text-white">{settings.name || 'Your Name'}</p>
                  <p className="text-xs text-zinc-400">{user?.email}</p>
                  <div className="flex items-center justify-center sm:justify-start gap-2.5 mt-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                      disabled={uploadingLogo}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={uploadingLogo}
                      className="border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs h-9"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {uploadingLogo ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5 mr-1.5" />
                          Upload Photo / Logo
                        </>
                      )}
                    </Button>
                    {settings.avatar && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300 text-xs h-9 hover:bg-red-500/10"
                        onClick={() => handleInputChange('avatar', '')}
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <Separator className="bg-zinc-800/80" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-zinc-400 text-xs">Full Name</Label>
                  <Input
                    id="name"
                    value={settings.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm"
                    placeholder="Your name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="company" className="text-zinc-400 text-xs">Company Name</Label>
                  <Input
                    id="company"
                    value={settings.company}
                    onChange={(e) => handleInputChange('company', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm"
                    placeholder="Your company name"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="phone" className="text-zinc-400 text-xs">Phone Number</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={settings.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm"
                    placeholder="+1 234 567 8900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-zinc-400 text-xs">Account Email</Label>
                  <Input
                    id="email"
                    value={user?.email || ''}
                    disabled
                    className="h-10 text-zinc-500 bg-zinc-950 border-zinc-800/70 cursor-not-allowed text-sm"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Business Tab */}
        <TabsContent value="business" className="space-y-6 mt-0">
          <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <MacIcon icon={Building} tint="indigo" size="md" />
                <div>
                  <CardTitle className="text-white text-base font-semibold">Business Details &amp; Tax</CardTitle>
                  <CardDescription className="text-zinc-400 text-xs mt-0.5">
                    Official business address, tax IDs, and default currency for issued invoices
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="address" className="text-zinc-400 text-xs">Business Address</Label>
                <Textarea
                  id="address"
                  value={settings.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                  rows={3}
                  className="text-white bg-zinc-900 border-zinc-800 text-sm resize-none"
                  placeholder="Street address, City, State, ZIP, Country"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="gstNumber" className="text-zinc-400 text-xs">GST / VAT / EIN Number</Label>
                  <Input
                    id="gstNumber"
                    value={settings.gstNumber}
                    onChange={(e) => handleInputChange('gstNumber', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm"
                    placeholder="e.g. 22AAAAA0000A1Z5"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="currency" className="text-zinc-400 text-xs">Default Invoice Currency</Label>
                  <Select value={settings.currency} onValueChange={(val) => handleInputChange('currency', val)}>
                    <SelectTrigger id="currency" className="h-10 bg-zinc-900 border-zinc-800 text-white text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                      <SelectItem value="USD">USD - US Dollar ($)</SelectItem>
                      <SelectItem value="EUR">EUR - Euro (€)</SelectItem>
                      <SelectItem value="GBP">GBP - British Pound (£)</SelectItem>
                      <SelectItem value="INR">INR - Indian Rupee (₹)</SelectItem>
                      <SelectItem value="AUD">AUD - Australian Dollar (A$)</SelectItem>
                      <SelectItem value="CAD">CAD - Canadian Dollar (C$)</SelectItem>
                      <SelectItem value="SGD">SGD - Singapore Dollar (S$)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="defaultGstRate" className="text-zinc-400 text-xs">Default GST Rate (%)</Label>
                  <Input
                    id="defaultGstRate"
                    type="number"
                    inputMode="decimal"
                    onWheel={(e) => e.currentTarget.blur()}
                    step="0.01"
                    value={settings.defaultGstRate}
                    onChange={(e) =>
                      handleInputChange('defaultGstRate', e.target.value === '' ? 0 : parseFloat(e.target.value))
                    }
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="defaultTaxRate" className="text-zinc-400 text-xs">Default Tax Rate (%)</Label>
                  <Input
                    id="defaultTaxRate"
                    type="number"
                    inputMode="decimal"
                    onWheel={(e) => e.currentTarget.blur()}
                    step="0.01"
                    value={settings.defaultTaxRate}
                    onChange={(e) =>
                      handleInputChange('defaultTaxRate', e.target.value === '' ? 0 : parseFloat(e.target.value))
                    }
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm tabular-nums"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6 mt-0">
          <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <MacIcon icon={SettingsIcon} tint="slate" size="md" />
                <div>
                  <CardTitle className="text-white text-base font-semibold">Invoice Preset Defaults</CardTitle>
                  <CardDescription className="text-zinc-400 text-xs mt-0.5">
                    Configure numbering prefixes, default payment terms, and footer notes
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="invoicePrefix" className="text-zinc-400 text-xs">Invoice Number Prefix</Label>
                  <Input
                    id="invoicePrefix"
                    value={settings.invoicePrefix}
                    onChange={(e) => handleInputChange('invoicePrefix', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm"
                    placeholder="INV"
                  />
                </div>
                <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <div>
                    <Label className="text-xs font-semibold text-white">Auto-Generate Numbers</Label>
                    <p className="text-[11px] text-zinc-400">Increment sequential invoice numbers</p>
                  </div>
                  <Switch
                    checked={settings.autoGenerateNumbers}
                    onCheckedChange={(checked) => handleInputChange('autoGenerateNumbers', checked)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="defaultTerms" className="text-zinc-400 text-xs">Default Terms &amp; Conditions</Label>
                <Textarea
                  id="defaultTerms"
                  value={settings.defaultTerms}
                  onChange={(e) => handleInputChange('defaultTerms', e.target.value)}
                  rows={3}
                  className="text-white bg-zinc-900 border-zinc-800 text-sm resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="defaultNotes" className="text-zinc-400 text-xs">Default Invoice Notes</Label>
                <Textarea
                  id="defaultNotes"
                  value={settings.defaultNotes}
                  onChange={(e) => handleInputChange('defaultNotes', e.target.value)}
                  rows={2}
                  className="text-white bg-zinc-900 border-zinc-800 text-sm resize-none"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6 mt-0">
          <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <MacIcon icon={Mail} tint="amber" size="md" />
                <div>
                  <CardTitle className="text-white text-base font-semibold">Email &amp; Automated Reminders</CardTitle>
                  <CardDescription className="text-zinc-400 text-xs mt-0.5">
                    Configure email dispatch and client reminder schedules
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm font-medium text-white">Email Delivery Notifications</Label>
                  <p className="text-xs text-zinc-400 mt-0.5">Automatically dispatch invoice emails to clients when issued</p>
                </div>
                <Switch
                  checked={settings.emailNotifications}
                  onCheckedChange={(checked) => handleInputChange('emailNotifications', checked)}
                />
              </div>

              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80 flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm font-medium text-white">Automated Payment Reminders</Label>
                  <p className="text-xs text-zinc-400 mt-0.5">Send automated email reminders before and after due dates</p>
                </div>
                <Switch
                  checked={settings.reminderEmails}
                  onCheckedChange={(checked) => handleInputChange('reminderEmails', checked)}
                />
              </div>

              {settings.reminderEmails && (
                <div className="space-y-1.5 p-4 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <Label htmlFor="reminderDays" className="text-zinc-300 text-xs font-medium">
                    Reminder Threshold (Days Before Due Date)
                  </Label>
                  <Input
                    id="reminderDays"
                    type="number"
                    inputMode="numeric"
                    onWheel={(e) => e.currentTarget.blur()}
                    value={settings.reminderDays}
                    onChange={(e) => handleInputChange('reminderDays', parseInt(e.target.value, 10) || 7)}
                    className="h-10 text-white bg-zinc-950 border-zinc-800 text-sm max-w-[180px] tabular-nums"
                  />
                  <p className="text-[11px] text-zinc-400">
                    Send payment reminder this many days before the invoice due date
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* AI & BYOK Tab */}
        <TabsContent value="ai" className="space-y-6 mt-0">
          <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
            <CardHeader className="pb-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <MacIcon icon={Sparkles} tint="purple" size="md" />
                  <div>
                    <CardTitle className="text-white text-base font-semibold">
                      Bring Your Own Key (BYOK) AI
                    </CardTitle>
                    <CardDescription className="text-zinc-400 text-xs mt-0.5">
                      Power invoice drafting, receipt OCR, and text enhancement with your own provider key
                    </CardDescription>
                  </div>
                </div>
                <Badge className="bg-zinc-900 text-zinc-300 border border-zinc-800 text-[11px] font-medium">
                  {settings.aiApiKey ? 'Key Configured' : 'No Key Set'}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="aiProvider" className="text-zinc-400 text-xs">AI Provider</Label>
                <Select
                  value={settings.aiProvider}
                  onValueChange={(p) => {
                    const defaults = PROVIDER_DEFAULTS[p] || PROVIDER_DEFAULTS.gemini;
                    setSettings((prev) => ({
                      ...prev,
                      aiProvider: p,
                      aiModel: defaults.model,
                      aiBaseUrl: '',
                    }));
                  }}
                >
                  <SelectTrigger id="aiProvider" className="h-10 bg-zinc-900 border-zinc-800 text-white text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                    <SelectItem value="gemini">Google Gemini (Recommended)</SelectItem>
                    <SelectItem value="openai">OpenAI (GPT-4o / GPT-4o-mini)</SelectItem>
                    <SelectItem value="claude">Anthropic Claude (Claude 3.5 Sonnet)</SelectItem>
                    <SelectItem value="groq">Groq Cloud (Llama 3.3)</SelectItem>
                    <SelectItem value="openrouter">OpenRouter (200+ Models)</SelectItem>
                    <SelectItem value="deepseek">DeepSeek (V3 / R1)</SelectItem>
                    <SelectItem value="custom">Custom OpenAI-Compatible (Ollama, vLLM)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="aiApiKey" className="text-zinc-400 text-xs">API Key</Label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs text-zinc-400 hover:text-white"
                    onClick={() => setShowApiKey(!showApiKey)}
                  >
                    {showApiKey ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5 mr-1" />
                        Hide Key
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        Show Key
                      </>
                    )}
                  </Button>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    id="aiApiKey"
                    type={showApiKey ? 'text' : 'password'}
                    value={settings.aiApiKey}
                    onChange={(e) => handleInputChange('aiApiKey', e.target.value)}
                    className="h-10 text-white font-mono bg-zinc-900 border-zinc-800 text-sm flex-1"
                    placeholder={activeProviderDefaults.placeholder}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleTestAiKey}
                    disabled={testingAi}
                    className="h-10 px-4 text-xs font-medium border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-100 shrink-0"
                  >
                    {testingAi ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                        Testing...
                      </>
                    ) : (
                      <>
                        <Zap className="w-3.5 h-3.5 mr-1.5" />
                        Test Connection
                      </>
                    )}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="aiModel" className="text-zinc-400 text-xs">Model Name</Label>
                  <Input
                    id="aiModel"
                    value={settings.aiModel}
                    onChange={(e) => handleInputChange('aiModel', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm font-mono"
                    placeholder={activeProviderDefaults.model}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="aiBaseUrl" className="text-zinc-400 text-xs">
                    Custom Base URL <span className="text-zinc-500">(Optional)</span>
                  </Label>
                  <Input
                    id="aiBaseUrl"
                    value={settings.aiBaseUrl}
                    onChange={(e) => handleInputChange('aiBaseUrl', e.target.value)}
                    className="h-10 text-white bg-zinc-900 border-zinc-800 text-sm font-mono"
                    placeholder={activeProviderDefaults.baseUrl}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
