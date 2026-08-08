import { Request, Response, NextFunction } from 'express';
import { ApiKeyService } from '../services/ApiKeyService';
import { RateLimitingService } from '../services/RateLimitingService';
import { AccessPolicyRepository } from '../repositories/AccessPolicyRepository';
import { InvocationLogRepository } from '../repositories/InvocationLogRepository';
import { ApiUsageRepository } from '../repositories/ApiUsageRepository';
import { prisma } from '../config/db';
import { logAuditAction } from '../utils/security';
import { AuthenticatedRequest } from './auth';
import { ValidationError, NotFoundError, AuthorizationError, AppError } from '../utils/errors';

export interface GatewayRequest extends AuthenticatedRequest {
  gatewayContext?: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    apiKeyRecord: any;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    serviceRecord: any;
    userId: string;
  };
}

/**
 * Reusable API Gateway Middleware
 * Performs: key validation, scope validation, ownership checks, rate limiting, and setup context.
 */
export async function gatewayMiddleware(
  req: GatewayRequest,
  res: Response,
  next: NextFunction
) {
  const serviceId = req.params.serviceId || req.body.serviceId;
  const startTime = Date.now();

  if (!serviceId) {
    return next(new ValidationError('Missing Service ID parameter in query, body, or route path'));
  }

  // 1. Retrieve Service Details
  let service;
  try {
    service = await prisma.service.findUnique({
      where: { id: serviceId },
      include: { providerProfile: true },
    });
  } catch (err) {
    return next(new AppError('Failed to fetch service registry information', 500));
  }

  if (!service || service.deletedAt) {
    return next(new NotFoundError('Target service not registered or active'));
  }

  if (!service.isActive || service.status !== 'PUBLISHED') {
    return next(new AppError('Service is currently offline, archived, or in draft state', 503));
  }

  // 2. Extract API Key
  let apiKeyStr = req.headers['x-api-key'] as string;
  if (!apiKeyStr) {
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      apiKeyStr = authHeader.split(' ')[1];
    }
  }

  if (!apiKeyStr) {
    // Record unauthorized invocation failure in db
    await recordInvocationError(serviceId, null, null, service.providerProfile.userId, req, 401, 'Missing API Key in headers', startTime);
    return next(new AuthorizationError('API Key is required to call endpoints on this service'));
  }

  // 3. Validate API Key and check required INVOKE scope
  let keyValidation;
  try {
    keyValidation = await ApiKeyService.validateKey(apiKeyStr, 'INVOKE');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (err: any) {
    await recordInvocationError(serviceId, null, null, service.providerProfile.userId, req, 403, err.message, startTime);
    return next(err);
  }

  if (!keyValidation.isValid) {
    const status = 403;
    const reason = keyValidation.reason || 'Invalid API Key';
    await recordInvocationError(serviceId, null, null, service.providerProfile.userId, req, status, reason, startTime);
    await logAuditAction(null, 'UNAUTHORIZED_GATEWAY_ATTEMPT', `Failed validation: ${reason} for key prefix: ${apiKeyStr.slice(0, 16)}`, req.ip);
    return next(new AuthorizationError(reason));
  }

  const keyRecord = keyValidation.record;
  if (!keyRecord) {
    return next(new AuthorizationError('API Key record not found'));
  }

  // 4. Validate Access Policy (Public, Private, Restricted, etc.)
  try {
    const policy = await AccessPolicyRepository.findByServiceId(serviceId);
    if (policy) {
      const level = policy.accessLevel.toUpperCase();
      if (level === 'PRIVATE') {
        if (keyRecord.userId !== service.providerProfile.userId) {
          await recordInvocationError(serviceId, keyRecord.id, keyRecord.userId, service.providerProfile.userId, req, 403, 'Service visibility is Private', startTime);
          return next(new AuthorizationError('Access denied. Service is set to Private.'));
        }
      } else if (level === 'RESTRICTED') {
        const allowed = policy.allowedUsers || '';
        const allowedList = allowed.split(',').map((u) => u.trim());
        const isAllowed = allowedList.includes(keyRecord.userId) || 
                          allowedList.map(u => u.toLowerCase()).includes(keyRecord.user.email.toLowerCase());
        
        if (!isAllowed) {
          await recordInvocationError(serviceId, keyRecord.id, keyRecord.userId, service.providerProfile.userId, req, 403, 'Consumer not on access whitelist', startTime);
          return next(new AuthorizationError('Access denied. Agent/User is not on the restricted access policy list.'));
        }
      }
    }
  } catch (policyErr) {
    return next(new AppError('Failed to run access policy verification checks', 500));
  }

  // 5. Check Rate Limits
  try {
    const limitCheck = await RateLimitingService.checkRateLimit({
      apiKeyId: keyRecord.id,
      userId: keyRecord.userId,
      serviceId,
    });

    if (!limitCheck.allowed) {
      res.setHeader('Retry-After', limitCheck.resetSeconds?.toString() || '60');
      await recordInvocationError(serviceId, keyRecord.id, keyRecord.userId, service.providerProfile.userId, req, 429, 'Rate limit exceeded', startTime);
      return next(new AppError(`Rate limit exceeded. Please retry in ${limitCheck.resetSeconds} seconds.`, 429));
    }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (limErr: any) {
    if (limErr.statusCode === 429) return next(limErr);
    return next(new AppError('Failed to verify API rate limiting checks', 500));
  }

  // 6. Bind to Request context and call next
  req.gatewayContext = {
    apiKeyRecord: keyRecord,
    serviceRecord: service,
    userId: keyRecord.userId,
  };

  next();
}

/**
 * Helper to record invocation errors asynchronously
 */
async function recordInvocationError(
  serviceId: string,
  apiKeyId: string | null,
  userId: string | null,
  providerId: string | null,
  req: Request,
  statusCode: number,
  errorMessage: string,
  startTime: number
) {
  const duration = Date.now() - startTime;
  const requestSize = JSON.stringify(req.body || {}).length;

  InvocationLogRepository.create({
    serviceId,
    userId,
    apiKeyId,
    providerId,
    endpoint: req.originalUrl || req.url,
    method: req.method,
    statusCode,
    responseTimeMs: duration,
    ipAddress: req.ip || null,
    userAgent: req.headers['user-agent'] || null,
    requestSize,
    responseSize: 0,
    errorMessage,
  }).catch((err) => console.error('Failed to log invocation error:', err));

  ApiUsageRepository.recordUsage(serviceId, apiKeyId, userId, duration, true)
    .catch((err) => console.error('Failed to record invocation error usage metrics:', err));
}
