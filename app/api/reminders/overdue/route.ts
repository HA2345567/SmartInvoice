import {withWorkspaceAccess} from '@/lib/workspace-access';
import {getWorkspaceUser} from '@/lib/workspace-access';
import { NextRequest, NextResponse } from 'next/server';
import { DatabaseService } from '@/lib/database';
import { AuthService } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
import { ReminderService } from '@/lib/reminder-service';

async function GETHandler(request: NextRequest) {
  try {
    const user = await getWorkspaceUser(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userInvoices = await DatabaseService.getInvoicesSummary(user.id);
    
    // Find overdue invoices
    const overdueInvoices = ReminderService.findOverdueInvoices(userInvoices);
    
    // Persistently update status to 'overdue' in a single batch query
    const toMarkOverdueIds = overdueInvoices
      .map(inv => inv.id)
      .filter(id => userInvoices.some(u => u.id === id && u.status === 'sent'));
    if (user.workspaceRole !== 'viewer' && toMarkOverdueIds.length > 0) {
      const { prisma } = await import('@/lib/prisma');
      await prisma.invoice.updateMany({
        where: { id: { in: toMarkOverdueIds }, userId: user.id, status: 'sent' },
        data: { status: 'overdue', updatedAt: new Date().toISOString() },
      });
    }
    
    // Show all overdue invoices in Smart Reminders
    const needingReminders = overdueInvoices;
    
    // Generate reminder statistics
    const stats = ReminderService.generateReminderStats(userInvoices);
    
    // Get escalation recommendations
    const escalations = ReminderService.getEscalationRecommendations(overdueInvoices);

    return NextResponse.json({
      overdueInvoices,
      needingReminders,
      stats,
      escalations
    }, {
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate'
      }
    });
  } catch (error) {
    console.error('Overdue reminders error:', error);
    return NextResponse.json({ error: 'Failed to fetch overdue invoices' }, { status: 500 });
  }
}
export const GET=withWorkspaceAccess(GETHandler);
