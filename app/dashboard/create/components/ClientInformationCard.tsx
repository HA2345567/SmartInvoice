'use client';

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';
import { AiClientSelector } from '@/components/ai/smart-inputs/AiClientSelector';

interface ClientInformationCardProps {
  invoiceData: any;
  setInvoiceData: (data: any) => void;
  clients: any[];
  selectClient: (client: any) => void;
  clientSearch: string;
  handleClientSearch: (value: string) => void;
}

export const ClientInformationCard = React.memo(({
  invoiceData,
  setInvoiceData,
  clients,
  selectClient,
  clientSearch,
  handleClientSearch,
}: ClientInformationCardProps) => {
  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2.5">
          <MacIcon icon={User} tint="purple" size="sm" />
          <div>
            <CardTitle className="text-white text-sm font-semibold">Client Information (Bill To)</CardTitle>
            <CardDescription className="text-zinc-400 text-xs mt-0.5">
              Select an existing client or enter billing details
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="space-y-1.5">
          <Label htmlFor="clientSearch" className="text-zinc-400 text-xs">Client Name *</Label>
          <AiClientSelector
            clients={clients}
            onSelect={selectClient}
            value={clientSearch}
            onChange={handleClientSearch}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="clientEmail" className="text-zinc-400 text-xs">Client Email *</Label>
            <Input
              id="clientEmail"
              type="email"
              value={invoiceData.clientEmail}
              onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, clientEmail: e.target.value }))}
              placeholder="client@example.com"
              className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientCompany" className="text-zinc-400 text-xs">Company</Label>
            <Input
              id="clientCompany"
              value={invoiceData.clientCompany}
              onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, clientCompany: e.target.value }))}
              placeholder="Company name (optional)"
              className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="clientAddress" className="text-zinc-400 text-xs">Client Address</Label>
          <Textarea
            id="clientAddress"
            value={invoiceData.clientAddress}
            onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, clientAddress: e.target.value }))}
            placeholder="Street address, city, state, postal code"
            rows={2}
            className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 text-xs resize-none"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="clientGST" className="text-zinc-400 text-xs">GST / VAT Number</Label>
            <Input
              id="clientGST"
              value={invoiceData.clientGST}
              onChange={(e: any) => setInvoiceData((prev: any) => ({ ...prev, clientGST: e.target.value }))}
              placeholder="Optional Tax ID"
              className="bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-600 h-9 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientCurrency" className="text-zinc-400 text-xs">Currency</Label>
            <Select
              value={invoiceData.clientCurrency}
              onValueChange={(value) => setInvoiceData((prev: any) => ({ ...prev, clientCurrency: value }))}
            >
              <SelectTrigger className="bg-zinc-900 border-zinc-800 text-white h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                <SelectItem value="$">USD ($) - US Dollar</SelectItem>
                <SelectItem value="€">EUR (€) - Euro</SelectItem>
                <SelectItem value="£">GBP (£) - British Pound</SelectItem>
                <SelectItem value="₹">INR (₹) - Indian Rupee</SelectItem>
                <SelectItem value="¥">JPY (¥) - Japanese Yen</SelectItem>
                <SelectItem value="C$">CAD (C$) - Canadian Dollar</SelectItem>
                <SelectItem value="A$">AUD (A$) - Australian Dollar</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

ClientInformationCard.displayName = 'ClientInformationCard';
