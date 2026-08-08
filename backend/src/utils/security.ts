import crypto from 'crypto';
import { Request } from 'express';
import { prisma } from '../config/db';

/**
 * Generate a prefix-identifiable plaintext API Key
 */
export function generatePlaintextApiKey(serviceSlug: string = 'default'): string {
  const randomBytes = crypto.randomBytes(24).toString('hex');
  const cleanSlug = serviceSlug.toLowerCase().replace(/[^a-z0-9]/g, '');
  return `ak_${cleanSlug}_${randomBytes}`;
}

/**
 * Compute the SHA-256 hash of an API Key for secure database storage
 */
export function hashApiKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

/**
 * Timing-safe key comparison to mitigate timing attacks on authentication checks
 */
export function compareApiKeys(plaintextKey: string, hashedKey: string): boolean {
  const userKeyHash = hashApiKey(plaintextKey);
  const userKeyBuffer = Buffer.from(userKeyHash);
  const dbKeyBuffer = Buffer.from(hashedKey);

  if (userKeyBuffer.length !== dbKeyBuffer.length) {
    return false;
  }
  return crypto.timingSafeEqual(userKeyBuffer, dbKeyBuffer);
}

/**
 * Placeholder for replay attack prevention
 * In production: checks request headers for a timestamp and unique signature nonce,
 * verifying that the timestamp is within 5 minutes and the nonce hasn't been used.
 */
export function validateReplayAttack(req: Request): { isValid: boolean; error?: string } {
  const nonce = req.headers['x-request-nonce'];
  const timestamp = req.headers['x-request-timestamp'];

  if (!nonce || !timestamp) {
    // Phase 6 placeholder: Warn/log but proceed if not strictly enforced yet.
    return { isValid: true };
  }

  const reqTime = parseInt(timestamp as string, 10);
  const now = Math.floor(Date.now() / 1000);

  // Check clock drift (max 5 minutes)
  if (Math.abs(now - reqTime) > 300) {
    return { isValid: false, error: 'Request expired (timestamp out of bounds)' };
  }

  // Check nonce replay (e.g. check Redis or Database)
  // For Phase 6 we assume valid, return true.
  return { isValid: true };
}

/**
 * Write a record to the system audit logs for critical security events
 */
export async function logAuditAction(
  userId: string | null,
  action: string,
  details: string | null = null,
  ipAddress: string | null = null
) {
  try {
    await prisma.auditLog.create({
      data: {
        userId,
        action,
        details,
        ipAddress,
      },
    });
  } catch (err) {
    console.error('Audit logger failed:', err);
  }
}

/**
 * Log suspicious activities such as unauthorized key queries or rate limit bans
 */
export async function logSuspiciousActivity(
  reason: string,
  req: Request,
  userId: string | null = null
) {
  const details = JSON.stringify({
    reason,
    method: req.method,
    url: req.originalUrl || req.url,
    headers: {
      host: req.headers.host,
      userAgent: req.headers['user-agent'],
      referer: req.headers.referer,
    },
    ip: req.ip || req.socket.remoteAddress,
  });

  console.warn(`[SECURITY WARN] Suspicious activity detected: ${reason} from IP ${req.ip}`);

  await logAuditAction(
    userId,
    'SUSPICIOUS_ACTIVITY',
    details,
    req.ip || null
  );
}
