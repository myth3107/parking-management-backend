import { PrismaClient } from '@prisma/client';
import { logger } from './logger';
import { env } from './env';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma =
  global.prisma ||
  new PrismaClient({
    log:
      env.NODE_ENV === 'development'
        ? [
            { emit: 'event', level: 'query' },
            { emit: 'event', level: 'error' },
            { emit: 'event', level: 'info' },
            { emit: 'event', level: 'warn' },
          ]
        : [{ emit: 'event', level: 'error' }],
  });

if (env.NODE_ENV === 'development') {
  global.prisma = prisma;
}

// Redirect Prisma query logging to Winston
if (env.NODE_ENV === 'development') {
  (prisma as any).$on('query', (e: any) => {
    logger.debug(`[Prisma DB Query] ${e.query} | Params: ${e.params} | Duration: ${e.duration}ms`);
  });
}

(prisma as any).$on('error', (e: any) => {
  logger.error(`[Prisma DB Error] ${e.message}`);
});

(prisma as any).$on('info', (e: any) => {
  logger.info(`[Prisma DB Info] ${e.message}`);
});

(prisma as any).$on('warn', (e: any) => {
  logger.warn(`[Prisma DB Warning] ${e.message}`);
});

export async function connectDatabase() {
  try {
    await prisma.$connect();
    logger.info('Database connection established successfully.');
  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
}

export async function disconnectDatabase() {
  try {
    await prisma.$disconnect();
    logger.info('Database connection disconnected successfully.');
  } catch (error) {
    logger.error('Database disconnection failed:', error);
  }
}
