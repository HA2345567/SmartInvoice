import { PrismaClient } from '@prisma/client';

export function configuredDatasourceUrl(raw = process.env.DATABASE_URL, requestedLimit = process.env.PRISMA_CONNECTION_LIMIT) {
  if (!raw) return undefined;
  try {
    const url = new URL(raw);
    // Neon's modern pooler supports named prepared statements. Legacy mode
    // disables their cache and adds transaction round trips to ordinary reads.
    if (url.hostname.endsWith('.neon.tech') && url.hostname.includes('-pooler.')) {
      url.searchParams.delete('pgbouncer');
    }
    const requested = Number.parseInt(requestedLimit || '25', 10);
    const limit = Number.isFinite(requested) ? Math.max(1, Math.min(50, requested)) : 25;
    if (!url.searchParams.has('connection_limit')) url.searchParams.set('connection_limit', String(limit));
    if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '15');
    return url.toString();
  } catch {
    return raw;
  }
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasourceUrl: configuredDatasourceUrl(),
    // Multi-statement workspace operations include network round trips to PostgreSQL.
    // Delivery/import jobs override this with their own bounded deadline.
    transactionOptions: {maxWait: 5_000, timeout: 15_000},
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

// Next's production route bundles may evaluate this module independently.
// One process must share one pool in production as well as development.
globalForPrisma.prisma = prisma;

export default prisma;
