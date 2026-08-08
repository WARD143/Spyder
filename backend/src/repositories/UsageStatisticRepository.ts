import { prisma } from '../config/db';

export class UsageStatisticRepository {
  /**
   * Calculate daily requests for a target over the past N days
   */
  static async getDailyRequests(targetType: 'PROVIDER' | 'AGENT' | 'SERVICE', targetId: string, days: number = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const logs = await prisma.invocationLog.findMany({
      where: {
        createdAt: { gte: startDate },
        ...(targetType === 'PROVIDER' ? { providerId: targetId } : {}),
        ...(targetType === 'AGENT' ? { userId: targetId } : {}),
        ...(targetType === 'SERVICE' ? { serviceId: targetId } : {}),
      },
      select: { createdAt: true },
    });

    // Aggregate by day string (YYYY-MM-DD)
    const counts: { [date: string]: number } = {};
    for (let i = 0; i < days; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const str = d.toISOString().split('T')[0];
      counts[str] = 0;
    }

    logs.forEach((log) => {
      const dateStr = log.createdAt.toISOString().split('T')[0];
      if (counts[dateStr] !== undefined) {
        counts[dateStr]++;
      } else {
        counts[dateStr] = 1;
      }
    });

    return Object.keys(counts)
      .map((date) => ({ date, count: counts[date] }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Aggregate average latency, error rate, total counts, and unique consumers
   */
  static async getSummaryStats(targetType: 'PROVIDER' | 'AGENT' | 'SERVICE', targetId: string) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {};
    if (targetType === 'PROVIDER') whereClause.providerId = targetId;
    if (targetType === 'AGENT') whereClause.userId = targetId;
    if (targetType === 'SERVICE') whereClause.serviceId = targetId;

    const summary = await prisma.invocationLog.aggregate({
      where: whereClause,
      _avg: {
        responseTimeMs: true,
      },
      _count: {
        id: true,
      },
    });

    const errorCount = await prisma.invocationLog.count({
      where: {
        ...whereClause,
        statusCode: { gte: 400 },
      },
    });

    const total = summary._count.id || 0;
    const avgLatency = Math.round(summary._avg.responseTimeMs || 0);
    const errorRate = total > 0 ? parseFloat(((errorCount / total) * 100).toFixed(2)) : 0;

    // Unique consumers count
    let uniqueConsumers = 0;
    if (targetType === 'PROVIDER' || targetType === 'SERVICE') {
      const distinctUsers = await prisma.invocationLog.groupBy({
        by: ['userId'],
        where: {
          ...whereClause,
          userId: { not: null },
        },
      });
      uniqueConsumers = distinctUsers.length;
    }

    return {
      totalRequests: total,
      averageResponseTimeMs: avgLatency,
      errorRatePercent: errorRate,
      uniqueConsumers,
    };
  }

  /**
   * Find peak usage hours (grouped by hour of day 0-23)
   */
  static async getPeakUsageHours(targetType: 'PROVIDER' | 'AGENT' | 'SERVICE', targetId: string) {
    const logs = await prisma.invocationLog.findMany({
      where: {
        ...(targetType === 'PROVIDER' ? { providerId: targetId } : {}),
        ...(targetType === 'AGENT' ? { userId: targetId } : {}),
        ...(targetType === 'SERVICE' ? { serviceId: targetId } : {}),
      },
      select: { createdAt: true },
    });

    const hourlyCounts = Array(24).fill(0);
    logs.forEach((log) => {
      const hour = new Date(log.createdAt).getHours();
      hourlyCounts[hour]++;
    });

    return hourlyCounts.map((count, hour) => ({
      hour: `${hour.toString().padStart(2, '0')}:00`,
      count,
    }));
  }

  /**
   * Find most active agents consuming services
   */
  static async getMostActiveAgents(providerUserId: string, limit: number = 5) {
    const activeAgents = await prisma.invocationLog.groupBy({
      by: ['userId'],
      where: {
        providerId: providerUserId,
        userId: { not: null },
      },
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: limit,
    });

    // Populate emails
    const result = [];
    for (const item of activeAgents) {
      if (item.userId) {
        const user = await prisma.user.findUnique({
          where: { id: item.userId },
          select: { email: true },
        });
        result.push({
          agentId: item.userId,
          email: user?.email || 'unknown@agent.com',
          requestsCount: item._count.id,
        });
      }
    }
    return result;
  }

  /**
   * Find top services by usage count
   */
  static async getTopServices(providerUserId: string, limit: number = 5) {
    const topServices = await prisma.invocationLog.groupBy({
      by: ['serviceId'],
      where: {
        providerId: providerUserId,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: limit,
    });

    const result = [];
    for (const item of topServices) {
      const service = await prisma.service.findUnique({
        where: { id: item.serviceId },
        select: { name: true, slug: true },
      });
      if (service) {
        result.push({
          serviceId: item.serviceId,
          name: service.name,
          slug: service.slug,
          requestsCount: item._count.id,
        });
      }
    }
    return result;
  }
}
