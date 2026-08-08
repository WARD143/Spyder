import { prisma } from '../config/db';

export class RateLimitRepository {
  /**
   * Find rate limit config by identifier key
   */
  static async findByKey(key: string) {
    return prisma.rateLimit.findUnique({
      where: { key },
    });
  }

  /**
   * Upsert a rate limit configuration
   */
  static async upsert(
    key: string,
    type: 'API_KEY' | 'USER' | 'SERVICE',
    targetId: string,
    requestsLimit: number,
    windowSeconds: number
  ) {
    return prisma.rateLimit.upsert({
      where: { key },
      update: {
        requestsLimit,
        windowSeconds,
      },
      create: {
        key,
        type,
        targetId,
        requestsLimit,
        windowSeconds,
      },
    });
  }

  /**
   * List rate limits associated with a target
   */
  static async listByTarget(targetId: string) {
    return prisma.rateLimit.findMany({
      where: { targetId },
    });
  }

  /**
   * Delete rate limit policy
   */
  static async deleteByKey(key: string) {
    return prisma.rateLimit.delete({
      where: { key },
    });
  }
}
