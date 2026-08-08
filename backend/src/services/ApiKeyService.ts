import { ApiKeyRepository } from '../repositories/ApiKeyRepository';
import { generatePlaintextApiKey, hashApiKey, compareApiKeys } from '../utils/security';
import { prisma } from '../config/db';
import { ValidationError, NotFoundError, AuthorizationError } from '../utils/errors';

export class ApiKeyService {
  /**
   * Generate a new API Key for a service
   */
  static async generateKey(
    name: string,
    serviceId: string,
    userId: string,
    expiresAt?: Date | null,
    scopes: string[] = ['READ', 'WRITE', 'INVOKE']
  ) {
    // 1. Verify service exists
    const service = await prisma.service.findUnique({
      where: { id: serviceId },
    });

    if (!service) {
      throw new NotFoundError('Target service not found');
    }

    // 2. Validate expiration date if provided
    if (expiresAt && new Date(expiresAt) <= new Date()) {
      throw new ValidationError('Expiration date must be in the future');
    }

    // 3. Generate key and display prefix
    const plaintextKey = generatePlaintextApiKey(service.slug);
    const hashedKey = hashApiKey(plaintextKey);
    
    // Display prefix is the prefix + first 8 hex characters of the key
    const displayPrefix = plaintextKey.slice(0, 16); 

    // 4. Save in DB
    const record = await ApiKeyRepository.create({
      name,
      keyHash: hashedKey,
      displayPrefix,
      serviceId,
      userId,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      scopes,
    });

    return {
      apiKey: plaintextKey,
      record,
    };
  }

  /**
   * Rotate an existing API key, invalidating the old value and returning a new one
   */
  static async rotateKey(id: string, requestingUserId: string, userRole: string) {
    const existing = await ApiKeyRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('API Key not found');
    }

    // Authorization check: Owner, Provider of Service, or Admin
    const isOwner = existing.userId === requestingUserId;
    
    const service = await prisma.service.findUnique({
      where: { id: existing.serviceId },
      include: { providerProfile: true },
    });
    const isProvider = service?.providerProfile?.userId === requestingUserId;
    const isAdmin = userRole === 'ADMIN';

    if (!isOwner && !isProvider && !isAdmin) {
      throw new AuthorizationError('You do not have permission to rotate this API key');
    }

    // Generate new key value
    const plaintextKey = generatePlaintextApiKey(service?.slug || 'rotated');
    const hashedKey = hashApiKey(plaintextKey);
    const displayPrefix = plaintextKey.slice(0, 16);

    const record = await ApiKeyRepository.update(id, {
      keyHash: hashedKey,
      displayPrefix,
      status: 'ACTIVE',
      isActive: true,
    });

    return {
      apiKey: plaintextKey,
      record,
    };
  }

  /**
   * Revoke an API key (marks inactive and status as REVOKED)
   */
  static async revokeKey(id: string, requestingUserId: string, userRole: string) {
    const existing = await ApiKeyRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('API Key not found');
    }

    const isOwner = existing.userId === requestingUserId;
    
    const service = await prisma.service.findUnique({
      where: { id: existing.serviceId },
      include: { providerProfile: true },
    });
    const isProvider = service?.providerProfile?.userId === requestingUserId;
    const isAdmin = userRole === 'ADMIN';

    if (!isOwner && !isProvider && !isAdmin) {
      throw new AuthorizationError('You do not have permission to revoke this API key');
    }

    return ApiKeyRepository.delete(id);
  }

  /**
   * Validate API Key and verify scopes
   */
  static async validateKey(plaintextKey: string, requiredScope?: string) {
    const hashedKey = hashApiKey(plaintextKey);
    const record = await ApiKeyRepository.findByKeyHash(hashedKey);

    if (!record) {
      return { isValid: false, reason: 'Invalid API Key value' };
    }

    if (!record.isActive || record.status === 'REVOKED') {
      return { isValid: false, reason: 'API Key is revoked or inactive' };
    }

    // Check expiration date
    if (record.expiresAt && new Date(record.expiresAt) <= new Date()) {
      // Lazy expire key in DB
      await ApiKeyRepository.update(record.id, {
        isActive: false,
        status: 'EXPIRED',
      });
      return { isValid: false, reason: 'API Key has expired' };
    }

    // Double check with timing safe compare
    const match = compareApiKeys(plaintextKey, record.keyHash);
    if (!match) {
      return { isValid: false, reason: 'Cryptographic comparison failed' };
    }

    // Check scope if requested
    if (requiredScope) {
      const scopeUpper = requiredScope.toUpperCase();
      const hasScope = record.permissions.some(
        (p) => p.scope.toUpperCase() === scopeUpper || p.scope.toUpperCase() === 'ADMIN'
      );
      if (!hasScope) {
        return { isValid: false, reason: `Missing required scope: ${requiredScope}`, record };
      }
    }

    return { isValid: true, record };
  }
}
