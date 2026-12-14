// lib/templates/schema.ts
// Versioned JSON schema for invoice templates and safe user customization.

import { z } from 'zod';

export const VETTED_FONT_PAIRS = ['sans-clean', 'editorial-serif', 'technical-mono'] as const;
export type VettedFontPair = (typeof VETTED_FONT_PAIRS)[number];

export const FONT_STACKS: Record<VettedFontPair, { display: string; body: string; mono: string }> = {
  'sans-clean': {
    display: "'Archivo', 'Plus Jakarta Sans', sans-serif",
    body: "'Plus Jakarta Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
  },
  'editorial-serif': {
    display: "'Georgia', 'Times New Roman', serif",
    body: "'Plus Jakarta Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
  },
  'technical-mono': {
    display: "'JetBrains Mono', monospace",
    body: "'Plus Jakarta Sans', sans-serif",
    mono: "'JetBrains Mono', monospace",
  },
};

export const TemplateTokensSchema = z.object({
  fontPair: z.enum(VETTED_FONT_PAIRS),
  baseFontPt: z.number().min(8).max(12).default(9.5),
  totalScale: z.number().min(1.5).max(3.5).default(2.4),
  ink: z.string().regex(/^#[0-9a-fA-F]{6}$/),       // Near-black, never pure #000000
  muted: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  rule: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  ruleWeightPt: z.number().min(0.5).max(1.5).default(0.5),
  accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  surface: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#FFFFFF'),
  zebraBg: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  cornerRadiusPx: z.number().min(0).max(8).default(0),
  pageMarginMm: z.number().min(12).max(25).default(16),
  density: z.enum(['compact', 'comfortable', 'spacious']).default('comfortable'),
});

export const TemplateSlotsSchema = z.object({
  header: z.enum(['split', 'stacked', 'minimal']),
  logoPlacement: z.enum(['top-left', 'top-center', 'hidden']).default('top-left'),
  parties: z.enum(['two-column', 'boxed-grid']),
  table: z.enum(['hairline', 'zebra', 'bordered']),
  totals: z.enum(['right-aligned', 'summary-box']),
  numberAlignment: z.enum(['right', 'tabular-right']).default('tabular-right'),
});

export const TemplateDefinitionSchema = z.object({
  id: z.string().min(1),
  version: z.string().min(1),
  name: z.string().min(1),
  archetype: z.string().min(1),
  description: z.string().min(1),
  tokens: TemplateTokensSchema,
  slots: TemplateSlotsSchema,
});

export type TemplateDefinition = z.infer<typeof TemplateDefinitionSchema>;

export const BrandSettingsSchema = z.object({
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  fontPair: z.enum(VETTED_FONT_PAIRS).optional(),
  showLogo: z.boolean().default(true),
  showNotes: z.boolean().default(true),
  showPaymentInstructions: z.boolean().default(true),
  footerText: z.string().max(180).optional(),
  paperSize: z.enum(['A4', 'Letter']).default('A4'),
});

export type BrandSettings = z.input<typeof BrandSettingsSchema>;
