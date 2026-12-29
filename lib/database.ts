import crypto from 'crypto';
import { prisma } from './prisma';
import { extractInvoiceMetadata } from './invoice-pdf-mapper';
import {deleteOwnedInvoice} from './invoice-deletion';
import {assignDocumentNumber,invoiceNumberType,previewDocumentNumber} from './document-numbering';

const invoicesCache = new Map<string, { data: any[]; expiresAt: number }>();
const INVOICES_CACHE_TTL_MS = 10_000;
// Number allocation must remain atomic with the write, including media snapshots.
const invoiceWriteOptions = (metadata: Record<string, unknown>) =>
  JSON.stringify(metadata).length > 512 * 1024 ? {timeout: 60_000} : undefined;
export function invalidateInvoicesCache(userId:string){invoicesCache.delete(userId);}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  clientCompany?: string;
  clientAddress: string;
  clientGST?: string;
  clientCurrency: string;
  amount: number;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue';
  date: string;
  dueDate: string;
  paidDate?: string;
  paymentMethod?: string;
  paymentNotes?: string;
  items: any[];
  notes?: string;
  terms?: string;
  taxRate: number;
  discountRate: number;
  paymentLink?: string;
  emailSent: boolean;
  remindersSent: number;
  lastReminderSent?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Client {
  id: string;
  userId: string;
  name: string;
  email: string;
  company?: string;
  address: string;
  gstNumber?: string;
  currency: string;
  totalInvoices?: number;
  totalAmount?: number;
  totalPaid?: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

function mapUser(u: any): any {
  if (!u) return null;
  const { password: _password, aiApiKey, ...safeUser } = u;
  return {
    ...safeUser,
    hasAiApiKey: Boolean(aiApiKey),
    companyAddress: u.address || undefined,
    companyGST: u.gstNumber || undefined,
    companyPhone: u.phone || undefined,
    defaultGstRate: Number(u.defaultGstRate ?? 18),
    defaultTaxRate: Number(u.defaultTaxRate ?? 0),
  };
}

function mapClient(c: any): Client | null {
  if (!c) return null;
  return {
    id: c.id,
    userId: c.userId,
    name: c.name,
    email: c.email,
    company: c.company || undefined,
    address: c.address || '',
    gstNumber: c.gstNumber || undefined,
    currency: c.currency || 'USD',
    isActive: c.isActive ?? true,
    createdAt: c.createdAt || '',
    updatedAt: c.updatedAt || '',
  };
}

function mapInvoice(inv: any): any {
  if (!inv) return null;
  const items = typeof inv.items === 'string'
    ? (() => { try { return JSON.parse(inv.items); } catch { return []; } })()
    : Array.isArray(inv.items) ? inv.items : [];
  const customColors = typeof inv.customColors === 'string'
    ? (() => { try { return JSON.parse(inv.customColors); } catch { return null; } })()
    : inv.customColors || null;
  const metadata = typeof inv.metadata === 'string'
    ? (() => { try { return JSON.parse(inv.metadata); } catch { return null; } })()
    : inv.metadata || null;

  return {
    ...(metadata && typeof metadata === 'object' ? metadata : {}),
    id: inv.id,
    userId: inv.userId,
    invoiceNumber: inv.invoiceNumber,
    clientId: inv.clientId,
    clientName: inv.clientName,
    clientEmail: inv.clientEmail,
    clientCompany: inv.clientCompany || undefined,
    clientAddress: inv.clientAddress || '',
    clientGST: inv.clientGST || undefined,
    clientCurrency: inv.clientCurrency || 'USD',
    amount: Number(inv.amount || 0),
    subtotal: Number(inv.subtotal || 0),
    taxAmount: Number(inv.taxAmount || 0),
    discountAmount: Number(inv.discountAmount || 0),
    status: (inv.status || 'draft') as Invoice['status'],
    date: inv.date || '',
    dueDate: inv.dueDate || '',
    paidDate: inv.paidDate || undefined,
    paymentMethod: inv.paymentMethod || undefined,
    paymentNotes: inv.paymentNotes || undefined,
    items,
    notes: inv.notes || undefined,
    terms: inv.terms || undefined,
    taxRate: Number(inv.taxRate || 0),
    discountRate: Number(inv.discountRate || 0),
    paymentLink: inv.paymentLink || undefined,
    theme: inv.theme || 'ultra-luxury',
    invoiceType: inv.invoiceType || 'sales',
    customColors,
    metadata,
    emailSent: inv.emailSent ?? false,
    remindersSent: inv.remindersSent ?? 0,
    lastReminderSent: inv.lastReminderSent || undefined,
    createdAt: inv.createdAt || '',
    updatedAt: inv.updatedAt || '',
  };
}

function escapeCsv(val: any): string {
  if (val === null || val === undefined) return '';
  let str = String(val);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return /[,"\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export class DatabaseService {
  static async createUser(userData: { email: string; password?: string; name: string; company?: string }): Promise<{ user: any; exists: boolean }> {
    const email = userData.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return { user: mapUser(existing), exists: true };

    const now = new Date().toISOString();
    const created = await prisma.user.create({
      data: {
        email,
        password: userData.password || '',
        name: userData.name,
        company: userData.company || null,
        createdAt: now,
        updatedAt: now,
      },
    });
    return { user: mapUser(created), exists: false };
  }

  static async getUserByEmail(email: string): Promise<any | null> {
    try {
      const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
      return mapUser(user);
    } catch (error) {
      throw error;
    }
  }

  static async getUserById(id: string): Promise<any | null> {
    try {
      const user = await prisma.user.findUnique({ where: { id } });
      return mapUser(user);
    } catch (error) {
      throw error;
    }
  }

  static async createClient(userId: string, clientData: Omit<Client, 'id' | 'userId' | 'isActive' | 'createdAt' | 'updatedAt'>): Promise<Client> {
    const now = new Date().toISOString();
    const created = await prisma.client.create({
      data: {
        userId,
        name: clientData.name,
        email: clientData.email.toLowerCase(),
        company: clientData.company || null,
        address: clientData.address || '',
        gstNumber: clientData.gstNumber || null,
        currency: clientData.currency || 'USD',
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    });
    return mapClient(created)!;
  }

  static async getClients(userId: string): Promise<Client[]> {
    try {
      const [clients, grouped] = await Promise.all([
        prisma.client.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }),
        prisma.invoice.groupBy({
          by: ['clientId','clientCurrency','status'],
          where: { userId, clientId: { not: null } },
          _count: { _all: true },
          _sum: { amount: true },
        }),
      ]);
      const statsMap = new Map<string, typeof grouped>();
      for (const group of grouped) statsMap.set(group.clientId!, [...(statsMap.get(group.clientId!) || []),group]);
      return clients.map(c => {
        const groups = statsMap.get(c.id) || [];
        const sameCurrency = groups.filter(group=>(group.clientCurrency||'USD')===(c.currency||'USD'));
        return { ...mapClient(c)!, totalInvoices: groups.reduce((sum,group)=>sum+group._count._all,0),
          totalAmount: sameCurrency.reduce((sum,group)=>sum+Number(group._sum.amount||0),0),
          totalPaid: sameCurrency.filter(group=>group.status==='paid').reduce((sum,group)=>sum+Number(group._sum.amount||0),0) };
      });
    } catch (error) {
      throw error;
    }
  }

  static async getClientById(userId: string, id: string): Promise<Client | null> {
    try {
      const client = await prisma.client.findFirst({ where: { id, userId } });
      return mapClient(client);
    } catch (error) {
      throw error;
    }
  }

  static async updateClient(userId: string, id: string, updates: any): Promise<Client | null> {
    try {
      const existing = await prisma.client.findFirst({ where: { id, userId } });
      if (!existing) return null;
      const updated = await prisma.client.update({
        where: { id },
        data: {
          name: updates.name ?? existing.name,
          email: updates.email ? updates.email.toLowerCase() : existing.email,
          company: updates.company ?? existing.company,
          address: updates.address ?? existing.address,
          gstNumber: updates.gstNumber ?? existing.gstNumber,
          currency: updates.currency ?? existing.currency,
          isActive: updates.isActive ?? existing.isActive,
          updatedAt: new Date().toISOString(),
        },
      });
      return mapClient(updated);
    } catch (error) {
      throw error;
    }
  }

  static async deleteClient(userId: string, id: string): Promise<boolean> {
    try {
      const deleted = await prisma.client.deleteMany({ where: { id, userId } });
      return deleted.count > 0;
    } catch (error) {
      throw error;
    }
  }

  static async clientEmailExists(userId: string, email: string, excludeId?: string): Promise<boolean> {
    try {
      const existing = await prisma.client.findFirst({
        where: {
          userId,
          email: { equals: email.toLowerCase().trim(), mode: 'insensitive' },
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      });
      return Boolean(existing);
    } catch (error) {
      throw error;
    }
  }

  static async clientHasInvoices(userId: string, clientId: string): Promise<boolean> {
    try {
      const count = await prisma.invoice.count({ where: { userId, clientId } });
      return count > 0;
    } catch (error) {
      throw error;
    }
  }

  private static async getOrCreateClientId(userId: string, email: string, clientData?: any): Promise<string> {
    const normalized = email.toLowerCase();
    const existing = await prisma.client.findFirst({
      where: { userId, email: { equals: normalized, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) return existing.id;

    const created = await this.createClient(userId, {
      email: normalized,
      name: clientData?.name || 'N/A',
      address: clientData?.address || 'N/A',
      company: clientData?.company,
      gstNumber: clientData?.gstNumber,
      currency: clientData?.currency || 'USD',
    });
    return created.id;
  }

  static async createInvoice(userId: string, invoiceData: any): Promise<any> {
    const clientId = await this.getOrCreateClientId(userId, invoiceData.clientEmail, {
      name: invoiceData.clientName,
      address: invoiceData.clientAddress,
      company: invoiceData.clientCompany,
      gstNumber: invoiceData.clientGST || invoiceData.clientGst,
      currency: invoiceData.clientCurrency,
    });

    const now = new Date().toISOString();
    const metadataObj = extractInvoiceMetadata(invoiceData);
    const created = await prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`invoice-number:${userId}`}))`;
      const invoiceNumber=await assignDocumentNumber(tx,userId,invoiceNumberType(invoiceData.invoiceType),invoiceData.invoiceNumber,{automatic:invoiceData.autoNumber===true});
      return tx.invoice.create({
      data: {
        userId,
        invoiceNumber,
        clientId,
        clientName: invoiceData.clientName,
        clientEmail: invoiceData.clientEmail.toLowerCase(),
        clientCompany: invoiceData.clientCompany || null,
        clientAddress: invoiceData.clientAddress || '',
        clientGST: invoiceData.clientGST || invoiceData.clientGst || null,
        clientCurrency: invoiceData.clientCurrency || 'USD',
        amount: invoiceData.amount || 0,
        subtotal: invoiceData.subtotal || 0,
        taxAmount: invoiceData.taxAmount || 0,
        discountAmount: invoiceData.discountAmount || 0,
        status: invoiceData.status || 'draft',
        date: invoiceData.date || now.split('T')[0],
        dueDate: invoiceData.dueDate || now.split('T')[0],
        items: invoiceData.items || [],
        notes: invoiceData.notes || null,
        terms: invoiceData.terms || null,
        taxRate: invoiceData.taxRate || 0,
        discountRate: invoiceData.discountRate || 0,
        emailSent: false,
        paymentMethod: invoiceData.paymentMethod || null,
        paymentNotes: invoiceData.paymentNotes || null,
        remindersSent: 0,
        theme: invoiceData.theme || 'ultra-luxury',
        invoiceType: invoiceData.invoiceType || 'sales',
        customColors: invoiceData.customColors ? JSON.stringify(invoiceData.customColors) : null,
        metadata: Object.keys(metadataObj).length > 0 ? metadataObj : undefined,
        publicToken: crypto.randomBytes(24).toString('hex'),
        publicEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
    });
    }, invoiceWriteOptions(metadataObj));
    invoicesCache.delete(userId);
    return mapInvoice(created);
  }

  static async getInvoices(userId: string, clientId?: string | null): Promise<any[]> {
    try {
      if (!clientId) {
        const cached = invoicesCache.get(userId);
        if (cached && cached.expiresAt > Date.now()) {
          return cached.data;
        }
      }
      const where = clientId ? { userId, clientId } : { userId };
      const invoices = await prisma.invoice.findMany({ where, orderBy: { createdAt: 'desc' } });
      const mapped = invoices.map(mapInvoice);
      if (!clientId) {
        invoicesCache.set(userId, { data: mapped, expiresAt: Date.now() + INVOICES_CACHE_TTL_MS });
      }
      return mapped;
    } catch (error) {
      throw error;
    }
  }

  /**
   * Minimal fields needed to render the invoice directory. Keeping line items,
   * invoice metadata, and template settings out of this query cuts the initial
   * list payload; full records remain available through getInvoiceById.
   */
  static async getInvoiceList(userId: string, clientId?: string | null): Promise<any[]> {
    try {
      const invoices = await prisma.invoice.findMany({
        where: clientId ? { userId, clientId } : { userId },
        select: {
          id: true,
          invoiceNumber: true,
          clientName: true,
          clientEmail: true,
          clientCurrency: true,
          amount: true,
          status: true,
          date: true,
          dueDate: true,
          paidDate: true,
          paymentMethod: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });

      return invoices.map((invoice) => ({
        ...invoice,
        amount: Number(invoice.amount || 0),
        status: invoice.status || 'draft',
        date: invoice.date || '',
        dueDate: invoice.dueDate || '',
        paidDate: invoice.paidDate || undefined,
        paymentMethod: invoice.paymentMethod || undefined,
        createdAt: invoice.createdAt || '',
      }));
    } catch (error) {
      throw error;
    }
  }

  /**
   * Lean projection for analytics/tax/accounting — omits heavy JSON columns (items, metadata, customColors).
   */
  static async getInvoicesSummary(
    userId: string,
    dateRange?: { startDate?: string; endDate?: string }
  ): Promise<Array<{
    id: string;
    invoiceNumber: string;
    clientId: string | null;
    clientName: string;
    clientEmail: string;
    clientCompany: string | null;
    clientCurrency: string;
    amount: number;
    subtotal: number;
    taxAmount: number;
    discountAmount: number;
    taxRate: number;
    discountRate: number;
    status: string;
    invoiceType: string;
    date: string;
    dueDate: string;
    paidDate: string | null;
    remindersSent: number;
    lastReminderSent?: string;
    createdAt: string;
  }>> {
    try {
      const rows = await prisma.invoice.findMany({
        where: {
          userId,
          ...(dateRange?.startDate || dateRange?.endDate
            ? {
                date: {
                  ...(dateRange.startDate ? { gte: dateRange.startDate } : {}),
                  ...(dateRange.endDate ? { lte: dateRange.endDate } : {}),
                },
              }
            : {}),
        },
        select: {
          id: true,
          invoiceNumber: true,
          clientId: true,
          clientName: true,
          clientEmail: true,
          clientCompany: true,
          clientCurrency: true,
          amount: true,
          subtotal: true,
          taxAmount: true,
          discountAmount: true,
          taxRate: true,
          discountRate: true,
          status: true,
          invoiceType: true,
          date: true,
          dueDate: true,
          paidDate: true,
          remindersSent: true,
          lastReminderSent: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
      });
      return rows.map((r) => ({
        id: r.id,
        invoiceNumber: r.invoiceNumber,
        clientId: r.clientId,
        clientName: r.clientName,
        clientEmail: r.clientEmail,
        clientCompany: r.clientCompany,
        clientCurrency: r.clientCurrency || 'USD',
        amount: Number(r.amount || 0),
        subtotal: Number(r.subtotal || 0),
        taxAmount: Number(r.taxAmount || 0),
        discountAmount: Number(r.discountAmount || 0),
        taxRate: Number(r.taxRate || 0),
        discountRate: Number(r.discountRate || 0),
        status: r.status || 'draft',
        invoiceType: r.invoiceType || 'sales',
        date: r.date || '',
        dueDate: r.dueDate || '',
        paidDate: r.paidDate,
        remindersSent: r.remindersSent ?? 0,
        lastReminderSent: r.lastReminderSent || undefined,
        createdAt: r.createdAt || '',
      }));
    } catch (error) {
      throw error;
    }
  }

  static async getInvoiceById(userId: string, id: string): Promise<any | null> {
    try {
      const invoice = await prisma.invoice.findFirst({ where: { id, userId } });
      return mapInvoice(invoice);
    } catch (error) {
      throw error;
    }
  }

  static async getPublicInvoiceById(id: string): Promise<any | null> {
    try {
      const invoice = await prisma.invoice.findUnique({ where: { id } });
      return mapInvoice(invoice);
    } catch (error) {
      throw error;
    }
  }

  static async updateInvoice(userId: string, id: string, updates: any): Promise<any | null> {
    try {
      const existing = await this.getInvoiceById(userId, id);
      if (!existing) return null;
      if(['paid','void'].includes(existing.status)&&updates.status!==undefined&&updates.status!==existing.status)return null;
      if(['paid','void'].includes(existing.status)&&['items','amount','subtotal','taxAmount','discountAmount','clientCurrency','invoiceNumber','clientName','clientEmail','metadata'].some(key=>updates[key]!==undefined))return null;

      const mergedMeta = extractInvoiceMetadata({ ...updates, metadata:{...(existing.metadata||{}),...(updates.metadata||{})} });
      const persistUpdate = (client: Pick<typeof prisma, 'invoice'>) => client.invoice.update({
        where: { id, userId, status:existing.status, updatedAt:existing.updatedAt },
        data: {
          invoiceNumber: updates.invoiceNumber ?? existing.invoiceNumber,
          clientName: updates.clientName ?? existing.clientName,
          clientEmail: updates.clientEmail ? updates.clientEmail.toLowerCase() : existing.clientEmail,
          clientCompany: updates.clientCompany ?? existing.clientCompany ?? null,
          clientAddress: updates.clientAddress ?? existing.clientAddress ?? '',
          clientGST: updates.clientGST !== undefined
            ? updates.clientGST || null
            : updates.clientGst !== undefined ? updates.clientGst || null : existing.clientGST || null,
          clientCurrency: updates.clientCurrency ?? existing.clientCurrency,
          amount: updates.amount ?? existing.amount,
          subtotal: updates.subtotal ?? existing.subtotal,
          taxAmount: updates.taxAmount ?? existing.taxAmount,
          discountAmount: updates.discountAmount ?? existing.discountAmount,
          status: updates.status ?? existing.status,
          date: updates.date ?? existing.date,
          dueDate: updates.dueDate ?? existing.dueDate,
          paidDate: updates.paidDate ?? existing.paidDate ?? null,
          paymentMethod: updates.paymentMethod ?? existing.paymentMethod ?? null,
          paymentNotes: updates.paymentNotes ?? existing.paymentNotes ?? null,
          items: updates.items ?? existing.items,
          notes: updates.notes ?? existing.notes ?? null,
          terms: updates.terms ?? existing.terms ?? null,
          taxRate: updates.taxRate ?? existing.taxRate,
          discountRate: updates.discountRate ?? existing.discountRate,
          paymentLink: updates.paymentLink ?? existing.paymentLink ?? null,
          emailSent: updates.emailSent ?? existing.emailSent,
          remindersSent: updates.remindersSent ?? existing.remindersSent,
          lastReminderSent: updates.lastReminderSent ?? existing.lastReminderSent ?? null,
          theme: updates.theme ?? existing.theme ?? 'ultra-luxury',
          invoiceType: updates.invoiceType ?? existing.invoiceType ?? 'sales',
          customColors: updates.customColors
            ? JSON.stringify(updates.customColors)
            : existing.customColors
            ? JSON.stringify(existing.customColors)
            : null,
          metadata: Object.keys(mergedMeta).length > 0 ? mergedMeta : undefined,
          updatedAt: new Date().toISOString(),
        },
      });
      // A single guarded UPDATE is already atomic. Avoid holding an interactive
      // transaction open while transmitting uploaded presentation media.
      const updated = updates.invoiceNumber !== undefined && updates.invoiceNumber !== existing.invoiceNumber
        ? await prisma.$transaction(async tx => {
            updates.invoiceNumber = await assignDocumentNumber(tx, userId, invoiceNumberType(updates.invoiceType || existing.invoiceType), updates.invoiceNumber, {excludeId:id});
            return persistUpdate(tx);
          }, invoiceWriteOptions(mergedMeta))
        : await persistUpdate(prisma);
      invoicesCache.delete(userId);
      return mapInvoice(updated);
    } catch (error) {
      throw error;
    }
  }

  static async deleteInvoice(userId: string, id: string): Promise<boolean> {
    try {
      const deleted = await deleteOwnedInvoice(prisma,userId,id);
      if (deleted) {
        invoicesCache.delete(userId);
      }
      return deleted;
    } catch (error) {
      throw error;
    }
  }

  static async generateInvoiceNumber(userId: string, type:unknown='sales'): Promise<string> {
    return (await previewDocumentNumber(prisma,userId,invoiceNumberType(type))).number;
  }

  static async getAnalytics(userId: string): Promise<any> {
    try {
      const invoices = await this.getInvoices(userId);
      const paid = invoices.filter(i => i.status === 'paid');
      const totalRevenue = paid.reduce((sum, i) => sum + i.amount, 0);
      return {
        totalRevenue,
        totalInvoices: invoices.length,
        paidInvoices: paid.length,
        pendingInvoices: invoices.filter(i => i.status === 'sent' || i.status === 'overdue').length,
        averageInvoiceValue: invoices.length ? invoices.reduce((s, i) => s + i.amount, 0) / invoices.length : 0,
        monthlyData: this.calculateMonthlyData(invoices),
        topClients: this.calculateTopClients(invoices),
        invoiceStatusDistribution: {
          paid: paid.length,
          pending: invoices.filter(i => i.status === 'sent').length,
          draft: invoices.filter(i => i.status === 'draft').length,
          overdue: invoices.filter(i => i.status === 'overdue').length,
        },
      };
    } catch (error) {
      throw error;
    }
  }

  static calculateMonthlyData(invoices: any[]): Array<{ month: string; revenue: number; invoices: number }> {
    const monthly: Record<string, { revenue: number; invoices: number }> = {};
    invoices.filter(i => i.status === 'paid' && i.paidDate).forEach(inv => {
      const month = new Date(inv.paidDate).toLocaleString('default', { month: 'short', year: '2-digit' });
      if (!monthly[month]) monthly[month] = { revenue: 0, invoices: 0 };
      monthly[month].revenue += inv.amount;
      monthly[month].invoices += 1;
    });
    return Object.entries(monthly).map(([month, data]) => ({ month, ...data }));
  }

  static calculateTopClients(invoices: any[]): Array<{ id: string; name: string; company?: string; totalAmount: number; totalInvoices: number }> {
    const map: Record<string, { id: string; name: string; company?: string; totalAmount: number; totalInvoices: number }> = {};
    invoices.filter(i => i.status === 'paid').forEach(inv => {
      if (!map[inv.clientId]) {
        map[inv.clientId] = { id: inv.clientId, name: inv.clientName, company: inv.clientCompany, totalAmount: 0, totalInvoices: 0 };
      }
      map[inv.clientId].totalAmount += inv.amount;
      map[inv.clientId].totalInvoices += 1;
    });
    return Object.values(map).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 5);
  }

  static async addFeedback(feedback: any) {
    await prisma.feedback.create({
      data: {
        type: feedback.type || null,
        rating: feedback.rating ?? null,
        title: feedback.title || null,
        description: feedback.description || null,
        email: feedback.email || null,
        category: feedback.category || null,
        createdAt: feedback.createdAt || new Date().toISOString(),
      },
    });
  }

  static async getAllFeedback() {
    try {
      return await prisma.feedback.findMany({ orderBy: { createdAt: 'desc' } });
    } catch (error) {
      throw error;
    }
  }

  static async exportClientsCSV(userId: string): Promise<string> {
    const clients = await this.getClients(userId);
    const headers = ['ID', 'Name', 'Email', 'Company', 'Address', 'GST Number', 'Currency', 'Active', 'Created At'];
    const rows = clients.map(c => [c.id, c.name, c.email, c.company || '', c.address || '', c.gstNumber || '', c.currency || 'USD', c.isActive ? 'Yes' : 'No', c.createdAt]);
    return '\uFEFF' + [headers.join(','), ...rows.map(r => r.map(escapeCsv).join(','))].join('\n');
  }

  static async getExpenses(userId: string): Promise<any[]> {
    return prisma.expense.findMany({ where: { userId }, orderBy: { date: 'desc' } });
  }

  static async exportInvoicesCSV(userId: string): Promise<string> {
    const invoices = await this.getInvoices(userId);
    const headers = ['Invoice ID', 'Invoice Number', 'Client Name', 'Client Email', 'Client Company', 'Client Address', 'Client GST', 'Amount', 'Subtotal', 'Tax Amount', 'Discount Amount', 'Status', 'Date', 'Due Date', 'Paid Date', 'Payment Method', 'Created At'];
    const rows = invoices.map(i => [i.id, i.invoiceNumber, i.clientName, i.clientEmail, i.clientCompany || '', i.clientAddress || '', i.clientGST || '', i.amount, i.subtotal, i.taxAmount, i.discountAmount, i.status, i.date, i.dueDate, i.paidDate || '', i.paymentMethod || '', i.createdAt]);
    return '\uFEFF' + [headers.join(','), ...rows.map(r => r.map(escapeCsv).join(','))].join('\n');
  }
}
