import {withWorkspaceAccess} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import {getWorkspaceUser as getAuthUser} from '@/lib/workspace-access';
import { DatabaseService } from '@/lib/database';
import { buildPromptContext, postAI, resolveUserAIConfig, sanitizeAIError } from '@/lib/gemini';
import { PROMPTS, wrapUntrusted } from '@/lib/ai-prompts';
import { checkRateLimit } from '@/lib/rate-limit';
import { z } from 'zod';

const InvoiceDraftItemSchema = z.object({
    description: z.string().min(1),
    quantity: z.coerce.number().finite().nonnegative().default(1),
    rate: z.coerce.number().finite().nonnegative().default(0),
    amount: z.coerce.number().finite().nonnegative().optional(),
});

const InvoiceDraftSchema = z.object({
    clientName: z.string().default(''),
    clientEmail: z.string().default(''),
    clientCompany: z.string().optional(),
    clientAddress: z.string().optional(),
    clientGst: z.string().optional(),
    clientCurrency: z.string().default('USD'),
    items: z.array(InvoiceDraftItemSchema).default([]),
    taxRate: z.coerce.number().finite().min(0).max(100).default(0),
    discountRate: z.coerce.number().finite().min(0).max(100).default(0),
    notes: z.string().optional().default(''),
    dueDate: z.string().optional().default(''),
});

const ChatResponseSchema = z.object({
    content: z.string(),
    invoiceDraft: InvoiceDraftSchema.nullable().optional(),
});

export const dynamic = 'force-dynamic';

