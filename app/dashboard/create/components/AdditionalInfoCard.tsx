'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { StickyNote } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';
import { AiInvoiceDescription } from '@/components/ai/smart-inputs/AiInvoiceDescription';

interface AdditionalInfoCardProps {
  invoiceData: any;
  setInvoiceData: (data: any) => void;
}

export const AdditionalInfoCard = React.memo(({ invoiceData, setInvoiceData }: AdditionalInfoCardProps) => {
  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5">
          <MacIcon icon={StickyNote} tint="slate" size="sm" />
          <div>
            <CardTitle className="text-white text-sm font-semibold">Notes, Terms &amp; Payment Link</CardTitle>
            <CardDescription className="text-zinc-400 text-xs mt-0.5">
              Remittance instructions, memo, and online payment URL
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="space-y-1.5">
          <Label htmlFor="notes" className="text-zinc-400 text-xs">Notes / Memo</Label>
          <AiInvoiceDescription
            value={invoiceData.notes}
            onChange={(val: any) => setInvoiceData((prev: any) => ({ ...prev, notes: val }))}
            placeholder="Thank you for your business!"
            className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500 text-xs"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="terms" className="text-zinc-400 text-xs">Terms &amp; Conditions</Label>
          <AiInvoiceDescription
            value={invoiceData.terms}
            onChange={(val: any) => setInvoiceData((prev: any) => ({ ...prev, terms: val }))}
            placeholder="Payment due within 30 days"
            className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500 text-xs"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="paymentLink" className="text-zinc-400 text-xs">Payment Link (Optional)</Label>
          <Input
            id="paymentLink"
            value={invoiceData.paymentLink}
            onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, paymentLink: e.target.value }))}
            placeholder="https://pay.yourcompany.com/inv-001"
            className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
          />
        </div>
      </CardContent>
    </Card>
  );
});

AdditionalInfoCard.displayName = 'AdditionalInfoCard';
