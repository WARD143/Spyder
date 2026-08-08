import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

export const prisma =
  global.prisma ||
  new PrismaClient({
    log: [
      { emit: 'event', level: 'query' },
      { emit: 'event', level: 'error' },
      { emit: 'event', level: 'info' },
      { emit: 'event', level: 'warn' },
    ],
  });

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

// Bind Prisma logs to Winston logger
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(prisma as any).$on('query', (e: any) => {
  logger.debug(`Prisma SQL: ${e.query} - Duration: ${e.duration}ms`);
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(prisma as any).$on('error', (e: any) => {
  logger.error(`Prisma Engine Error: ${e.message}`);
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(prisma as any).$on('info', (e: any) => {
  logger.info(`Prisma Engine Info: ${e.message}`);
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(prisma as any).$on('warn', (e: any) => {
  logger.warn(`Prisma Engine Warning: ${e.message}`);
});
