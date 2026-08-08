import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import os from 'os';

/**
 * GET /admin/monitoring
 */
export async function getMonitoringData(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    // 1. Calculate System Telemetry
    const systemUptime = os.uptime();
    const memoryFree = os.freemem();
    const memoryTotal = os.totalmem();
    const memoryUsagePercent = ((memoryTotal - memoryFree) / memoryTotal) * 100;

    // 2. Ping Database
    let databaseStatus = 'ONLINE';
    let databaseLatency = 0;
    try {
      const dbStart = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      databaseLatency = Date.now() - dbStart;
    } catch (err) {
      databaseStatus = 'OFFLINE';
    }

    // 3. Ping Algorand Testnet node
    let algorandStatus = 'ONLINE';
    let algorandLatency = 0;
    try {
      const algoStart = Date.now();
      const fetchRes = await fetch('https://testnet-api.algonode.cloud/health');
      algorandLatency = Date.now() - algoStart;
      if (!fetchRes.ok) {
        algorandStatus = 'DEGRADED';
      }
    } catch (err) {
      algorandStatus = 'OFFLINE';
    }

    // 4. Compile Gateway Metrics
    const invocationStats = await prisma.invocationLog.aggregate({
      _avg: {
        responseTimeMs: true,
      },
      _count: {
        id: true,
      },
    });

    const averageLatency = invocationStats._avg.responseTimeMs || 0;
    const totalGatewayCalls = invocationStats._count.id || 0;

    // 5. Query payment status queues
    const totalWallets = await prisma.wallet.count();
    const paymentCounts = await prisma.payment.groupBy({
      by: ['statusId'],
      _count: {
        id: true,
      },
    });

    const paymentStatuses = await prisma.paymentStatus.findMany();
    const statusMap: Record<string, string> = {};
    paymentStatuses.forEach((s) => {
      statusMap[s.id] = s.name;
    });

    const queueSummary = paymentCounts.map((group) => ({
      status: statusMap[group.statusId] || 'UNKNOWN',
      count: group._count.id,
    }));

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        system: {
          uptime: systemUptime,
          memoryUsagePercent,
          cpuCores: os.cpus().length,
          platform: os.platform(),
        },
        database: {
          status: databaseStatus,
          latencyMs: databaseLatency,
        },
        algorand: {
          status: algorandStatus,
          latencyMs: algorandLatency,
        },
        gateway: {
          totalCalls: totalGatewayCalls,
          averageResponseTimeMs: averageLatency,
          status: 'ACTIVE',
        },
        payments: {
          totalWalletsConnected: totalWallets,
          queue: queueSummary,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
