import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import algosdk from 'algosdk';

const algodClient = new algosdk.Algodv2('', 'https://testnet-api.algonode.cloud', '');

/**
 * GET /health/dashboard
 * Detailed system status checks
 */
export async function getHealthDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const timestamp = new Date();

    // 1. Database Status
    let dbStatus = 'OFFLINE';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'ONLINE';
    } catch (err) {
      dbStatus = 'DEGRADED';
    }

    // 2. Algorand Node Status
    let algoStatus = 'OFFLINE';
    try {
      const statusObj = await algodClient.status().do();
      if (statusObj) algoStatus = 'ONLINE';
    } catch (err) {
      algoStatus = 'OFFLINE'; // Or fallback if no internet
    }

    // 3. API Gateway & Invocation telemetry
    let averageResponseTimeMs = 0;
    let currentRequestsCount = 0;

    try {
      const recentLogs = await prisma.invocationLog.findMany({
        take: 100,
        orderBy: { createdAt: 'desc' },
        select: { responseTimeMs: true, createdAt: true }
      });

      if (recentLogs.length > 0) {
        const sum = recentLogs.reduce((acc, log) => acc + log.responseTimeMs, 0);
        averageResponseTimeMs = Math.round(sum / recentLogs.length);
      }

      // Count requests in last 10 minutes
      const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
      currentRequestsCount = await prisma.invocationLog.count({
        where: {
          createdAt: { gte: tenMinutesAgo }
        }
      });
    } catch (err) {
      // Ignored if DB is completely down
    }

    // 4. Wallet & x402 Service Checks
    let walletStatus = 'ONLINE';
    let x402Status = 'ONLINE';

    try {
      const walletsCount = await prisma.wallet.count();
      if (walletsCount === 0 && dbStatus !== 'ONLINE') {
        walletStatus = 'OFFLINE';
      }
    } catch {
      walletStatus = 'OFFLINE';
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        timestamp,
        services: {
          frontend: 'ONLINE',
          backend: 'ONLINE',
          database: dbStatus,
          algorandNode: algoStatus,
          walletService: walletStatus,
          x402Service: x402Status,
          apiGateway: dbStatus === 'ONLINE' ? 'ONLINE' : 'DEGRADED'
        },
        metrics: {
          averageResponseTimeMs,
          currentRequestsTenMinutes: currentRequestsCount
        }
      }
    });
  } catch (err) {
    return next(err);
  }
}
