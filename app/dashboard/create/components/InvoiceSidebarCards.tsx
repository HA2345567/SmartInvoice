'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Eye, Download, Calculator } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';

interface InvoiceSidebarProps {
  invoiceData: any;
  setInvoiceData: (data: any) => void;
  totals: any;
  handlePreviewInModal: () => void;
  handlePreview: () => void;
  loading: boolean;
  previewLoading: boolean;
}

export const InvoiceSidebarCards = React.memo(({
  invoiceData,
  setInvoiceData,
  totals,
  handlePreviewInModal,
  handlePreview,
  loading,
  previewLoading,
}: InvoiceSidebarProps) => {
  const currency = invoiceData.clientCurrency || '$';

  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-white text-sm font-semibold flex items-center gap-2">
          <MacIcon icon={Calculator} tint="green" size="sm" />
          Tax, Discount &amp; Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="taxRate" className="text-zinc-400 text-xs">Tax Rate (%)</Label>
            <Input
              id="taxRate"
              type="number"
              inputMode="decimal"
              onWheel={(e) => e.currentTarget.blur()}
              value={invoiceData.taxRate}
              onChange={(e: any) =>
                setInvoiceData((prev: any) => ({ ...prev, taxRate: parseFloat(e.target.value) || 0 }))
              }
              min="0"
              max="100"
              step="0.01"
              placeholder="0"
              className="bg-zinc-900 border-zinc-800 text-white h-9 text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="discountRate" className="text-zinc-400 text-xs">Discount (%)</Label>
            <Input
              id="discountRate"
              type="number"
              inputMode="decimal"
              onWheel={(e) => e.currentTarget.blur()}
              value={invoiceData.discountRate}
              onChange={(e: any) =>
                setInvoiceData((prev: any) => ({ ...prev, discountRate: parseFloat(e.target.value) || 0 }))
              }
              min="0"
              max="100"
              step="0.01"
              placeholder="0"
              className="bg-zinc-900 border-zinc-800 text-white h-9 text-sm"
            />
          </div>
        </div>

        <div className="rounded-lg bg-zinc-900/70 border border-zinc-800/80 p-3.5 space-y-2 text-xs">
          <div className="flex justify-between text-zinc-400">
            <span>Subtotal</span>
            <span className="tabular-nums text-zinc-200">{currency}{totals.subtotal.toFixed(2)}</span>
          </div>

          {invoiceData.discountRate > 0 && (
            <div className="flex justify-between text-zinc-400">
              <span>Discount ({invoiceData.discountRate}%)</span>
              <span className="tabular-nums text-red-400">-{currency}{totals.discountAmount.toFixed(2)}</span>
            </div>
          )}

          {invoiceData.taxRate > 0 && (
            <div className="flex justify-between text-zinc-400">
              <span>Tax ({invoiceData.taxRate}%)</span>
              <span className="tabular-nums text-zinc-200">{currency}{totals.taxAmount.toFixed(2)}</span>
            </div>
          )}

          <Separator className="bg-zinc-800 my-1" />

          <div className="flex justify-between text-sm font-semibold text-white pt-0.5">
            <span>Total Due</span>
            <span className="tabular-nums">{currency}{totals.total.toFixed(2)}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={handlePreviewInModal}
            disabled={loading || previewLoading}
            className="border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs h-9"
          >
            <Eye className="w-3.5 h-3.5 mr-1.5" />
            Quick Preview
          </Button>
          <Button
            type="button"
            onClick={handlePreview}
            disabled={loading || previewLoading}
            className="bg-white text-zinc-950 hover:bg-zinc-200 text-xs h-9 font-medium"
          >
            <Download className="w-3.5 h-3.5 mr-1.5" />
            {previewLoading ? 'Generating...' : 'Download PDF'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
});

InvoiceSidebarCards.displayName = 'InvoiceSidebarCards';
