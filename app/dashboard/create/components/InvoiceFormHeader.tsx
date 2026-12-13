'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Save, Send, Layout, Download, Sparkles } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

interface InvoiceFormHeaderProps {
  setShowTemplateDialog: (show: boolean) => void;
  handleSimplePDF: () => void;
  handleSave: (status?: 'draft' | 'sent') => void;
  loading: boolean;
}

export const InvoiceFormHeader = React.memo(({
  setShowTemplateDialog,
  handleSimplePDF,
  handleSave,
  loading,
}: InvoiceFormHeaderProps) => {
  const { user } = useAuth();

  return (
    <div className="space-y-4 mb-6">
      {!user && (
        <div className="p-4 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-dashboard-surface border border-zinc-800/90">
          <div className="flex items-center gap-3">
            <MacIcon icon={Sparkles} tint="indigo" size="md" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-white">Free Guest Mode</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  No Sign In Required
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                Fill details below and click <strong className="text-zinc-200">Download Invoice Now</strong> to export your PDF immediately.
              </p>
            </div>
          </div>
          <Link
            href="/auth/signup"
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-100 border border-zinc-800 transition-colors shrink-0"
          >
            Sign Up to Save Cloud History
          </Link>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-white flex items-center gap-2.5">
            <MacIcon icon={Plus} tint="blue" size="md" />
            Create New Invoice
          </h1>
          <p className="text-zinc-400 mt-1 text-xs sm:text-sm">
            Generate a crisp, enterprise-grade PDF invoice in seconds
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowTemplateDialog(true)}
            className="border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-200 text-xs h-9 px-3.5 rounded-lg"
          >
            <Layout className="w-3.5 h-3.5 mr-1.5 text-zinc-400" />
            Templates
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSimplePDF}
            className="border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-200 text-xs h-9 px-3.5 rounded-lg"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-zinc-400" />
            Download PDF
          </Button>
          {user ? (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSave('draft')}
                disabled={loading}
                className="border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 text-zinc-200 text-xs h-9 px-3.5 rounded-lg"
              >
                <Save className="w-3.5 h-3.5 mr-1.5 text-zinc-400" />
                Save Draft
              </Button>
              <Button
                size="sm"
                onClick={() => handleSave('sent')}
                disabled={loading}
                className="bg-white text-zinc-950 hover:bg-zinc-200 text-xs h-9 px-4 rounded-lg font-medium"
              >
                <Send className="w-3.5 h-3.5 mr-1.5" />
                {loading ? 'Creating...' : 'Save & Send'}
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={handleSimplePDF}
              className="bg-white text-zinc-950 hover:bg-zinc-200 font-medium text-xs h-9 px-4 rounded-lg"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Download Invoice Now
            </Button>
          )}
        </div>
      </div>
    </div>
  );
});

InvoiceFormHeader.displayName = 'InvoiceFormHeader';
