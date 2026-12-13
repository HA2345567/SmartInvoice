'use client';

import { useEffect, useState } from 'react';
import { Loader2, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import UnifiedInvoiceTemplate from '@/components/invoices/templates/UnifiedInvoiceTemplate';

export function PublicInvoiceClient({ token }: { token: string }) {
  const [invoice, setInvoice] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/invoices/${encodeURIComponent(token)}/public`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Invoice unavailable');
        setInvoice(data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) {
    return (
      <div data-theme="light" className="min-h-[100dvh] bg-[#f7f7f8] flex items-center justify-center">
        <Loader2 className="w-7 h-7 animate-spin text-[#6e79e8]" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div data-theme="light" className="min-h-[100dvh] bg-[#f7f7f8] text-[#08090a] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md rounded-xl bg-white border border-[#d8dbdf] p-8 shadow-sm">
          <h1 className="text-xl font-semibold mb-2">Invoice Unavailable</h1>
          <p className="text-[#5f6b77] text-sm">{error || 'This invoice link is invalid or disabled.'}</p>
        </div>
      </div>
    );
  }

  return (
    <div data-theme="light" className="min-h-[100dvh] bg-[#f7f7f8] text-[#08090a] py-8 px-4">
      <div className="max-w-4xl mx-auto mb-5 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-2.5 text-xs text-[#5f6b77]">
          <span className="font-mono font-medium text-[#08090a]">#{invoice.invoiceNumber}</span>
          <span>&bull;</span>
          <span className="linear-badge uppercase" data-status={invoice.status || 'sent'}>
            {invoice.status || 'sent'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {invoice.paymentLink && invoice.status !== 'paid' && (
            <Button asChild size="sm" className="bg-[#6e79e8] text-white hover:bg-[#5c67d6] font-medium h-10 px-4">
              <a href={invoice.paymentLink} target="_blank" rel="noopener noreferrer">Pay Now</a>
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => window.print()}
            className="border-[#bbc2c9] bg-white text-[#08090a] hover:bg-[#eef0f1] h-10 px-4"
          >
            <Printer className="w-4 h-4 mr-1.5" />
            Print / Save PDF
          </Button>
        </div>
      </div>
      <div className="max-w-4xl mx-auto rounded-xl overflow-hidden shadow-sm border border-[#d8dbdf] bg-white">
        <UnifiedInvoiceTemplate
          data={{
            ...invoice,
            tax: invoice.taxAmount,
            discount: invoice.discountAmount,
            total: invoice.amount,
          }}
          styleId={invoice.theme}
          invoiceType={invoice.invoiceType}
        />
      </div>
    </div>
  );
}
