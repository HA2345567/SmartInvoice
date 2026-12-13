'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { FileText, Building2 } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';

interface InvoiceDetailsCardProps {
  invoiceData: any;
  setInvoiceData: (data: any) => void;
}

export const InvoiceDetailsCard = React.memo(({ invoiceData, setInvoiceData }: InvoiceDetailsCardProps) => {
  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5">
          <MacIcon icon={FileText} tint="indigo" size="sm" />
          <div>
            <CardTitle className="text-white text-sm font-semibold">Invoice &amp; Company Details</CardTitle>
            <CardDescription className="text-zinc-400 text-xs mt-0.5">
              Your business identity, invoice number, and billing dates
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        {/* Your Company / From Section */}
        <div className="rounded-xl bg-zinc-900/50 border border-zinc-800/80 p-3.5 space-y-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Building2 className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
            Your Company (From)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="companyName" className="text-zinc-400 text-[11px]">Company Name</Label>
              <Input
                id="companyName"
                value={invoiceData.companyName || ''}
                onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, companyName: e.target.value }))}
                placeholder="e.g. Acme Studio Inc."
                className="bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="companyEmail" className="text-zinc-400 text-[11px]">Company Email</Label>
              <Input
                id="companyEmail"
                type="email"
                value={invoiceData.companyEmail || ''}
                onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, companyEmail: e.target.value }))}
                placeholder="billing@yourcompany.com"
                className="bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="companyAddress" className="text-zinc-400 text-[11px]">Company Address</Label>
              <Input
                id="companyAddress"
                value={invoiceData.companyAddress || ''}
                onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, companyAddress: e.target.value }))}
                placeholder="123 Market St, City"
                className="bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="companyGST" className="text-zinc-400 text-[11px]">Tax / GST / EIN</Label>
              <Input
                id="companyGST"
                value={invoiceData.companyGST || ''}
                onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, companyGST: e.target.value }))}
                placeholder="Optional Tax ID"
                className="bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Invoice Number & Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="invoiceNumber" className="text-zinc-400 text-[11px]">Invoice Number</Label>
            <Input
              id="invoiceNumber"
              value={invoiceData.invoiceNumber}
              onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, invoiceNumber: e.target.value }))}
              placeholder="Auto-generated"
              className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="date" className="text-zinc-400 text-[11px]">Invoice Date</Label>
            <Input
              id="date"
              type="date"
              value={invoiceData.date}
              onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, date: e.target.value }))}
              className="bg-zinc-900 border-zinc-800 text-white h-9 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="dueDate" className="text-zinc-400 text-[11px]">Due Date *</Label>
            <Input
              id="dueDate"
              type="date"
              value={invoiceData.dueDate}
              onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, dueDate: e.target.value }))}
              className="bg-zinc-900 border-zinc-800 text-white h-9 text-xs"
              required
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

InvoiceDetailsCard.displayName = 'InvoiceDetailsCard';
