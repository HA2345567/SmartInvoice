import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthUser } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { invalidateUserCache } from '@/lib/auth';
import { getProviderDefaults, validateAIBaseUrl } from '@/lib/gemini';

const UpdateSettingsSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  company: z.string().trim().max(200).nullable().optional(),
  phone: z.string().trim().max(64).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  gstNumber: z.string().trim().max(64).nullable().optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  invoicePrefix: z.string().trim().min(1).max(20).optional(),
  defaultTerms: z.string().max(5000).nullable().optional(),
  defaultNotes: z.string().max(5000).nullable().optional(),
  defaultGstRate: z.coerce.number().finite().min(0).max(100).optional(),
  defaultTaxRate: z.coerce.number().finite().min(0).max(100).optional(),
  emailNotifications: z.boolean().optional(),
  reminderEmails: z.boolean().optional(),
  reminderDays: z.coerce.number().int().min(1).max(365).optional(),
  autoGenerateNumbers: z.boolean().optional(),
  aiProvider: z.string().trim().min(1).max(40).optional(),
  aiApiKey: z.string().max(500).optional(),
  aiModel: z.string().trim().min(1).max(120).optional(),
  aiBaseUrl: z.string().trim().max(500).optional(),
  avatar: z.string().trim().max(2_800_000).refine(
    (v) => /^https?:\/\//i.test(v) || /^data:image\/(png|jpeg|webp|gif);base64,/i.test(v),
    'Invalid avatar URL'
  ).nullable().optional().or(z.literal('')),
});

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const profile = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (!profile) {
      return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 404 });
    }

    const settings = {
      id: profile.id,
      email: profile.email,
      name: profile.name,
      company: profile.company,
      avatar: profile.avatar,
      phone: profile.phone,
      address: profile.address,
      gstNumber: profile.gstNumber,
      currency: profile.currency || 'USD',
      invoicePrefix: profile.invoicePrefix || 'INV',
      defaultTerms: profile.defaultTerms || 'Payment due within 30 days',
      defaultNotes: profile.defaultNotes || 'Thank you for your business!',
      defaultGstRate: profile.defaultGstRate !== null ? Number(profile.defaultGstRate) : 18,
      defaultTaxRate: profile.defaultTaxRate !== null ? Number(profile.defaultTaxRate) : 0,
      emailNotifications: profile.emailNotifications ?? true,
      reminderEmails: profile.reminderEmails ?? true,
      reminderDays: profile.reminderDays ?? 7,
      autoGenerateNumbers: profile.autoGenerateNumbers ?? true,
      aiProvider: profile.aiProvider || 'gemini',
      aiApiKey: profile.aiApiKey ? `••••••••${profile.aiApiKey.slice(-4)}` : '',
      hasAiApiKey: Boolean(profile.aiApiKey),
      aiModel: profile.aiModel || getProviderDefaults(profile.aiProvider || 'gemini').defaultModel,
      aiBaseUrl: profile.aiBaseUrl || '',
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };

    return NextResponse.json(settings, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      },
    });
  } catch (error) {
    console.error('Get settings error:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await getAuthUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const raw = await request.json().catch(() => null);
    const parsed = UpdateSettingsSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid settings payload' },
        { status: 400 }
      );
    }
    const data = parsed.data;
    const current = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (!current) {
      return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
    }

    const now = new Date().toISOString();
    const defaultGstRate = data.defaultGstRate ?? Number(current.defaultGstRate ?? 18);
    const defaultTaxRate = data.defaultTaxRate ?? Number(current.defaultTaxRate ?? 0);

    let validatedBaseUrl = current.aiBaseUrl ?? '';
    if (typeof data.aiBaseUrl === 'string') {
      try {
        validatedBaseUrl = validateAIBaseUrl(data.aiBaseUrl);
      } catch (urlErr: any) {
        return NextResponse.json(
          { error: urlErr?.message || 'Invalid AI Base URL' },
          { status: 400 }
        );
      }
    }

    const incomingKey = typeof data.aiApiKey === 'string' ? data.aiApiKey.trim() : undefined;
    const nextAiApiKey =
      incomingKey === undefined || incomingKey.startsWith('••••')
        ? (current.aiApiKey ?? '')
        : incomingKey;

    const nextProvider = data.aiProvider ?? current.aiProvider ?? 'gemini';
    const nextModel = data.aiModel ?? current.aiModel ?? getProviderDefaults(nextProvider).defaultModel;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        name: data.name ?? current.name ?? user.name ?? '',
        company: data.company ?? current.company ?? '',
        phone: data.phone ?? current.phone ?? '',
        address: data.address ?? current.address ?? '',
        gstNumber: data.gstNumber ?? current.gstNumber ?? '',
        currency: data.currency ?? current.currency ?? 'USD',
        invoicePrefix: data.invoicePrefix ?? current.invoicePrefix ?? 'INV',
        defaultTerms: data.defaultTerms ?? current.defaultTerms ?? 'Payment due within 30 days',
        defaultNotes: data.defaultNotes ?? current.defaultNotes ?? 'Thank you for your business!',
        defaultGstRate,
        defaultTaxRate,
        emailNotifications: Boolean(data.emailNotifications ?? current.emailNotifications ?? true),
        reminderEmails: Boolean(data.reminderEmails ?? current.reminderEmails ?? true),
        reminderDays: data.reminderDays ?? current.reminderDays ?? 7,
        autoGenerateNumbers: Boolean(data.autoGenerateNumbers ?? current.autoGenerateNumbers ?? true),
        aiProvider: nextProvider,
        aiApiKey: nextAiApiKey,
        aiModel: nextModel,
        aiBaseUrl: validatedBaseUrl,
        avatar: data.avatar !== undefined ? (data.avatar || null) : (current.avatar ?? null),
        updatedAt: now,
      },
    });

    invalidateUserCache(user.id);

    return NextResponse.json({ success: true, message: 'Settings updated successfully' });
  } catch (error: any) {
    console.error('Update settings error:', error);
    return NextResponse.json(
      { error: 'Failed to update settings' },
      { status: 500 }
    );
  }
}
