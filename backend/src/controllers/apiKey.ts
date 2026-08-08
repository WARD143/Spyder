import { Response, NextFunction } from 'express';
import { ApiKeyService } from '../services/ApiKeyService';
import { ApiKeyRepository } from '../repositories/ApiKeyRepository';
import { ApiUsageRepository } from '../repositories/ApiUsageRepository';
import { AuthenticatedRequest } from '../middleware/auth';
import { z } from 'zod';
import { ValidationError, NotFoundError, AuthorizationError } from '../utils/errors';
import { logAuditAction } from '../utils/security';
import { prisma } from '../config/db';

// Zod schemas for input validation
const createKeySchema = z.object({
  name: z.string().min(3, 'API Key name must be at least 3 characters long').max(100),
  serviceId: z.string().uuid('Invalid service ID format'),
  expiresAt: z.string().datetime({ message: 'ExpiresAt must be a valid ISO Date String' }).optional().nullable(),
  scopes: z.array(z.enum(['READ', 'WRITE', 'INVOKE', 'ANALYTICS', 'ADMIN'])).default(['READ', 'WRITE', 'INVOKE']),
});

const updateKeySchema = z.object({
  name: z.string().min(3).max(100).optional(),
  isActive: z.boolean().optional(),
  expiresAt: z.string().datetime().optional().nullable(),
  scopes: z.array(z.enum(['READ', 'WRITE', 'INVOKE', 'ANALYTICS', 'ADMIN'])).optional(),
});

/**
 * POST /apikeys
 * Create a new API Key for a service
 */
