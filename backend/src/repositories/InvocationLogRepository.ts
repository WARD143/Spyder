import { prisma } from '../config/db';

export interface CreateInvocationLogDto {
  serviceId: string;
  userId: string | null;
  apiKeyId: string | null;
  providerId: string | null;
  endpoint: string;
  method: string;
  statusCode: number;
  responseTimeMs: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestSize?: number;
  responseSize?: number;
  errorMessage?: string | null;
}

export class InvocationLogRepository {
  /**
   * Insert a new detailed invocation log entry
   */
  static async create(dto: CreateInvocationLogDto) {
    try {
      return await prisma.invocationLog.create({
        data: {
          serviceId: dto.serviceId,
          userId: dto.userId,
          apiKeyId: dto.apiKeyId,
          providerId: dto.providerId,
          endpoint: dto.endpoint,
          method: dto.method,
          statusCode: dto.statusCode,
          responseTimeMs: dto.responseTimeMs,
          ipAddress: dto.ipAddress || null,
          userAgent: dto.userAgent || null,
          requestSize: dto.requestSize ?? 0,
          responseSize: dto.responseSize ?? 0,
          errorMessage: dto.errorMessage || null,
        },
      });
    } catch (err) {
      console.error('Failed to save invocation log:', err);
    }
  }

  /**
   * Retrieve recent logs associated with a Provider's services
   */
  static async listRecentByProvider(providerUserId: string, limit: number = 50) {
    return prisma.invocationLog.findMany({
      where: {
        providerId: providerUserId,
      },
      include: {
        service: { select: { name: true } },
        user: { select: { email: true } },
        apiKey: { select: { displayPrefix: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Retrieve recent logs associated with an Agent's consumption
   */
  static async listRecentByAgent(userId: string, limit: number = 50) {
    return prisma.invocationLog.findMany({
      where: {
        userId,
      },
      include: {
        service: { select: { name: true } },
        apiKey: { select: { displayPrefix: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get recent logs globally (Admins)
   */
  static async listAll(limit: number = 100) {
    return prisma.invocationLog.findMany({
      include: {
        service: { select: { name: true } },
        user: { select: { email: true } },
        apiKey: { select: { displayPrefix: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}
