import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

let inflightCheck: Promise<number> | null = null;

async function measureDbPing(): Promise<number> {
  if (!inflightCheck) {
    const start = Date.now();
    inflightCheck = prisma.$queryRaw`SELECT 1`
      .then(() => Date.now() - start)
      .finally(() => {
        inflightCheck = null;
      });
  }
  return inflightCheck;
}

export async function GET() {
  const start = Date.now();
  try {
    const latencyMs = await measureDbPing();
    return NextResponse.json({
      status: 'ok',
      db: 'connected',
      latencyMs,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[HEALTH_CHECK]', error);
    return NextResponse.json(
      {
        status: 'error',
        db: 'disconnected',
        latencyMs: Date.now() - start,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
