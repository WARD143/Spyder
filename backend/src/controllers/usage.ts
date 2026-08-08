import { Response, NextFunction } from 'express';
import { UsageAnalyticsService } from '../services/UsageAnalyticsService';
import { UsageStatisticRepository } from '../repositories/UsageStatisticRepository';
import { AuthenticatedRequest } from '../middleware/auth';
import { AuthorizationError } from '../utils/errors';
import { prisma } from '../config/db';

/**
 * GET /usage
 * Retrieve aggregated analytics for dashboards depending on user role
 */
export async function getAggregatedUsage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    let report;
    if (req.user.role === 'ADMIN') {
      report = await UsageAnalyticsService.getSystemMetrics();
    } else if (req.user.role === 'PROVIDER') {
      report = await UsageAnalyticsService.getProviderMetrics(req.user.id);
    } else {
      // AGENT
      report = await UsageAnalyticsService.getAgentMetrics(req.user.id);
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: report,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /usage/services
 * Grouped service metrics for provider or system administration
 */
export async function getServiceUsage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    let services = [];
    if (req.user.role === 'ADMIN') {
      services = await prisma.service.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true, slug: true },
      });
    } else if (req.user.role === 'PROVIDER') {
      services = await prisma.service.findMany({
        where: {
          providerProfile: { userId: req.user.id },
          deletedAt: null,
        },
        select: { id: true, name: true, slug: true },
      });
    } else {
      return next(new AuthorizationError('Access denied. Consumer role cannot query service metrics.'));
    }

    // Retrieve stats for each service
    const results = [];
    for (const service of services) {
      const stats = await UsageStatisticRepository.getSummaryStats('SERVICE', service.id);
      results.push({
        id: service.id,
        name: service.name,
        slug: service.slug,
        ...stats,
      });
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        services: results,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /usage/providers
 * Summary of all providers' metrics (Admin-restricted)
 */
export async function getProviderUsage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    if (req.user.role !== 'ADMIN' && req.user.role !== 'PROVIDER') {
      return next(new AuthorizationError('Access denied. Administrator privileges required.'));
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let providers: any[] = [];
    if (req.user.role === 'ADMIN') {
      providers = await prisma.providerProfile.findMany({
        select: { id: true, companyName: true, userId: true },
      });
    } else {
      // Return just themselves
      const profile = await prisma.providerProfile.findFirst({
        where: { userId: req.user.id },
        select: { id: true, companyName: true, userId: true },
      });
      if (profile) providers = [profile];
    }

    const results = [];
    for (const provider of providers) {
      const stats = await UsageStatisticRepository.getSummaryStats('PROVIDER', provider.userId);
      results.push({
        id: provider.id,
        companyName: provider.companyName || 'Aether Stakeholder',
        userId: provider.userId,
        ...stats,
      });
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        providers: results,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /usage/agents
 * Summary of active consumers / agent metrics (Provider or Admin restricted)
 */
export async function getAgentUsage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    if (req.user.role !== 'ADMIN' && req.user.role !== 'PROVIDER') {
      return next(new AuthorizationError('Access denied. Provider or Administrator privileges required.'));
    }

    let agents: string[] = [];
    if (req.user.role === 'ADMIN') {
      // Find all unique user consumer entries in logs
      const distinctUsers = await prisma.invocationLog.groupBy({
        by: ['userId'],
        where: { userId: { not: null } },
      });
      agents = distinctUsers.map((item) => item.userId) as string[];
    } else {
      // Providers see active consumers of their own services
      const distinctUsers = await prisma.invocationLog.groupBy({
        by: ['userId'],
        where: {
          providerId: req.user.id,
          userId: { not: null },
        },
      });
      agents = distinctUsers.map((item) => item.userId) as string[];
    }

    const results = [];
    for (const agentId of agents) {
      const stats = await UsageStatisticRepository.getSummaryStats('AGENT', agentId);
      const user = await prisma.user.findUnique({
        where: { id: agentId },
        select: { email: true, agentProfile: true },
      });
      results.push({
        id: agentId,
        email: user?.email || 'unknown@agent.com',
        agentName: user?.agentProfile?.agentName || 'AI Agent',
        ...stats,
      });
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        agents: results,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /usage/history
 * Fetch invocation logs for authenticated user
 */
export async function getInvocationHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    let logs;
    if (req.user.role === 'ADMIN') {
      logs = await prisma.invocationLog.findMany({
        include: {
          service: {
            include: { providerProfile: true }
          },
          user: { select: { email: true } },
          apiKey: true
        },
        orderBy: { createdAt: 'desc' }
      });
    } else if (req.user.role === 'PROVIDER') {
      logs = await prisma.invocationLog.findMany({
        where: { providerId: req.user.id },
        include: {
          service: {
            include: { providerProfile: true }
          },
          user: { select: { email: true } },
          apiKey: true
        },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      logs = await prisma.invocationLog.findMany({
        where: { userId: req.user.id },
        include: {
          service: {
            include: { providerProfile: true }
          },
          apiKey: true
        },
        orderBy: { createdAt: 'desc' }
      });
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { logs }
    });
  } catch (err) {
    return next(err);
  }
}
