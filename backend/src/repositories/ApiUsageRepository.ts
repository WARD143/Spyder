import { prisma } from '../config/db';

export class ApiUsageRepository {
  /**
   * Record API invocation usage metrics aggregated by day
   */
  static async recordUsage(
    serviceId: string,
    apiKeyId: string | null,
    userId: string | null,
    latencyMs: number,
    isError: boolean
  ) {
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of day for aggregation

    try {
      // Try to find an existing record for the combination on today's date
      const existing = await prisma.apiUsage.findFirst({
        where: {
          serviceId,
          apiKeyId,
          userId,
          date: today,
        },
      });

      if (existing) {
        return await prisma.apiUsage.update({
          where: { id: existing.id },
          data: {
            requestCount: { increment: 1 },
            errorCount: { increment: isError ? 1 : 0 },
            totalLatencyMs: { increment: latencyMs },
          },
        });
      } else {
        return await prisma.apiUsage.create({
          data: {
            serviceId,
            apiKeyId,
            userId,
            date: today,
            requestCount: 1,
            errorCount: isError ? 1 : 0,
            totalLatencyMs: latencyMs,
          },
        });
      }
    } catch (err) {
      // Log error but do not fail key request (resiliency)
      console.error('Failed to aggregate API usage:', err);
    }
  }

  /**
   * Get usages by API key ID
   */
  static async getByApiKeyId(apiKeyId: string) {
    return prisma.apiUsage.findMany({
      where: { apiKeyId },
      orderBy: { date: 'asc' },
    });
  }

  /**
   * Get usage for a specific service
   */
  static async getByServiceId(serviceId: string) {
    return prisma.apiUsage.findMany({
      where: { serviceId },
      orderBy: { date: 'asc' },
    });
  }
}
