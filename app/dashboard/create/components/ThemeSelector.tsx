'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Sparkles } from 'lucide-react';
import { MacIcon } from '@/components/ui/mac-icon';
import { DESIGN_STYLES, StyleDefinition } from '@/components/invoices/config/styleConfig';

interface ThemeSelectorProps {
  invoiceData: any;
  setInvoiceData: (data: any) => void;
  themeSchemes: any;
}

const CATEGORIES: Array<{ id: 'all' | StyleDefinition['category']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'tech', label: 'Tech' },
  { id: 'finance', label: 'Finance' },
  { id: 'creative', label: 'Modern' },
  { id: 'pastel', label: 'Editorial' },
  { id: 'ecommerce', label: 'Commerce' },
  { id: 'productivity', label: 'Productivity' },
];

export const ThemeSelector = React.memo(({ invoiceData, setInvoiceData, themeSchemes }: ThemeSelectorProps) => {
  const [category, setCategory] = useState<'all' | StyleDefinition['category']>('all');

  const filteredThemes = useMemo(() => {
    if (category === 'all') return DESIGN_STYLES;
    return DESIGN_STYLES.filter((s) => s.category === category);
  }, [category]);

  const updateTheme = (theme: string) => {
    setInvoiceData((prev: any) => ({
      ...prev,
      theme,
      customColors: themeSchemes[theme] || prev.customColors,
    }));
  };

  const updateColor = (key: string, value: string) => {
    setInvoiceData((prev: any) => ({
      ...prev,
      customColors: { ...prev.customColors, [key]: value },
    }));
  };

  return (
    <Card className="bg-dashboard-surface border-zinc-800/80 rounded-xl shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="text-white flex items-center gap-2 text-sm font-semibold">
          <MacIcon icon={Sparkles} tint="purple" size="sm" />
          Theme &amp; Brand Colors ({DESIGN_STYLES.length})
        </CardTitle>
        <CardDescription className="text-zinc-400 text-xs">
          Pick an enterprise or modern archetype, then fine-tune colors below
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                category === cat.id
                  ? 'bg-white text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400 hover:text-zinc-200 border border-zinc-800'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-60 overflow-y-auto pr-1">
          {filteredThemes.map((style) => {
            const scheme = themeSchemes[style.id] || { primary: '#000000', secondary: '#333333' };
            const active = invoiceData.theme === style.id;
            return (
              <button
                type="button"
                key={style.id}
                onClick={() => updateTheme(style.id)}
                className={`text-left rounded-lg border p-2.5 transition-all ${
                  active
                    ? 'border-white bg-zinc-800/80 ring-1 ring-white/20'
                    : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center gap-1.5 mb-1.5">
                  <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: scheme.primary }} />
                  <span className="w-3 h-3 rounded-full border border-white/20" style={{ backgroundColor: scheme.secondary }} />
                </div>
                <span className="text-[11px] font-medium text-zinc-100 block truncate">{style.name}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800/80">
          {Object.entries(invoiceData.customColors || {}).map(([key, value]: [string, any]) => (
            <div key={key} className="space-y-1">
              <Label className="text-zinc-400 text-[11px] capitalize">{key}</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={value}
                  onChange={(e) => updateColor(key, e.target.value)}
                  className="w-7 h-7 rounded border border-zinc-700 bg-transparent cursor-pointer shrink-0"
                />
                <Input
                  value={value}
                  onChange={(e) => updateColor(key, e.target.value)}
                  className="bg-zinc-900 border-zinc-800 text-zinc-200 text-[11px] h-7 font-mono"
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
});

ThemeSelector.displayName = 'ThemeSelector';
