import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

let inflightCheck: Promise<number> | null = null;

const DB_PING_TIMEOUT_MS = 5_000;

async function measureDbPing(): Promise<number> {
  if (!inflightCheck) {
    const start = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Database ping timed out')), DB_PING_TIMEOUT_MS);
    });
    inflightCheck = Promise.race([
      prisma.$queryRaw`SELECT 1`.then(() => Date.now() - start),
      timeout,
    ]).finally(() => {
      if (timer) clearTimeout(timer);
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
