import { RateLimitRepository } from '../repositories/RateLimitRepository';
import { prisma } from '../config/db';


export class RateLimitingService {
  // In-memory store for sliding window timestamps: Map<bucketKey, timestamp[]>
  private static storage = new Map<string, number[]>();

  /**
   * Check rate limits across all applicable targets (API Key, User, Service)
   * Returns { allowed: boolean, limit?: number, remaining?: number, resetSeconds?: number }
   */
  static async checkRateLimit(params: {
    apiKeyId?: string | null;
    userId?: string | null;
    serviceId: string;
  }): Promise<{
    allowed: boolean;
    limit?: number;
    remaining?: number;
    resetSeconds?: number;
  }> {
    const { apiKeyId, userId, serviceId } = params;

    // 1. Fetch service details to get default rate limits
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });
    const defaultServiceLimit = service?.rateLimit || 100; // default requests per minute

    // Define windows to check
    // 60s (minute), 3600s (hour), 86400s (day)
    const checks: {
      bucketKey: string;
      limit: number;
      windowSeconds: number;
    }[] = [];

    // Target 1: Service level limits (Default or Db configured)
    const dbServiceLimit = await RateLimitRepository.findByKey(`rl:service:${serviceId}`);
    if (dbServiceLimit) {
      checks.push({
        bucketKey: `service:${serviceId}:${dbServiceLimit.windowSeconds}`,
        limit: dbServiceLimit.requestsLimit,
        windowSeconds: dbServiceLimit.windowSeconds,
      });
    } else {
      // Default service limits
      checks.push({
        bucketKey: `service:${serviceId}:60`,
        limit: defaultServiceLimit,
        windowSeconds: 60,
      });
    }

    // Target 2: API Key level limits (Default or Db configured)
    if (apiKeyId) {
      const dbKeyLimit = await RateLimitRepository.findByKey(`rl:key:${apiKeyId}`);
      if (dbKeyLimit) {
        checks.push({
          bucketKey: `key:${apiKeyId}:${dbKeyLimit.windowSeconds}`,
          limit: dbKeyLimit.requestsLimit,
          windowSeconds: dbKeyLimit.windowSeconds,
        });
      } else {
        // Default API key limits: 60 RPM, 3000 RPH, 50000 RPD
        checks.push({ bucketKey: `key:${apiKeyId}:60`, limit: 60, windowSeconds: 60 });
        checks.push({ bucketKey: `key:${apiKeyId}:3600`, limit: 3000, windowSeconds: 3600 });
        checks.push({ bucketKey: `key:${apiKeyId}:86400`, limit: 50000, windowSeconds: 86400 });
      }
    }

    // Target 3: User level limits (Default or Db configured)
    if (userId) {
      const dbUserLimit = await RateLimitRepository.findByKey(`rl:user:${userId}`);
      if (dbUserLimit) {
        checks.push({
          bucketKey: `user:${userId}:${dbUserLimit.windowSeconds}`,
          limit: dbUserLimit.requestsLimit,
          windowSeconds: dbUserLimit.windowSeconds,
        });
      } else {
        // Default User limits: 60 RPM, 3000 RPH, 50000 RPD
        checks.push({ bucketKey: `user:${userId}:60`, limit: 60, windowSeconds: 60 });
        checks.push({ bucketKey: `user:${userId}:3600`, limit: 3000, windowSeconds: 3600 });
        checks.push({ bucketKey: `user:${userId}:86400`, limit: 50000, windowSeconds: 86400 });
      }
    }

    const now = Date.now();
    let maxResetSeconds = 0;
    let worstCheck: typeof checks[0] | null = null;
    let worstRemaining = Infinity;

    // Verify all rate windows (simulate checks)
    for (const check of checks) {
      const timestamps = this.storage.get(check.bucketKey) || [];
      const windowMs = check.windowSeconds * 1000;
      
      // Filter out timestamps outside window
      const validTimestamps = timestamps.filter((t) => now - t < windowMs);
      this.storage.set(check.bucketKey, validTimestamps);

      const count = validTimestamps.length;
      const remaining = Math.max(0, check.limit - count);

      if (count >= check.limit) {
        // Exceeded! Calculate reset time
        const oldestTimestamp = validTimestamps[0] || now;
        const resetSeconds = Math.ceil((oldestTimestamp + windowMs - now) / 1000);
        
        if (resetSeconds > maxResetSeconds) {
          maxResetSeconds = resetSeconds;
          worstCheck = check;
        }
      }

      if (remaining < worstRemaining) {
        worstRemaining = remaining;
      }
    }

    if (maxResetSeconds > 0 && worstCheck) {
      // Exceeded one of the rate limits!
      return {
        allowed: false,
        limit: worstCheck.limit,
        remaining: 0,
        resetSeconds: maxResetSeconds,
      };
    }

    // If all checks passed, write hit to all buckets
    for (const check of checks) {
      const timestamps = this.storage.get(check.bucketKey) || [];
      timestamps.push(now);
      this.storage.set(check.bucketKey, timestamps);
    }

    // Return status based on the first key check
    const primaryCheck = checks[0];
    return {
      allowed: true,
      limit: primaryCheck?.limit,
      remaining: worstRemaining,
      resetSeconds: primaryCheck?.windowSeconds,
    };
  }

  /**
   * Reset rate limits for a specific target bucket
   */
  static clearBucketsForTarget(targetId: string) {
    const keys = Array.from(this.storage.keys());
    keys.forEach((key) => {
      if (key.includes(targetId)) {
        this.storage.delete(key);
      }
    });
  }
}
