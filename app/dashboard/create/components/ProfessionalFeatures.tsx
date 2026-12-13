'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ShieldCheck } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';

interface ProfessionalFeaturesProps {
  user: any;
  token: string;
  invoiceData: any;
  setInvoiceData: (data: any) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  toast: any;
}

export const ProfessionalFeatures = React.memo(({
  invoiceData,
  setInvoiceData,
}: ProfessionalFeaturesProps) => {
  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2.5 text-sm font-semibold">
          <MacIcon icon={ShieldCheck} tint="green" size="sm" />
          White-Label &amp; Branding
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="flex items-center justify-between p-3 bg-zinc-900/60 rounded-lg border border-zinc-800/80">
          <div className="space-y-0.5">
            <Label className="text-zinc-100 text-xs font-medium">White-Label Mode</Label>
            <p className="text-[11px] text-zinc-400">Remove &ldquo;Generated with SmartInvoice&rdquo; footer</p>
          </div>
          <Switch
            checked={invoiceData.whiteLabelMode}
            onCheckedChange={(checked) => {
              setInvoiceData((prev: any) => ({ ...prev, whiteLabelMode: checked }));
            }}
          />
        </div>
      </CardContent>
    </Card>
  );
});

ProfessionalFeatures.displayName = 'ProfessionalFeatures';