export async function createApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated context'));
    }

    const parsed = createKeySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ValidationError('Invalid API Key inputs', parsed.error.format()));
    }

    const { name, serviceId, expiresAt, scopes } = parsed.data;
    const expiresDate = expiresAt ? new Date(expiresAt) : null;

    const result = await ApiKeyService.generateKey(
      name,
      serviceId,
      req.user.id,
      expiresDate,
      scopes
    );

    // Audit log key creation
    await logAuditAction(
      req.user.id,
      'API_KEY_CREATED',
      `API Key: ${result.record?.displayPrefix}... created for service: ${serviceId}`,
      req.ip
    );

    // Create API Key generation notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'API Key Generated',
        message: `Successfully generated API Key "${name}" for service ID ${serviceId}.`
      }
    }).catch(console.error);

    return res.status(201).json({
      status: 'success',
      statusCode: 201,
      message: 'API Key generated successfully. Save the key now as it will not be displayed again.',
      data: {
        apiKey: result.apiKey,
        id: result.record?.id,
        name: result.record?.name,
        displayPrefix: result.record?.displayPrefix,
        serviceId: result.record?.serviceId,
        userId: result.record?.userId,
        isActive: result.record?.isActive,
        status: result.record?.status,
        scopes: result.record?.scopes.split(','),
        expiresAt: result.record?.expiresAt,
        createdAt: result.record?.createdAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /apikeys
 * List keys depending on caller's role (Agent, Provider, or Admin)
 */
export async function getApiKeys(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated context'));
    }

    let keys = [];
    if (req.user.role === 'ADMIN') {
      keys = await ApiKeyRepository.listAll();
    } else if (req.user.role === 'PROVIDER') {
      // List keys issued for services the provider owns, and keys they own directly
      const providerKeys = await ApiKeyRepository.listByProviderId(req.user.id);
      const personalKeys = await ApiKeyRepository.listByUserId(req.user.id);
      
      // Merge unique keys
      const merged = new Map();
      providerKeys.forEach((k) => merged.set(k.id, k));
      personalKeys.forEach((k) => merged.set(k.id, k));
      keys = Array.from(merged.values());
    } else {
      // Agents can only see keys they generated / own
      keys = await ApiKeyRepository.listByUserId(req.user.id);
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        apiKeys: keys.map((k) => ({
          id: k.id,
          name: k.name,
          displayPrefix: k.displayPrefix,
          serviceId: k.serviceId,
          serviceName: k.service?.name,
          userId: k.userId,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ownerEmail: (k as any).user?.email || null,
          isActive: k.isActive,
          status: k.status,
          scopes: k.scopes.split(','),
          usageCount: k.usageCount,
          lastUsedAt: k.lastUsedAt,
          expiresAt: k.expiresAt,
          createdAt: k.createdAt,
        })),
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /apikeys/:id
 * Update API key parameters (rename or adjust scopes/expiration)
 */
export async function updateApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated context'));
    }

    const { id } = req.params;
    const parsed = updateKeySchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ValidationError('Invalid update inputs', parsed.error.format()));
    }

    const existing = await ApiKeyRepository.findById(id);
    if (!existing) {
      return next(new NotFoundError('API Key not found'));
    }

    // Verify ownership
    const isOwner = existing.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';
    if (!isOwner && !isAdmin) {
      return next(new AuthorizationError('Forbidden: Access denied to API key settings'));
    }

    const { name, isActive, expiresAt, scopes } = parsed.data;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateDto: any = {};
    if (name !== undefined) updateDto.name = name;
    if (isActive !== undefined) updateDto.isActive = isActive;
    if (expiresAt !== undefined) updateDto.expiresAt = expiresAt ? new Date(expiresAt) : null;
    if (scopes !== undefined) updateDto.scopes = scopes;

    const updated = await ApiKeyRepository.update(id, updateDto);

    await logAuditAction(
      req.user.id,
      'API_KEY_UPDATED',
      `API Key: ${updated?.displayPrefix} parameters updated.`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'API Key updated successfully',
      data: {
        id: updated?.id,
        name: updated?.name,
        displayPrefix: updated?.displayPrefix,
        isActive: updated?.isActive,
        status: updated?.status,
        scopes: updated?.scopes.split(','),
        expiresAt: updated?.expiresAt,
        updatedAt: updated?.updatedAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /apikeys/:id
 * Revoke and soft delete API key
 */
export async function deleteApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated context'));
    }

    const { id } = req.params;
    await ApiKeyService.revokeKey(id, req.user.id, req.user.role);

    await logAuditAction(
      req.user.id,
      'API_KEY_REVOKED',
      `API Key ID: ${id} soft deleted/revoked.`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'API Key revoked and deleted successfully',
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /apikeys/:id/rotate
 * Rotate API key value
 */
export async function rotateApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated context'));
    }

    const { id } = req.params;
    const result = await ApiKeyService.rotateKey(id, req.user.id, req.user.role);

    await logAuditAction(
      req.user.id,
      'API_KEY_ROTATED',
      `API Key display prefix: ${result.record?.displayPrefix} rotated.`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'API Key rotated successfully. Save the new key value as it will not be displayed again.',
      data: {
        apiKey: result.apiKey,
        id: result.record?.id,
        name: result.record?.name,
        displayPrefix: result.record?.displayPrefix,
        isActive: result.record?.isActive,
        status: result.record?.status,
        scopes: result.record?.scopes.split(','),
        expiresAt: result.record?.expiresAt,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /apikeys/:id/revoke
 * Alternative route to revoke API key
 */
export async function revokeApiKey(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  return deleteApiKey(req, res, next);
}

/**
 * GET /apikeys/:id/usage
 * Fetch usage aggregation reports for a specific key
 */
export async function getApiKeyUsage(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated context'));
    }

    const { id } = req.params;
    const key = await ApiKeyRepository.findById(id);
    if (!key) {
      return next(new NotFoundError('API Key not found'));
    }

    // Verify ownership
    const isOwner = key.userId === req.user.id;
    const service = await prisma.service.findUnique({
      where: { id: key.serviceId },
      include: { providerProfile: true },
    });
    const isProvider = service?.providerProfile?.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isProvider && !isAdmin) {
      return next(new AuthorizationError('Forbidden: Access denied to key usage metrics'));
    }

    const usage = await ApiUsageRepository.getByApiKeyId(id);

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        usageCount: key.usageCount,
        lastUsedAt: key.lastUsedAt,
        history: usage,
      },
    });
  } catch (err) {
    return next(err);
  }
}
