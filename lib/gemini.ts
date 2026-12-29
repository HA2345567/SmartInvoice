import axios from 'axios';
import { z } from 'zod';
import { PROMPTS, PromptContext, wrapUntrusted } from './ai-prompts';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { Agent as HttpAgent } from 'node:http';
import { Agent as HttpsAgent } from 'node:https';

const ALLOWED_RECEIPT_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
]);

const CATEGORY_TITLE_MAP: Record<string, string> = {
    software: 'Software',
    travel: 'Travel',
    meals: 'Meals',
    office: 'Office',
    equipment: 'Equipment',
    marketing: 'Marketing',
    professional_services: 'Professional Services',
    utilities: 'Utilities',
    rent: 'Rent',
    insurance: 'Insurance',
    taxes_fees: 'Taxes & Fees',
    other: 'Other',
};

/**
 * Validates custom AI base URLs to prevent SSRF / private-network / metadata access
 * and strips trailing slashes.
 */
export function validateAIBaseUrl(rawUrl: string): string {
    const trimmed = rawUrl.trim().replace(/\/+$/, '');
    if (!trimmed) return '';

    let parsed: URL;
    try {
        parsed = new URL(trimmed);
    } catch {
        throw new Error('Invalid AI base URL format');
    }

    if (parsed.protocol !== 'https:') {
        throw new Error('AI base URL must use HTTPS');
    }
    if (parsed.username || parsed.password) {
        throw new Error('AI base URL must not contain credentials');
    }

    if (parsed.hash || parsed.username || parsed.password) {
        throw new Error('AI base URL cannot contain a fragment or credentials');
    }
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
    const isPrivateOrLocal =
        host === 'localhost' ||
        host === '0.0.0.0' ||
        host === '::1' ||
        host.endsWith('.local') ||
        host.endsWith('.internal') ||
        /^127\./.test(host) ||
        /^10\./.test(host) ||
        /^192\.168\./.test(host) ||
        /^169\.254\./.test(host) ||
        /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
        /^f[cd][0-9a-f]{2}:/i.test(host) ||
        /^fe80:/i.test(host) ||
        isBlockedAddress(host);

    if (isPrivateOrLocal) {
        throw new Error('AI base URL cannot point to localhost or private/metadata network addresses');
    }

    return parsed.toString().replace(/\/+$/, '');
}

function isBlockedIPv4(ip: string): boolean {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return true;
    const [a,b] = parts;
    return a === 0 || a === 10 || a === 127 || a >= 224 ||
        (a === 100 && b >= 64 && b <= 127) ||
        (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19));
}

