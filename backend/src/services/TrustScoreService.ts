import { prisma } from '../config/db';

export type TrustTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export interface ProviderTrustReport {
  score: number;
  tier: TrustTier;
  completedTransactionsCount: number;
  successfulInvocationsCount: number;
  totalInvocationsCount: number;
  availabilityPercent: number;
  averageRating: number;
  averageResponseTimeMs: number;
  hasVerifiedWallet: boolean;
}

export class TrustScoreService {
  /**
   * Calculate Trust Score and Tier details for a specific Provider user profile
   */
  static async calculateProviderTrust(providerUserId: string): Promise<ProviderTrustReport> {
    // 1. Fetch connected wallets
    const wallets = await prisma.wallet.findMany({
      where: { userId: providerUserId },
    });
    const hasVerifiedWallet = wallets.length > 0;

    // 2. Fetch all completed payments
    const completedPaymentsCount = await prisma.payment.count({
      where: {
        service: {
          providerProfile: { userId: providerUserId },
        },
        status: { name: 'COMPLETED' },
      },
    });

    // 3. Fetch invocation log metrics
    const totalLogs = await prisma.invocationLog.count({
      where: { providerId: providerUserId },
    });

    const successLogs = await prisma.invocationLog.count({
      where: {
        providerId: providerUserId,
        statusCode: { lt: 400 },
      },
    });

    const stats = await prisma.invocationLog.aggregate({
      where: { providerId: providerUserId },
      _avg: { responseTimeMs: true },
    });

    const averageResponseTimeMs = Math.round(stats._avg.responseTimeMs || 0);

    const availabilityPercent = totalLogs > 0 ? (successLogs / totalLogs) * 100 : 100;

    // 4. Fetch ratings and reviews
    const reviews = await prisma.review.findMany({
      where: {
        service: {
          providerProfile: { userId: providerUserId },
        },
      },
      select: { rating: true },
    });

    const averageRating =
      reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 5.0;

    // 5. Compute score points (out of 100)
    let score = 0;

    // A. Availability & success logs (30 points)
    if (totalLogs === 0) {
      score += 25; // Default score if no invocations yet
    } else {
      score += (availabilityPercent / 100) * 30;
    }

    // B. Completed transactions (20 points)
    if (completedPaymentsCount >= 50) {
      score += 20;
    } else if (completedPaymentsCount >= 10) {
      score += 15;
    } else if (completedPaymentsCount > 0) {
      score += 10;
    } else {
      score += 5;
    }

    // C. Reviews (20 points)
    score += (averageRating / 5.0) * 20;

    // D. Response Time (20 points)
    if (totalLogs === 0) {
      score += 20; // Default if no invocations yet
    } else if (averageResponseTimeMs < 150) {
      score += 20;
    } else if (averageResponseTimeMs < 300) {
      score += 15;
    } else if (averageResponseTimeMs < 600) {
      score += 10;
    } else {
      score += 5;
    }

    // E. Connected Wallet (10 points)
    if (hasVerifiedWallet) {
      score += 10;
    }

    // Round the score to nearest integer
    const finalScore = Math.min(100, Math.max(0, Math.round(score)));

    // Assign Tier
    let tier: TrustTier = 'BRONZE';
    if (finalScore >= 90) {
      tier = 'PLATINUM';
    } else if (finalScore >= 75) {
      tier = 'GOLD';
    } else if (finalScore >= 50) {
      tier = 'SILVER';
    }

    return {
      score: finalScore,
      tier,
      completedTransactionsCount: completedPaymentsCount,
      successfulInvocationsCount: successLogs,
      totalInvocationsCount: totalLogs,
      availabilityPercent: parseFloat(availabilityPercent.toFixed(2)),
      averageRating: parseFloat(averageRating.toFixed(2)),
      averageResponseTimeMs,
      hasVerifiedWallet,
    };
  }
}
