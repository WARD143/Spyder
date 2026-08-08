import { prisma } from '../config/db';

export interface CreateApiKeyDto {
  name: string;
  keyHash: string;
  displayPrefix: string;
  serviceId: string;
  userId: string;
  expiresAt?: Date | null;
  scopes: string[];
}

export interface UpdateApiKeyDto {
  name?: string;
  isActive?: boolean;
  status?: string;
  expiresAt?: Date | null;
  scopes?: string[];
  keyHash?: string;
  displayPrefix?: string;
}

export class ApiKeyRepository {
  /**
   * Create a new API Key with scopes and default permissions
   */
  static async create(dto: CreateApiKeyDto) {
    const scopesStr = dto.scopes.join(',');
    
    return prisma.$transaction(async (tx) => {
      // 1. Create the API Key
      const apiKey = await tx.apiKey.create({
        data: {
          name: dto.name,
          keyHash: dto.keyHash,
          displayPrefix: dto.displayPrefix,
          serviceId: dto.serviceId,
          userId: dto.userId,
          expiresAt: dto.expiresAt,
          scopes: scopesStr,
          status: 'ACTIVE',
          isActive: true,
        },
      });

      // 2. Insert individual permission scope records
      if (dto.scopes.length > 0) {
        await tx.apiKeyPermission.createMany({
          data: dto.scopes.map((scope) => ({
            apiKeyId: apiKey.id,
            scope: scope.toUpperCase(),
          })),
        });
      }

      return tx.apiKey.findUnique({
        where: { id: apiKey.id },
        include: { permissions: true },
      });
    });
  }

  /**
   * Retrieve active API Key by its hash
   */
  static async findByKeyHash(keyHash: string) {
    return prisma.apiKey.findFirst({
      where: {
        keyHash,
        deletedAt: null,
      },
      include: {
        user: true,
        service: true,
        permissions: true,
      },
    });
  }

  /**
   * Find an API Key by ID
   */
  static async findById(id: string) {
    return prisma.apiKey.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        user: true,
        service: true,
        permissions: true,
      },
    });
  }

  /**
   * Update API Key details and synchronize scope permissions
   */
  static async update(id: string, dto: UpdateApiKeyDto) {
    return prisma.$transaction(async (tx) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const updateData: any = {};
      if (dto.name !== undefined) updateData.name = dto.name;
      if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
      if (dto.status !== undefined) updateData.status = dto.status;
      if (dto.expiresAt !== undefined) updateData.expiresAt = dto.expiresAt;
      if (dto.keyHash !== undefined) updateData.keyHash = dto.keyHash;
      if (dto.displayPrefix !== undefined) updateData.displayPrefix = dto.displayPrefix;
      
      if (dto.scopes !== undefined) {
        updateData.scopes = dto.scopes.join(',');
      }

      await tx.apiKey.update({
        where: { id },
        data: updateData,
      });

      if (dto.scopes !== undefined) {
        // Delete old permissions
        await tx.apiKeyPermission.deleteMany({
          where: { apiKeyId: id },
        });

        // Insert new permissions
        if (dto.scopes.length > 0) {
          await tx.apiKeyPermission.createMany({
            data: dto.scopes.map((scope) => ({
              apiKeyId: id,
              scope: scope.toUpperCase(),
            })),
          });
        }
      }

      return tx.apiKey.findUnique({
        where: { id },
        include: { permissions: true },
      });
    });
  }

  /**
   * Soft delete an API Key (sets deletedAt and marks inactive)
   */
  static async delete(id: string) {
    return prisma.apiKey.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
        status: 'REVOKED',
      },
    });
  }

  /**
   * List API Keys owned by a consumer user (AI Agent)
   */
  static async listByUserId(userId: string) {
    return prisma.apiKey.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      include: {
        service: true,
        permissions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * List API Keys issued for services owned by a specific provider
   */
  static async listByProviderId(providerUserId: string) {
    return prisma.apiKey.findMany({
      where: {
        service: {
          providerProfile: {
            userId: providerUserId,
          },
        },
        deletedAt: null,
      },
      include: {
        service: true,
        user: true,
        permissions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * List all API Keys (for admin view)
   */
  static async listAll() {
    return prisma.apiKey.findMany({
      where: { deletedAt: null },
      include: {
        service: true,
        user: true,
        permissions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Increment usage count and update lastUsedAt timestamp
   */
  static async incrementUsage(id: string) {
    return prisma.apiKey.update({
      where: { id },
      data: {
        usageCount: { increment: 1 },
        lastUsedAt: new Date(),
      },
    });
  }
}