function ipv6Words(ip: string): number[] | null {
    if (ip.includes('%')) return null;
    const input = ip.toLowerCase();
    let source = input;
    if (source.includes('.')) {
        const idx = source.lastIndexOf(':');
        if (idx < 0) return null;
        const octets = source.slice(idx + 1).split('.').map(Number);
        if (octets.length !== 4 || octets.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return null;
        source = `${source.slice(0, idx)}:${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
    }
    const halves = source.split('::');
    if (halves.length > 2) return null;
    const left = halves[0] ? halves[0].split(':') : [];
    const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
    const missing = 8 - left.length - right.length;
    if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
    const words = [...left, ...Array(missing).fill('0'), ...right].map(w => parseInt(w,16));
    return words.length === 8 && words.every(n => Number.isInteger(n) && n >= 0 && n <= 0xffff) ? words : null;
}

function isBlockedAddress(address: string): boolean {
    const family = isIP(address);
    if (family === 4) return isBlockedIPv4(address);
    if (family !== 6) return false;
    const w = ipv6Words(address);
    if (!w) return true;
    if (w.slice(0,5).every(n => n === 0) && w[5] === 0xffff) return isBlockedIPv4(`${w[6] >> 8}.${w[6] & 255}.${w[7] >> 8}.${w[7] & 255}`);
    // Only globally routable 2000::/3 unicast is permitted. This excludes
    // loopback, link-local, ULA, multicast, unspecified and transition ranges.
    const globalUnicast = (w[0] & 0xe000) === 0x2000;
    if (!globalUnicast) return true;
    if (w[0] === 0x2001 && (w[1] === 0x0db8 || w[1] === 0x0000 || (w[1] >= 0x0002 && w[1] <= 0x01ff))) return true;
    return false;
}

/** Pin validated DNS answers for this request so rebinding cannot redirect a key to a private host. */
export async function postAI(url: string, body: unknown, headers: Record<string,string>) {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') throw new Error('AI endpoint must use HTTPS');
    const addresses = isIP(parsed.hostname.replace(/^\[|\]$/g,''))
        ? [{address: parsed.hostname.replace(/^\[|\]$/g,''), family:isIP(parsed.hostname.replace(/^\[|\]$/g,''))}]
        : await lookup(parsed.hostname,{all:true,verbatim:true});
    if (!addresses.length || addresses.some(row => isBlockedAddress(row.address))) throw new Error('AI endpoint resolves to a private or non-public network address');
    const pinned = addresses[0];
    const pinnedLookup = ((hostname:string, options:any, callback:any) => {
        if (options && typeof options === 'object' && options.all) callback(null, [pinned]);
        else callback(null, pinned.address, pinned.family);
    }) as any;
    const agent = parsed.protocol === 'https:' ? new HttpsAgent({lookup:pinnedLookup}) : new HttpAgent({lookup:pinnedLookup});
    try {
        return await axios.post(url,body,{headers,timeout:30000,maxRedirects:0,proxy:false,httpAgent:agent,httpsAgent:agent});
    } finally { agent.destroy(); }
}

/**
 * Extracts only safe error details without leaking axios request headers/API keys.
 */
export function sanitizeAIError(error: any): string {
    const status = error?.response?.status;
    const providerMsg =
        error?.response?.data?.error?.message ||
        error?.response?.data?.message ||
        error?.message ||
        'AI request failed';
    return status ? `[${status}] ${String(providerMsg)}` : String(providerMsg);
}

export function buildPromptContext(overrides?: Partial<PromptContext>): PromptContext {
    const safeCompany = (overrides?.companyName || 'SmartInvoice Account')
        .replace(/[\r\n<>]/g, ' ')
        .trim()
        .slice(0, 120);
    return {
        companyName: safeCompany || 'SmartInvoice Account',
        currency: overrides?.currency || 'USD',
        locale: overrides?.locale || 'en-US',
        today: overrides?.today || new Date().toISOString().slice(0, 10),
        timezone: overrides?.timezone,
    };
}

const EnhanceOutputSchema = z.object({
    text: z.string().min(1),
    changes: z.array(z.string()).optional(),
    security_flag: z.string().nullable().optional(),
});

const ExpenseScanOutputSchema = z.object({
    is_receipt: z.boolean().default(true),
    vendor: z.string().nullable().default(null),
    date: z.string().nullable().default(null),
    date_ambiguous: z.boolean().default(false),
    amount: z.number().nullable().default(null),
    subtotal: z.number().nullable().default(null),
    tax_amount: z.number().nullable().default(null),
    currency: z.string().nullable().default(null),
    currency_ambiguous: z.boolean().default(false),
    category: z.string().default('other'),
    description: z.string().nullable().default(null),
    payment_method: z.string().nullable().default(null),
    line_items: z.array(z.object({
        description: z.string(),
        amount: z.number(),
    })).default([]),
    confidence: z.number().min(0).max(1).default(0.8),
    field_confidence: z.record(z.string(), z.number()).default({}),
    security_flag: z.string().nullable().optional(),
});

export interface AIConfig {
    provider: string; // 'gemini' | 'openai' | 'claude' | 'groq' | 'openrouter' | 'deepseek' | 'custom'
    apiKey: string;
    model: string;
    baseUrl?: string;
}

export function getProviderDefaults(provider: string) {
    const p = (provider || 'gemini').toLowerCase();
    switch (p) {
        case 'openai':
            return {
                defaultBaseUrl: 'https://api.openai.com/v1',
                defaultModel: 'gpt-4o-mini',
            };
        case 'claude':
            return {
                defaultBaseUrl: 'https://api.anthropic.com/v1',
                defaultModel: 'claude-3-5-sonnet-20241022',
            };
        case 'groq':
            return {
                defaultBaseUrl: 'https://api.groq.com/openai/v1',
                defaultModel: 'llama-3.3-70b-versatile',
            };
        case 'openrouter':
            return {
                defaultBaseUrl: 'https://openrouter.ai/api/v1',
                defaultModel: 'google/gemini-2.5-flash',
            };
        case 'deepseek':
            return {
                defaultBaseUrl: 'https://api.deepseek.com/v1',
                defaultModel: 'deepseek-chat',
            };
        case 'custom':
            return {
                defaultBaseUrl: '',
                defaultModel: 'llama3',
            };
        case 'gemini':
        default:
            return {
                defaultBaseUrl: 'https://generativelanguage.googleapis.com/v1beta/models',
                defaultModel: 'gemini-2.0-flash',
            };
    }
}

export function resolveEffectiveModel(provider: string, model?: string): string {
    const p = (provider || 'gemini').toLowerCase();
    const defaults = getProviderDefaults(p);
    const trimmed = model?.trim();
    if (!trimmed) return defaults.defaultModel;

    // OpenRouter expects vendor-prefixed model IDs (e.g. google/gemini-2.0-flash-001)
    if (p === 'openrouter' && !trimmed.includes('/')) {
        return defaults.defaultModel;
    }
    // Sanity check: if model clearly belongs to Gemini but provider is not Gemini or OpenRouter
    if (trimmed.startsWith('gemini-') && p !== 'gemini' && p !== 'openrouter') {
        return defaults.defaultModel;
    }
    // If model is Claude-specific but provider is not Claude or OpenRouter
    if (trimmed.startsWith('claude-') && p !== 'claude' && p !== 'openrouter') {
        return defaults.defaultModel;
    }
    // If model is GPT-specific but provider is Claude or Gemini
    if (trimmed.startsWith('gpt-') && p !== 'openai' && p !== 'openrouter' && p !== 'custom') {
        return defaults.defaultModel;
    }

    return trimmed;
}

export function resolveEffectiveBaseUrl(provider: string, baseUrl?: string): string {
    const p = (provider || 'gemini').toLowerCase();
    const trimmed = baseUrl?.trim();
    if (trimmed) return validateAIBaseUrl(trimmed);
    return getProviderDefaults(p).defaultBaseUrl;
}

export function resolveProviderEnvKey(provider: string): string {
    switch ((provider || 'gemini').toLowerCase()) {
        case 'openai':
            return process.env.OPENAI_API_KEY || '';
        case 'claude':
            return process.env.ANTHROPIC_API_KEY || '';
        case 'groq':
            return process.env.GROQ_API_KEY || '';
        case 'openrouter':
            return process.env.OPENROUTER_API_KEY || '';
        case 'deepseek':
            return process.env.DEEPSEEK_API_KEY || '';
        case 'custom':
            return process.env.CUSTOM_AI_API_KEY || '';
        case 'gemini':
        default:
            return process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || '';
    }
}

export function resolveUserAIConfig(
    user?: { aiProvider?: string | null; aiApiKey?: string | null; aiModel?: string | null; aiBaseUrl?: string | null } | null,
    dbProfile?: { aiProvider?: string | null; aiApiKey?: string | null; aiModel?: string | null; aiBaseUrl?: string | null } | null,
    overrides?: { provider?: string; apiKey?: string; model?: string; baseUrl?: string }
): AIConfig {
    const provider = (overrides?.provider || user?.aiProvider || dbProfile?.aiProvider || 'gemini').toLowerCase();
    const explicitKey =
        overrides?.apiKey?.trim() ||
        user?.aiApiKey?.trim() ||
        dbProfile?.aiApiKey?.trim() ||
        '';
    if (overrides?.baseUrl?.trim() && !overrides.apiKey?.trim()) {
        throw new Error('A custom AI endpoint requires a non-empty API key in the same request.');
    }
    const apiKey = explicitKey || resolveProviderEnvKey(provider);
    const rawModel = overrides?.model || user?.aiModel || dbProfile?.aiModel || '';
    const rawBaseUrl = overrides?.baseUrl || user?.aiBaseUrl || dbProfile?.aiBaseUrl || '';

    return {
        provider,
        apiKey,
        model: resolveEffectiveModel(provider, rawModel),
        baseUrl: resolveEffectiveBaseUrl(provider, rawBaseUrl),
    };
}

export async function callAI(config: AIConfig, prompt: string, systemInstruction?: string, base64Image?: string, mimeType?: string): Promise<string> {
    const provider = (config.provider || 'gemini').toLowerCase();
    const apiKey = config.apiKey?.trim() || resolveProviderEnvKey(provider);
    const model = resolveEffectiveModel(provider, config.model);
    const baseUrl = resolveEffectiveBaseUrl(provider, config.baseUrl);

    if (!apiKey) {
        throw new Error(`AI API key for ${provider.toUpperCase()} is missing. Please configure it in Settings > AI (BYOK).`);
    }

    if (provider === 'gemini') {
        const activeBaseUrl = baseUrl;
        const activeModel = model;
        const url = `${activeBaseUrl}/${activeModel}:generateContent`;

        const parts: any[] = [];
        if (base64Image && mimeType) {
            parts.push({
                inlineData: {
                    mimeType: mimeType,
                    data: base64Image
                }
            });
        }
        parts.push({ text: prompt });

        const body: any = {
            contents: [{ parts }]
        };

        if (systemInstruction) {
            body.systemInstruction = {
                parts: [{ text: systemInstruction }]
            };
        }

        const response = await postAI(url, body, {
                'x-goog-api-key': apiKey,
                'Content-Type': 'application/json',
        });
        const text = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!text) {
            console.error('Gemini API Error Response:', response.data);
            throw new Error('Invalid response received from Gemini API');
        }
        return text;
    } else if (provider === 'claude' && (!baseUrl || baseUrl.includes('anthropic.com'))) {
        // Native Anthropic Messages API
        const activeBaseUrl = baseUrl;
        const activeModel = model;
        const url = `${activeBaseUrl}/messages`;

        const content: any[] = [];
        if (base64Image && mimeType) {
            content.push({
                type: 'image',
                source: {
                    type: 'base64',
                    media_type: mimeType,
                    data: base64Image
                }
            });
        }
        content.push({ type: 'text', text: prompt });

        const body: any = {
            model: activeModel,
            max_tokens: 2048,
            messages: [{ role: 'user', content }]
        };

        if (systemInstruction) {
            body.system = systemInstruction;
        }

        const response = await postAI(url, body, {
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01',
                'content-type': 'application/json'
        });

        const text = response.data?.content?.[0]?.text;
        if (!text) {
            throw new Error('Invalid response received from Anthropic Claude API');
        }
        return text;
    } else {
        // OpenAI, Groq, OpenRouter, DeepSeek, or Custom OpenAI-Compatible
        const activeBaseUrl = baseUrl;
        const activeModel = model;
        const url = `${activeBaseUrl}/chat/completions`;

        const messages: any[] = [];
        if (systemInstruction) {
            messages.push({ role: 'system', content: systemInstruction });
        }

        if (base64Image && mimeType) {
            messages.push({
                role: 'user',
                content: [
                    { type: 'text', text: prompt },
                    {
                        type: 'image_url',
                        image_url: {
                            url: `data:${mimeType};base64,${base64Image}`
                        }
                    }
                ]
            });
        } else {
            messages.push({ role: 'user', content: prompt });
        }

        const headers: Record<string, string> = {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        };

        if (provider === 'openrouter') {
            headers['HTTP-Referer'] = 'http://localhost:3000';
            headers['X-Title'] = 'SmartInvoice';
        }

        const response = await postAI(url, {
            model: activeModel,
            messages
        }, headers);

        const text = response.data?.choices?.[0]?.message?.content;
        if (!text) {
            console.error('AI API Error Response:', response.data);
            throw new Error(`Invalid response received from ${provider} API`);
        }
        return text;
    }
}

export async function enhanceText(
    config: AIConfig,
    text: string,
    mode: 'formal' | 'friendly' | 'detailed' | 'neutral' | 'firm',
    promptContext?: Partial<PromptContext>,
    field: 'line_item' | 'notes' | 'terms' | 'proposal_text' | 'email' = 'notes'
): Promise<string> {
    const ctx = buildPromptContext(promptContext);
    const tone = mode === 'detailed' ? 'neutral' : mode;
    const maxChars = field === 'line_item' ? 120 : 1200;
    const prompt = JSON.stringify({
        field,
        tone,
        maxChars,
        text: wrapUntrusted('user_text', text),
    });

    const raw = await callAI(config, prompt, PROMPTS.enhance(ctx));
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
        try {
            const parsed = EnhanceOutputSchema.safeParse(JSON.parse(jsonMatch[0]));
            if (parsed.success) {
                if (parsed.data.security_flag) {
                    throw new Error(`Input flagged by AI safety check: ${parsed.data.security_flag}`);
                }
                return parsed.data.text;
            }
        } catch (err: any) {
            if (err?.message?.includes('Input flagged')) throw err;
            // Fall through to raw text if provider did not return JSON
        }
    }
    return raw.trim();
}

export async function scanReceipt(
    config: AIConfig,
    base64Image: string,
    mimeType: string,
    promptContext?: Partial<PromptContext>
) {
    const normalizedMime = (mimeType || '').toLowerCase().trim();
    if (!ALLOWED_RECEIPT_MIME_TYPES.has(normalizedMime)) {
        throw new Error(`Unsupported receipt file type: ${normalizedMime || 'unknown'}. Allowed: JPEG, PNG, WEBP, GIF, PDF.`);
    }

    const ctx = buildPromptContext(promptContext);
    const prompt = `Extract structured expense data from the attached ${normalizedMime} document. Return ONLY valid JSON matching the schema.`;

    const text = await callAI(config, prompt, PROMPTS.expenseScan(ctx), base64Image, normalizedMime);

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const cleanJson = jsonMatch ? jsonMatch[0] : text;

    try {
        const rawJson = JSON.parse(cleanJson);
        const parsed = ExpenseScanOutputSchema.parse(rawJson);
        if (parsed.security_flag) {
            throw new Error(`Receipt flagged by AI safety check: ${parsed.security_flag}`);
        }
        const normalizedCategory = CATEGORY_TITLE_MAP[parsed.category.toLowerCase()] || 'Other';
        return {
            ...parsed,
            category: normalizedCategory,
            merchant: parsed.vendor || 'Unknown Merchant',
            amount: parsed.amount ?? 0,
            date: parsed.date || ctx.today,
            confidence: Math.round(parsed.confidence * 100),
        };
    } catch (e: any) {
        if (e?.message?.includes('flagged by AI safety')) throw e;
        console.error('Failed to parse/validate AI expense JSON:', cleanJson);
        throw new Error('AI returned invalid data format. Please try again.');
    }
}
