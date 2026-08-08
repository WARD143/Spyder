import { prisma } from '../config/db';

export class AccessPolicyRepository {
  /**
   * Retrieve the access policy of a service
   */
  static async findByServiceId(serviceId: string) {
    return prisma.accessPolicy.findUnique({
      where: { serviceId },
    });
  }

  /**
   * Upsert access policy rules for a service
   */
  static async upsert(
    serviceId: string,
    accessLevel: 'PUBLIC' | 'PRIVATE' | 'INTERNAL' | 'RESTRICTED' | 'PREMIUM',
    allowedUsers: string | null = null
  ) {
    return prisma.accessPolicy.upsert({
      where: { serviceId },
      update: {
        accessLevel,
        allowedUsers,
      },
      create: {
        serviceId,
        accessLevel,
        allowedUsers,
      },
    });
  }
}
