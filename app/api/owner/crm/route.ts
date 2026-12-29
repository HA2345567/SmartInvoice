import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser } from '@/lib/auth-helpers';
import { isCrmOwner } from '@/lib/product-events';
import { prisma } from '@/lib/prisma';
import { subscriptionEntitled } from '@/lib/subscription-billing';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const actor = await getAuthUser(request);
    if (!actor) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    if (!isCrmOwner(actor.email)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });

    const days = [7, 30, 90].includes(Number(request.nextUrl.searchParams.get('days')))
      ? Number(request.nextUrl.searchParams.get('days'))
      : 30;
    const page = Math.max(1, Math.min(100000, Math.floor(Number(request.nextUrl.searchParams.get('page')) || 1)));
    const search = (request.nextUrl.searchParams.get('search') || '').trim().slice(0, 160);
    const now = new Date();
    const since = new Date(now.getTime() - days * 86400000);
    const live = new Date(now.getTime() - 120000);
    const userWhere = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : {};

    const [
      totalUsers,
      newUsers,
      invoices,
      clientsCount,
      proposalsCount,
      expensesCount,
      projectsCount,
      tasksCount,
      events,
      liveSessions,
      liveAccounts,
      users,
      userCount,
      pages,
      daily,
      mailStates,
      activity,
      messages,
      allBillingRecords,
      allTrialRecords,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: since.toISOString() } } }),
      prisma.invoice.count(),
      prisma.client.count(),
      prisma.proposal.count(),
      prisma.expense.count(),
      prisma.project.count(),
      prisma.task.count(),
      prisma.productEvent.groupBy({
        by: ['name', 'source'],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
      }),
      prisma.productEvent.findMany({
        where: { createdAt: { gte: live } },
        distinct: ['sessionId'],
        select: { sessionId: true },
      }),
      prisma.productEvent.findMany({
        where: { createdAt: { gte: live }, userId: { not: null } },
        distinct: ['userId'],
        select: { userId: true },
      }),
      prisma.user.findMany({
        where: userWhere,
        orderBy: { createdAt: 'desc' },
        take: 30,
        skip: (page - 1) * 30,
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
          emailNotifications: true,
          workspaceRecords: {
            where: {
              OR: [
                { kind: 'preferences', id: 'plan-trial' },
                { kind: 'billing', id: 'current' },
              ],
            },
            select: { kind: true, id: true, data: true, createdAt: true },
          },
          _count: { select: { invoices: true, proposals: true, clients: true } },
        },
      }),
      prisma.user.count({ where: userWhere }),
      prisma.productEvent.groupBy({
        by: ['path'],
        where: { createdAt: { gte: since }, name: 'page_view' },
        _count: { _all: true },
        orderBy: { _count: { path: 'desc' } },
        take: 12,
      }),
      prisma.$queryRaw<Array<{ day: string; visits: bigint; downloads: bigint }>>`
        SELECT to_char(createdat,'YYYY-MM-DD') AS day,
               COUNT(*) FILTER (WHERE name='page_view') AS visits,
               COUNT(*) FILTER (WHERE name='pdf_download') AS downloads
        FROM product_events
        WHERE createdat >= ${since}
        GROUP BY 1
        ORDER BY 1
      `,
      prisma.workspaceRecord.groupBy({
        by: ['kind'],
        where: { kind: { in: ['trial-email', 'founder-follow-up'] } },
        _count: { _all: true },
      }),
      prisma.productEvent.findMany({
        where: { createdAt: { gte: since }, name: { not: 'heartbeat' } },
        orderBy: { createdAt: 'desc' },
        take: 35,
        select: {
          id: true,
          name: true,
          path: true,
          source: true,
          createdAt: true,
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.feedback.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.workspaceRecord.findMany({
        where: { kind: 'billing', id: 'current' },
        select: { userId: true, data: true },
      }),
      prisma.workspaceRecord.findMany({
        where: { kind: 'preferences', id: 'plan-trial' },
        select: { userId: true, createdAt: true },
      }),
    ]);

    const ids = users.map((user) => user.id);
    const [downloads, lastSeen, deliveryJobs] = await Promise.all([
      prisma.productEvent.groupBy({
        by: ['userId'],
        where: { userId: { in: ids }, name: 'pdf_download' },
        _count: { _all: true },
      }),
      prisma.productEvent.groupBy({
        by: ['userId'],
        where: { userId: { in: ids } },
        _max: { createdAt: true },
      }),
      prisma.workspaceRecord.findMany({
        where: { userId: { in: ids }, kind: { in: ['trial-email', 'founder-follow-up'] } },
        select: { userId: true, kind: true, id: true, data: true },
      }),
    ]);

    // Compute Polar / subscription MRR & plan breakdown
    let paidCount = 0;
    let soloCount = 0;
    let teamCount = 0;
    let mrrCents = 0;
    for (const row of allBillingRecords) {
      const d = (row.data as Record<string, any>) || {};
      if (subscriptionEntitled(d, now.getTime())) {
        paidCount++;
        if (d.planId === 'solo') {
          soloCount++;
          mrrCents += Number(d.price?.amount || 700);
        } else if (d.planId === 'team') {
          teamCount++;
          mrrCents += Number(d.price?.amount || 1500);
        } else {
          mrrCents += Number(d.price?.amount || 800);
        }
      }
    }

    let activeTrials = 0;
    let expiredTrials = 0;
    for (const t of allTrialRecords) {
      const ends = new Date(t.createdAt).getTime() + 7 * 86400000;
      if (ends > now.getTime()) activeTrials++;
      else expiredTrials++;
    }

    return NextResponse.json(
      {
        days,
        generatedAt: now.toISOString(),
        summary: {
          totalUsers,
          newUsers,
          totalInvoices: invoices,
          totalClients: clientsCount,
          totalProposals: proposalsCount,
          totalExpenses: expensesCount,
          totalProjects: projectsCount,
          totalTasks: tasksCount,
          totalMessages: messages.length,
          bugMessages: messages.filter((m) => (m.type || '').toLowerCase() === 'bug').length,
          liveSessions: liveSessions.length,
          liveAccounts: liveAccounts.length,
          events: events.map((event) => ({
            name: event.name,
            source: event.source,
            count: event._count._all,
          })),
        },
        billing: {
          paidCount,
          soloCount,
          teamCount,
          activeTrials,
          expiredTrials,
          mrrUsd: mrrCents / 100,
        },
        messages: messages.map((m) => ({
          id: m.id,
          type: m.type || 'general',
          rating: m.rating ?? 0,
          title: m.title || 'Untitled message',
          description: m.description || '',
          email: m.email || null,
          category: m.category || null,
          createdAt: m.createdAt || null,
        })),
        users: users.map((user) => {
          const trial = user.workspaceRecords.find((record) => record.id === 'plan-trial');
          const billing = user.workspaceRecords.find((record) => record.kind === 'billing');
          const billingData = (billing?.data as Record<string, any>) || {};
          const ends = trial ? new Date(trial.createdAt).getTime() + 7 * 86400000 : null;
          const entitled = subscriptionEntitled(billingData, now.getTime());
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt,
            notifications: user.emailNotifications !== false,
            invoices: user._count.invoices,
            proposals: user._count.proposals,
            clients: user._count.clients,
            downloads: downloads.find((row) => row.userId === user.id)?._count._all || 0,
            lastSeen: lastSeen.find((row) => row.userId === user.id)?._max.createdAt || null,
            plan: entitled
              ? billingData.planId || 'paid'
              : ends && ends > now.getTime()
              ? 'trial'
              : ends
              ? 'expired'
              : 'not started',
            provider: billingData.provider || null,
            trialEndsAt: ends ? new Date(ends).toISOString() : null,
            emails: deliveryJobs
              .filter((job) => job.userId === user.id)
              .map((job) => ({
                type: job.kind,
                stage: job.id,
                state: (job.data as any)?.state || 'unknown',
              })),
          };
        }),
        page,
        totalPages: Math.max(1, Math.ceil(userCount / 30)),
        userCount,
        pages: pages.map((row) => ({ path: row.path, count: row._count._all })),
        daily: daily.map((row) => ({
          day: row.day,
          visits: Number(row.visits),
          downloads: Number(row.downloads),
        })),
        emailJobs: mailStates.map((row) => ({ kind: row.kind, count: row._count._all })),
        activity,
      },
      { headers: { 'Cache-Control': 'private, no-store' } }
    );
  } catch (error) {
    console.error('Owner CRM unavailable', { code: (error as any)?.code || 'INTERNAL' });
    return NextResponse.json(
      { error: 'Unable to load owner metrics. Check database connection.' },
      { status: 503 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const actor = await getAuthUser(request);
    if (!actor) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
    if (!isCrmOwner(actor.email)) return NextResponse.json({ error: 'Owner access required' }, { status: 403 });

    const id = request.nextUrl.searchParams.get('messageId');
    if (!id) return NextResponse.json({ error: 'messageId is required' }, { status: 400 });

    await prisma.feedback.delete({ where: { id } });
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error('Owner CRM delete message failed', { code: (error as any)?.code || 'INTERNAL' });
    return NextResponse.json({ error: 'Unable to delete message.' }, { status: 500 });
  }
}
