'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, Trash2, Package } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';
import { InvoiceItem } from '@/types/invoice';

interface InvoiceItemsCardProps {
  invoiceData: any;
  addItem: () => void;
  updateItem: (id: string, field: keyof InvoiceItem, value: string | number) => void;
  removeItem: (id: string) => void;
  fetchItemSuggestions: (query: string) => void;
  itemSuggestions: any[];
  setItemSuggestions: (suggestions: any[]) => void;
}

export const InvoiceItemsCard = React.memo(({
  invoiceData,
  addItem,
  updateItem,
  removeItem,
  fetchItemSuggestions,
  itemSuggestions,
  setItemSuggestions,
}: InvoiceItemsCardProps) => {
  const currency = invoiceData.clientCurrency || '$';

  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <MacIcon icon={Package} tint="blue" size="sm" />
            <div>
              <div className="flex items-center gap-2">
                <CardTitle className="text-white text-sm font-semibold">Invoice Items</CardTitle>
                <span className="px-1.5 py-0.5 rounded-md text-[10px] font-medium bg-zinc-900 text-zinc-400 border border-zinc-800 tabular-nums">
                  {invoiceData.items.length}
                </span>
              </div>
              <CardDescription className="text-zinc-400 text-xs mt-0.5">
                Add products, deliverables, or billable services
              </CardDescription>
            </div>
          </div>
          <Button
            type="button"
            onClick={addItem}
            size="sm"
            className="bg-white text-zinc-950 hover:bg-zinc-200 text-xs h-8 px-3 rounded-lg font-medium shrink-0"
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" strokeWidth={2} />
            Add Item
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-0">
        {invoiceData.items.map((item: any, index: number) => (
          <div
            key={item.id}
            className="rounded-xl bg-zinc-900/50 border border-zinc-800/80 hover:border-zinc-700/80 transition-colors p-3.5 space-y-3"
          >
            {/* Row 1: Item # + Description + Delete */}
            <div className="flex items-start gap-2.5">
              <span className="mt-2 w-6 h-6 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400 flex items-center justify-center shrink-0 tabular-nums">
                {index + 1}
              </span>

              <div className="flex-1 min-w-0 relative">
                <Label htmlFor={`description-${item.id}`} className="sr-only">
                  Description
                </Label>
                <Input
                  id={`description-${item.id}`}
                  value={item.description}
                  onChange={(e: any) => {
                    updateItem(item.id, 'description', e.target.value);
                    fetchItemSuggestions(e.target.value);
                  }}
                  placeholder="Product or service description..."
                  className="bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-500 h-9 text-sm focus-visible:ring-1 focus-visible:ring-zinc-600"
                  required
                />
                {itemSuggestions.length > 0 && item.description && (
                  <div className="absolute z-20 w-full mt-1 bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl max-h-40 overflow-y-auto">
                    {itemSuggestions.map((suggestion: any, idx: number) => (
                      <button
                        type="button"
                        key={idx}
                        className="w-full text-left px-3 py-2 hover:bg-zinc-900 text-xs text-zinc-200 transition-colors"
                        onClick={() => {
                          updateItem(item.id, 'description', suggestion.description);
                          setItemSuggestions([]);
                        }}
                      >
                        {suggestion.description}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {invoiceData.items.length > 1 && (
                <Button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove item ${index + 1}`}
                  className="h-9 w-9 text-zinc-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg shrink-0"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              )}
            </div>

            {/* Row 2: Qty | Rate | Amount */}
            <div className="grid grid-cols-3 gap-2.5 pl-8">
              <div className="space-y-1">
                <Label htmlFor={`quantity-${item.id}`} className="text-[11px] font-medium text-zinc-400">
                  Qty
                </Label>
                <Input
                  id={`quantity-${item.id}`}
                  type="number"
                  inputMode="decimal"
                  onWheel={(e) => e.currentTarget.blur()}
                  value={item.quantity}
                  onChange={(e: any) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 0)}
                  min="0"
                  step="0.01"
                  className="bg-zinc-950/80 border-zinc-800 text-white h-8 text-xs tabular-nums focus-visible:ring-1 focus-visible:ring-zinc-600"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor={`rate-${item.id}`} className="text-[11px] font-medium text-zinc-400">
                  Rate
                </Label>
                <div className="relative">
                  <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-zinc-400 select-none">
                    {currency}
                  </span>
                  <Input
                    id={`rate-${item.id}`}
                    type="number"
                    inputMode="decimal"
                    onWheel={(e) => e.currentTarget.blur()}
                    value={item.rate || ''}
                    onChange={(e: any) => updateItem(item.id, 'rate', parseFloat(e.target.value) || 0)}
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    className="bg-zinc-950/80 border-zinc-800 text-white placeholder:text-zinc-600 h-8 pl-6 text-xs tabular-nums focus-visible:ring-1 focus-visible:ring-zinc-600"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px] font-medium text-zinc-400">Amount</Label>
                <div className="h-8 px-2.5 rounded-md bg-zinc-950/60 border border-zinc-800/80 flex items-center justify-between text-xs tabular-nums">
                  <span className="text-zinc-500">{currency}</span>
                  <span className="font-semibold text-zinc-100">
                    {Number(item.amount || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}

        <button
          type="button"
          onClick={addItem}
          className="w-full py-2.5 rounded-xl border border-dashed border-zinc-800 hover:border-zinc-700 hover:bg-zinc-900/40 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors flex items-center justify-center gap-1.5"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={1.75} />
          Add another line item
        </button>
      </CardContent>
    </Card>
  );
});

InvoiceItemsCard.displayName = 'InvoiceItemsCard';
