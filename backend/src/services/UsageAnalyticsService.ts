import { UsageStatisticRepository } from '../repositories/UsageStatisticRepository';
import { InvocationLogRepository } from '../repositories/InvocationLogRepository';
import { ApiKeyRepository } from '../repositories/ApiKeyRepository';
import { prisma } from '../config/db';

export class UsageAnalyticsService {
  /**
   * Fetch comprehensive metrics for a provider's dashboard
   */
  static async getProviderMetrics(providerUserId: string) {
    // 1. Fetch Summary Stats (total, latency, errors, consumers)
    const summary = await UsageStatisticRepository.getSummaryStats('PROVIDER', providerUserId);

    // 2. Fetch Daily request trend (past 30 days)
    const dailyRequests = await UsageStatisticRepository.getDailyRequests('PROVIDER', providerUserId, 30);

    // 3. Find top active services
    const topServices = await UsageStatisticRepository.getTopServices(providerUserId, 5);

    // 4. Find most active AI agent consumers
    const activeAgents = await UsageStatisticRepository.getMostActiveAgents(providerUserId, 5);

    // 5. Hourly Peak usage trend
    const peakUsage = await UsageStatisticRepository.getPeakUsageHours('PROVIDER', providerUserId);

    // 6. Recent invocations
    const recentInvocations = await InvocationLogRepository.listRecentByProvider(providerUserId, 10);

    // 7. Get API key status stats (how many active, expired, revoked)
    const apiKeys = await ApiKeyRepository.listByProviderId(providerUserId);
    const keyStatusCounts = {
      total: apiKeys.length,
      active: apiKeys.filter((k) => k.isActive && k.status === 'ACTIVE').length,
      revoked: apiKeys.filter((k) => k.status === 'REVOKED').length,
      expired: apiKeys.filter((k) => k.status === 'EXPIRED').length,
    };

    return {
      summary,
      dailyRequests,
      topServices,
      activeAgents,
      peakUsage,
      recentInvocations,
      keyStatusCounts,
    };
  }

  /**
   * Fetch comprehensive metrics for an Agent (Consumer) dashboard
   */
  static async getAgentMetrics(agentUserId: string) {
    // 1. Summary Stats
    const summary = await UsageStatisticRepository.getSummaryStats('AGENT', agentUserId);

    // 2. Daily request trend
    const dailyRequests = await UsageStatisticRepository.getDailyRequests('AGENT', agentUserId, 30);

    // 3. Hourly peak times
    const peakUsage = await UsageStatisticRepository.getPeakUsageHours('AGENT', agentUserId);

    // 4. Recent invocations
    const recentInvocations = await InvocationLogRepository.listRecentByAgent(agentUserId, 15);

    // 5. Get API Key count and status
    const apiKeys = await ApiKeyRepository.listByUserId(agentUserId);
    const keyStatusCounts = {
      total: apiKeys.length,
      active: apiKeys.filter((k) => k.isActive && k.status === 'ACTIVE').length,
      revoked: apiKeys.filter((k) => k.status === 'REVOKED').length,
      expired: apiKeys.filter((k) => k.status === 'EXPIRED').length,
    };

    // 6. Get Accessible Services (services that have active API keys owned by this agent)
    const activeServiceIds = Array.from(new Set(apiKeys.map((k) => k.serviceId)));
    const accessibleServices = await prisma.service.findMany({
      where: {
        id: { in: activeServiceIds },
      },
      select: {
        id: true,
        name: true,
        slug: true,
        endpoint: true,
        status: true,
        version: true,
      },
    });

    return {
      summary,
      dailyRequests,
      peakUsage,
      recentInvocations,
      keyStatusCounts,
      accessibleServices,
    };
  }

  /**
   * Fetch system-wide metrics (Admins)
   */
  static async getSystemMetrics() {
    const summary = await prisma.invocationLog.aggregate({
      _avg: { responseTimeMs: true },
      _count: { id: true },
    });

    const errorCount = await prisma.invocationLog.count({
      where: { statusCode: { gte: 400 } },
    });

    const total = summary._count.id || 0;
    const avgLatency = Math.round(summary._avg.responseTimeMs || 0);
    const errorRate = total > 0 ? parseFloat(((errorCount / total) * 100).toFixed(2)) : 0;

    const totalKeys = await prisma.apiKey.count({ where: { deletedAt: null } });
    const totalServices = await prisma.service.count({ where: { deletedAt: null } });

    const recentInvocations = await InvocationLogRepository.listAll(20);

    return {
      totalRequests: total,
      averageResponseTimeMs: avgLatency,
      errorRatePercent: errorRate,
      totalKeys,
      totalServices,
      recentInvocations,
    };
  }
}