async function POSTHandler(request: NextRequest) {
    try {
        // Authenticate user
        const user = await getAuthUser(request);
        if (!user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const rl = checkRateLimit(`ai:chat:${user.id}`, 30, 60 * 1000);
        if (!rl.allowed) {
            return NextResponse.json(
                { error: 'Rate limit exceeded. Please wait before sending another message.' },
                { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
            );
        }

        // Fetch user data via Neon DB DatabaseService + caller-only AI credentials
        const [userProfile, aiCreds] = await Promise.all([
            DatabaseService.getUserById(user.id),
            (await import('@/lib/prisma')).prisma.user.findUnique({
                where: { id: user.actorId },
                select: { aiProvider: true, aiApiKey: true, aiModel: true, aiBaseUrl: true },
            }),
        ]);
        const aiConfig = resolveUserAIConfig(user, { ...userProfile, ...aiCreds });
        const provider = aiConfig.provider;
        const apiKey = aiConfig.apiKey;

        if (!apiKey) {
            return NextResponse.json(
                { error: `AI features are disabled for ${provider.toUpperCase()}. Please configure your AI API Key in Settings > AI (BYOK).` },
                { status: 400 }
            );
        }

        const rawBody = await request.json().catch(() => null);
        const messages = rawBody?.messages;

        if (!messages || !Array.isArray(messages) || messages.length === 0) {
            return NextResponse.json(
                { error: 'Invalid message format' },
                { status: 400 }
            );
        }

        const [clientsData, invoicesData] = await Promise.all([
            DatabaseService.getClients(user.id),
            DatabaseService.getInvoices(user.id),
        ]);

        const clients = clientsData || [];
        const invoices = invoicesData || [];
        const profile = userProfile || {
            name: user.name || user.email.split('@')[0],
            email: user.email,
            currency: 'USD',
            defaultGstRate: 18,
            defaultTaxRate: 0
        };

        const promptCtx = buildPromptContext({
            companyName: (profile as any).company || profile.name || 'SmartInvoice Account',
            currency: profile.currency || 'USD',
        });

        const snapshotData = wrapUntrusted(
            'account_snapshot',
            JSON.stringify({
                accountName: profile.name || 'User',
                company: (profile as any).company || 'N/A',
                defaultCurrency: profile.currency || 'USD',
                defaultGstRate: (profile as any).defaultGstRate ?? 18,
                defaultTaxRate: (profile as any).defaultTaxRate ?? 0,
                clients: clients.map((c: any) => ({
                    id: c.id,
                    name: c.name,
                    email: c.email,
                    company: c.company,
                    currency: c.currency,
                })),
                invoices: invoices.map((i: any) => ({
                    invoiceNumber: i.invoiceNumber,
                    clientName: i.clientName,
                    clientEmail: i.clientEmail,
                    amount: i.amount,
                    status: i.status,
                    date: i.date,
                    dueDate: i.dueDate,
                    itemsCount: Array.isArray(i.items) ? i.items.length : 0,
                })),
            })
        );

        const systemInstruction = `${PROMPTS.chat(promptCtx)}

<context>
${snapshotData}
</context>

OUTPUT FORMAT SPECIFICATION
Respond ONLY with a valid JSON object containing exactly two keys: "content" (string) and "invoiceDraft" (object or null).
If drafting an invoice, populate "invoiceDraft" with:
{"clientName":string,"clientEmail":string,"clientCompany"?:string,"clientAddress"?:string,"clientGst"?:string,"clientCurrency":string,"items":[{"description":string,"quantity":number,"rate":number,"amount":number}],"taxRate":number,"discountRate":number,"notes":string,"dueDate":"YYYY-MM-DD"}
If no invoice draft is being generated, set "invoiceDraft" to null.`;

        let text = '';
        const rawBaseUrl = userProfile?.aiBaseUrl || user.aiBaseUrl || '';
        const activeModel = aiConfig.model;
        const activeBaseUrl = aiConfig.baseUrl || '';

        if (provider === 'gemini') {
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({
                model: activeModel,
                systemInstruction: systemInstruction,
            });

            // Convert chat history to Gemini format
            const history = messages.slice(0, -1).map((msg: any) => ({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content) }],
            }));

            const lastMessage = messages[messages.length - 1].content;

            const chat = model.startChat({
                history: history,
                generationConfig: {
                    maxOutputTokens: 1500,
                    responseMimeType: 'application/json',
                },
            });

            const result = await chat.sendMessage(typeof lastMessage === 'string' ? lastMessage : JSON.stringify(lastMessage));
            const response = await result.response;
            text = response.text();
        } else if (provider === 'claude' && (!rawBaseUrl || rawBaseUrl.includes('anthropic.com'))) {
            // Anthropic Messages API
            const claudeUrl = `${activeBaseUrl}/messages`;
            const messagesToSend = messages.map((msg: any) => ({
                role: msg.role === 'assistant' ? 'assistant' : 'user',
                content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
            }));

            const response = await postAI(claudeUrl, {
                model: activeModel,
                max_tokens: 2048,
                system: systemInstruction,
                messages: messagesToSend
            }, {
                    'x-api-key': apiKey,
                    'anthropic-version': '2023-06-01',
                    'content-type': 'application/json'
            });

            text = response.data?.content?.[0]?.text || '';
        } else {
            // OpenAI, Groq, OpenRouter, DeepSeek, or Custom OpenAI-Compatible
            const messagesToSend: any[] = [
                { role: 'system', content: systemInstruction }
            ];

            messages.forEach((msg: any) => {
                messagesToSend.push({
                    role: msg.role === 'assistant' ? 'assistant' : 'user',
                    content: typeof msg.content === 'string' ? msg.content : JSON.stringify(msg.content)
                });
            });

            const url = `${activeBaseUrl}/chat/completions`;
            const headers: Record<string, string> = {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            };

            if (provider === 'openrouter') {
                headers['HTTP-Referer'] = 'http://localhost:3000';
                headers['X-Title'] = 'SmartInvoice';
            }

            const payload: any = {
                model: activeModel,
                messages: messagesToSend
            };

            if (provider === 'openai') {
                payload.response_format = { type: "json_object" };
            }

            const response = await postAI(url, payload, headers);
            text = response.data?.choices?.[0]?.message?.content || '';
        }

        const jsonMatch = text.match(/\{[\s\S]*\}/);
        const cleanJson = jsonMatch ? jsonMatch[0] : text;

        try {
            const rawParsed = JSON.parse(cleanJson);
            const validated = ChatResponseSchema.safeParse(rawParsed);
            if (validated.success) {
                const draft = validated.data.invoiceDraft
                    ? {
                        ...validated.data.invoiceDraft,
                        items: validated.data.invoiceDraft.items.map((item) => ({
                            ...item,
                            amount: Number((item.quantity * item.rate).toFixed(2)),
                        })),
                    }
                    : null;
                return NextResponse.json({
                    content: validated.data.content || text,
                    invoiceDraft: draft,
                });
            }
            return NextResponse.json({
                content: typeof rawParsed?.content === 'string' ? rawParsed.content : text,
                invoiceDraft: null,
            });
        } catch {
            return NextResponse.json({
                content: text,
                invoiceDraft: null,
            });
        }
    } catch (error: any) {
        const safeMsg = sanitizeAIError(error);
        console.error('AI API Error:', safeMsg);
        return NextResponse.json(
            { error: safeMsg },
            { status: 500 }
        );
    }
}

export const POST=withWorkspaceAccess(POSTHandler);
