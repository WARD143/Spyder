import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { createServiceSchema, updateServiceSchema } from '../utils/validation';
import {
  ValidationError,
  NotFoundError,
  AuthorizationError,
  DatabaseError,
} from '../utils/errors';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAuditAction } from '../utils/security';

/**
 * Recursive helper to serialize BigInt fields into strings for JSON safety
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeBigInt(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'bigint') return obj.toString();
  if (Array.isArray(obj)) return obj.map(serializeBigInt);
  if (typeof obj === 'object') {
    // Check if it is a Date object
    if (obj instanceof Date) return obj.toISOString();
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const res: any = {};
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        res[key] = serializeBigInt(obj[key]);
      }
    }
    return res;
  }
  return obj;
}

/**
 * Generate URL-friendly unique slug from string
 */
function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // Replace spaces with -
    .replace(/[^\w-]+/g, '') // Remove all non-word chars
    .replace(/--+/g, '-'); // Replace multiple - with single -
}

/**
 * Ensure uniqueness of slug by appending suffix if collision detected
 */
async function generateUniqueSlug(title: string): Promise<string> {
  const baseSlug = slugify(title);
  let uniqueSlug = baseSlug;
  let count = 1;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await prisma.service.findUnique({
      where: { slug: uniqueSlug },
    });
    if (!existing) break;
    uniqueSlug = `${baseSlug}-${count}`;
    count++;
  }
  return uniqueSlug;
}

/**
 * POST /services
 */
export async function createService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated provider context'));
    }
    const userId = req.user.id;

    // 1. Validate inputs
    const parsed = createServiceSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ValidationError('Service creation validation failed', parsed.error.format()));
    }

    const {
      name,
      shortDescription,
      detailedDescription,
      endpoint,
      price,
      pricingModel,
      currency,
      httpMethod,
      authType,
      version,
      status,
      visibility,
      rateLimit,
      supportedContentTypes,
      sampleRequest,
      sampleResponse,
      documentationUrl,
      categoryId,
      tags,
      markdown,
      openapiSpec,
    } = parsed.data;

    // 2. Fetch Provider Profile link
    const providerProfile = await prisma.providerProfile.findUnique({
      where: { userId: req.user.id },
    });
    if (!providerProfile) {
      return next(new AuthorizationError('Only registered service providers can publish services'));
    }

    // 3. Verify category exists
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) {
      return next(new ValidationError('Category ID supplied does not exist'));
    }

    // 4. Generate unique slug
    const slug = await generateUniqueSlug(name);

    // 5. Create service in transaction
    const service = await prisma.$transaction(async (tx) => {
      const statusRecord = await tx.serviceStatus.findUnique({ where: { name: status || 'DRAFT' } });
      const visibilityRecord = await tx.serviceVisibility.findUnique({ where: { name: visibility || 'PUBLIC' } });

      const createdService = await tx.service.create({
        data: {
          providerProfileId: providerProfile.id,
          name,
          slug,
          shortDescription,
          detailedDescription,
          endpoint,
          price,
          pricingModel,
          currency,
          httpMethod,
          authType,
          version,
          status: status || 'DRAFT',
          statusId: statusRecord?.id || null,
          visibility: visibility || 'PUBLIC',
          visibilityId: visibilityRecord?.id || null,
          rateLimit,
          supportedContentTypes,
          sampleRequest: sampleRequest || null,
          sampleResponse: sampleResponse || null,
          documentationUrl: documentationUrl || null,
          categoryId,
          tags: {
            create: (tags || []).map((tag) => {
              const tagSlug = slugify(tag);
              return {
                tag: {
                  connectOrCreate: {
                    where: { name: tagSlug },
                    create: { name: tagSlug },
                  },
                },
              };
            }),
          },
          versions: {
            create: [
              { version, changelog: `Initial release version ${version}.` },
            ],
          },
          documentation: {
            create: {
              markdown: markdown || `# ${name}\n\nNo detailed documentation provided.`,
              openapiSpec: openapiSpec || null,
            },
          },
          analytics: {
            create: {
              views: 0,
              invocationsCount: 0,
              totalRevenue: BigInt(0),
              averageLatencyMs: 0,
            },
          },
          endpointRelation: {
            create: {
              url: endpoint,
              httpMethod: httpMethod || 'POST',
            },
          },
        },
      });

      // Service Published notification
      await tx.notification.create({
        data: {
          userId,
          title: 'Service Published',
          message: `Successfully registered and published service "${name}".`
        }
      }).catch(() => {});

      return createdService;
    });

    // Write audit log
    await logAuditAction(
      req.user.id,
      'SERVICE_PUBLISH',
      `Published service "${service.name}" (${service.id})`,
      req.ip
    );

    return res.status(201).json({
      status: 'success',
      statusCode: 201,
      message: 'Service registered successfully',
      data: {
        service: serializeBigInt(service),
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred registering service', err));
  }
}

/**
 * GET /services (Search, Filter, Paginate)
 */
export async function getServices(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const {
      search,
      categoryId,
      tag,
      minPrice,
      maxPrice,
      providerId,
      sortBy = 'newest',
      limit = '10',
      cursor,
    } = req.query;

    const limitNum = parseInt(limit as string, 10);

    // Formulate database query filters
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {
      isActive: true,
      deletedAt: null,
      status: 'PUBLISHED', // Hide drafts and archived in main search
      visibility: 'PUBLIC',
    };

    if (search) {
      whereClause.OR = [
        { name: { contains: search as string } },
        { shortDescription: { contains: search as string } },
        { detailedDescription: { contains: search as string } },
        {
          tags: {
            some: {
              tag: {
                name: { contains: slugify(search as string) },
              },
            },
          },
        },
      ];
    }

    if (categoryId) {
      whereClause.categoryId = categoryId as string;
    }

    if (tag) {
      whereClause.tags = {
        some: {
          tag: {
            name: slugify(tag as string),
          },
        },
      };
    }

    if (providerId) {
      whereClause.providerProfileId = providerId as string;
    }

    if (minPrice || maxPrice) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      whereClause.price = {};
      if (minPrice) whereClause.price.gte = BigInt(minPrice as string);
      if (maxPrice) whereClause.price.lte = BigInt(maxPrice as string);
    }

    // Determine sorting criteria
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'oldest') {
      orderBy = { createdAt: 'asc' };
    } else if (sortBy === 'alpha') {
      orderBy = { name: 'asc' };
    } else if (sortBy === 'updated') {
      orderBy = { updatedAt: 'desc' };
    } else if (sortBy === 'popular') {
      orderBy = { analytics: { views: 'desc' } };
    }

    // Query databases utilizing Cursor Pagination
    const services = await prisma.service.findMany({
      take: limitNum + 1, // Fetch an extra record to verify if there's a next page
      skip: cursor ? 1 : 0,
      cursor: cursor ? { id: cursor as string } : undefined,
      where: whereClause,
      orderBy,
      include: {
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        providerProfile: true,
        analytics: true,
      },
    });

    let nextCursor: string | undefined = undefined;
    if (services.length > limitNum) {
      const nextItem = services.pop();
      nextCursor = nextItem?.id;
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        services: serializeBigInt(services),
        nextCursor,
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred retrieving service directory', err));
  }
}

/**
 * GET /services/:id
 */
export async function getServiceById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;

    const service = await prisma.service.findFirst({
      where: {
        id,
        deletedAt: null,
      },
      include: {
        category: true,
        tags: {
          include: {
            tag: true,
          },
        },
        providerProfile: {
          include: {
            user: { select: { email: true } },
          },
        },
        documentation: true,
        analytics: true,
        versions: { orderBy: { createdAt: 'desc' } },
        endpointRelation: true,
      },
    });

    if (!service) {
      return next(new NotFoundError('Service endpoint not found'));
    }

    // Visibility boundary check
    if (service.status !== 'PUBLISHED' || service.visibility === 'PRIVATE') {
      const isOwner = req.user && service.providerProfile.userId === req.user.id;
      const isAdmin = req.user && req.user.role === 'ADMIN';

      if (!isOwner && !isAdmin) {
        return next(new AuthorizationError('Access denied to private endpoint details'));
      }
    }

    // Increment view count inside analytics
    await prisma.serviceAnalytics.update({
      where: { serviceId: service.id },
      data: { views: { increment: 1 } },
    }).catch(() => {});

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        service: serializeBigInt(service),
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred fetching service', err));
  }
}

/**
 * PATCH /services/:id
 */
export async function updateService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }
    const userId = req.user.id;

    // 1. Validate inputs
    const parsed = updateServiceSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ValidationError('Update parameters invalid', parsed.error.format()));
    }

    // 2. Fetch service and check ownership
    const service = await prisma.service.findUnique({
      where: { id },
      include: { providerProfile: true },
    });

    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service not found'));
    }

    const isOwner = service.providerProfile.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return next(new AuthorizationError('Only the service owner or admins can modify this listing'));
    }

    const {
      name,
      shortDescription,
      detailedDescription,
      endpoint,
      price,
      pricingModel,
      httpMethod,
      authType,
      version,
      status,
      visibility,
      rateLimit,
      supportedContentTypes,
      sampleRequest,
      sampleResponse,
      documentationUrl,
      categoryId,
      tags,
      markdown,
      openapiSpec,
    } = parsed.data;

    // 3. Process tags, version, and documentation updates
    const updatedService = await prisma.$transaction(async (tx) => {
      // Re-link category if updated
      if (categoryId) {
        const cat = await tx.category.findUnique({ where: { id: categoryId } });
        if (!cat) throw new ValidationError('Target Category ID does not exist');
      }

      // Track new versions if version string changed
      if (version && version !== service.version) {
        await tx.serviceVersion.create({
          data: {
            serviceId: service.id,
            version,
            changelog: `Updated version from ${service.version} to ${version}.`,
          },
        });
      }

      // Update documentation markdown/openapiSpec if provided
      if (markdown !== undefined || openapiSpec !== undefined) {
        await tx.documentation.update({
          where: { serviceId: service.id },
          data: {
            ...(markdown !== undefined && { markdown }),
            ...(openapiSpec !== undefined && { openapiSpec }),
          },
        });
      }

      // Re-create tags if updated
      if (tags) {
        await tx.serviceTag.deleteMany({ where: { serviceId: service.id } });
      }

      // Manage Endpoint Relation
      if (endpoint || httpMethod) {
        await tx.endpoint.upsert({
          where: { serviceId: service.id },
          update: {
            ...(endpoint && { url: endpoint }),
            ...(httpMethod && { httpMethod }),
          },
          create: {
            serviceId: service.id,
            url: endpoint || service.endpoint,
            httpMethod: httpMethod || service.httpMethod,
          },
        });
      }

      let statusId: string | undefined = undefined;
      if (status) {
        const statRec = await tx.serviceStatus.findUnique({ where: { name: status } });
        if (statRec) statusId = statRec.id;
      }

      let visibilityId: string | undefined = undefined;
      if (visibility) {
        const visRec = await tx.serviceVisibility.findUnique({ where: { name: visibility } });
        if (visRec) visibilityId = visRec.id;
      }

      const updated = await tx.service.update({
        where: { id: service.id },
        data: {
          ...(name && { name, slug: await generateUniqueSlug(name) }),
          ...(shortDescription && { shortDescription }),
          ...(detailedDescription && { detailedDescription }),
          ...(endpoint && { endpoint }),
          ...(price !== undefined && { price }),
          ...(pricingModel && { pricingModel }),
          ...(httpMethod && { httpMethod }),
          ...(authType && { authType }),
          ...(version && { version }),
          ...(status && { status, statusId }),
          ...(visibility && { visibility, visibilityId }),
          ...(rateLimit !== undefined && { rateLimit }),
          ...(supportedContentTypes && { supportedContentTypes }),
          ...(sampleRequest !== undefined && { sampleRequest }),
          ...(sampleResponse !== undefined && { sampleResponse }),
          ...(documentationUrl !== undefined && { documentationUrl }),
          ...(categoryId && { categoryId }),
          ...(tags && {
            tags: {
              create: tags.map((tag) => {
                const tagSlug = slugify(tag);
                return {
                  tag: {
                    connectOrCreate: {
                      where: { name: tagSlug },
                      create: { name: tagSlug },
                    },
                  },
                };
              }),
            },
          }),
        },
      });

      // Service Update notification
      await tx.notification.create({
        data: {
          userId,
          title: 'Service Published',
          message: `Successfully updated service details for "${updated.name}".`
        }
      }).catch(() => {});

      return updated;
    });

    // Write audit log
    await logAuditAction(
      req.user.id,
      'SERVICE_EDIT',
      `Updated service details for "${updatedService.name}" (${updatedService.id})`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Service details updated successfully',
      data: {
        service: serializeBigInt(updatedService),
      },
    });
  } catch (err) {
    if (err instanceof ValidationError) return next(err);
    return next(new DatabaseError('Error occurred updating service registry details', err));
  }
}

/**
 * DELETE /services/:id (Soft Delete)
 */
export async function deleteService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const service = await prisma.service.findUnique({
      where: { id },
      include: { providerProfile: true },
    });

    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service not found'));
    }

    const isOwner = service.providerProfile.userId === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      return next(new AuthorizationError('Only owners or admins can remove a listing'));
    }

    await prisma.service.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Service deleted successfully (soft delete)',
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred deleting service', err));
  }
}

/**
 * POST /services/:id/publish
 */
export async function publishService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated'));
    }

    const service = await prisma.service.findUnique({
      where: { id },
      include: { providerProfile: true },
    });

    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service not found'));
    }

    if (service.providerProfile.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden'));
    }

    const publishedStatus = await prisma.serviceStatus.findUnique({ where: { name: 'PUBLISHED' } });

    const updated = await prisma.service.update({
      where: { id },
      data: {
        status: 'PUBLISHED',
        statusId: publishedStatus?.id || null,
      },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Service published successfully',
      data: { service: serializeBigInt(updated) },
    });
  } catch (err) {
    return next(new DatabaseError('Error publishing service', err));
  }
}

/**
 * POST /services/:id/unpublish
 */
export async function unpublishService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated'));
    }

    const service = await prisma.service.findUnique({
      where: { id },
      include: { providerProfile: true },
    });

    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service not found'));
    }

    if (service.providerProfile.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden'));
    }

    const draftStatus = await prisma.serviceStatus.findUnique({ where: { name: 'DRAFT' } });

    const updated = await prisma.service.update({
      where: { id },
      data: {
        status: 'DRAFT',
        statusId: draftStatus?.id || null,
      },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Service unpublished successfully',
      data: { service: serializeBigInt(updated) },
    });
  } catch (err) {
    return next(new DatabaseError('Error unpublishing service', err));
  }
}

/**
 * POST /services/:id/archive
 */
export async function archiveService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated'));
    }

    const service = await prisma.service.findUnique({
      where: { id },
      include: { providerProfile: true },
    });

    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service not found'));
    }

    if (service.providerProfile.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden'));
    }

    const archivedStatus = await prisma.serviceStatus.findUnique({ where: { name: 'ARCHIVED' } });

    const updated = await prisma.service.update({
      where: { id },
      data: {
        status: 'ARCHIVED',
        statusId: archivedStatus?.id || null,
      },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Service archived successfully',
      data: { service: serializeBigInt(updated) },
    });
  } catch (err) {
    return next(new DatabaseError('Error archiving service', err));
  }
}

/**
 * POST /services/:id/restore
 */
export async function restoreService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated'));
    }

    const service = await prisma.service.findUnique({
      where: { id },
      include: { providerProfile: true },
    });

    if (!service) {
      return next(new NotFoundError('Service not found'));
    }

    if (service.providerProfile.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden'));
    }

    const updated = await prisma.service.update({
      where: { id },
      data: {
        deletedAt: null,
        isActive: true,
      },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Service restored successfully',
      data: { service: serializeBigInt(updated) },
    });
  } catch (err) {
    return next(new DatabaseError('Error restoring service', err));
  }
}

/**
 * POST /services/:id/duplicate
 */
export async function duplicateService(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated'));
    }

    const service = await prisma.service.findUnique({
      where: { id },
      include: {
        providerProfile: true,
        tags: { include: { tag: true } },
        documentation: true,
      },
    });

    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service to duplicate not found'));
    }

    if (service.providerProfile.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden'));
    }

    const uniqueSlug = await generateUniqueSlug(`${service.name}-copy`);
    const draftStatus = await prisma.serviceStatus.findUnique({ where: { name: 'DRAFT' } });

    const duplicated = await prisma.service.create({
      data: {
        providerProfileId: service.providerProfileId,
        name: `${service.name} (Copy)`,
        slug: uniqueSlug,
        shortDescription: service.shortDescription,
        detailedDescription: service.detailedDescription,
        endpoint: service.endpoint,
        price: service.price,
        pricingModel: service.pricingModel,
        currency: service.currency,
        httpMethod: service.httpMethod,
        authType: service.authType,
        version: service.version,
        status: 'DRAFT', // Always set clone as Draft
        statusId: draftStatus?.id || null,
        visibility: service.visibility,
        visibilityId: service.visibilityId,
        rateLimit: service.rateLimit,
        supportedContentTypes: service.supportedContentTypes,
        sampleRequest: service.sampleRequest,
        sampleResponse: service.sampleResponse,
        documentationUrl: service.documentationUrl,
        categoryId: service.categoryId,
        tags: {
          create: service.tags.map((st) => ({
            tag: {
              connectOrCreate: {
                where: { name: st.tag.name },
                create: { name: st.tag.name },
              },
            },
          })),
        },
        versions: {
          create: [
            { version: service.version, changelog: `Cloned from ${service.name}.` }
          ]
        },
        documentation: {
          create: {
            markdown: service.documentation?.markdown || '',
            openapiSpec: service.documentation?.openapiSpec || null,
          }
        },
        analytics: {
          create: {
            views: 0,
            invocationsCount: 0,
            totalRevenue: BigInt(0),
            averageLatencyMs: 0
          }
        },
        endpointRelation: {
          create: {
            url: service.endpoint,
            httpMethod: service.httpMethod,
          }
        }
      }
    });

    return res.status(201).json({
      status: 'success',
      statusCode: 201,
      message: 'Service duplicated successfully',
      data: { service: serializeBigInt(duplicated) },
    });
  } catch (err) {
    return next(new DatabaseError('Error duplicating service', err));
  }
}

/**
 * GET /providers/:id/services
 */
export async function getProviderServices(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;

    const providerProfile = await prisma.providerProfile.findUnique({
      where: { id },
    });
    if (!providerProfile) {
      return next(new NotFoundError('Provider profile not found'));
    }

    // Owners and Admins can see draft/archived services, Guests only published/public
    const isOwner = req.user && providerProfile.userId === req.user.id;
    const isAdmin = req.user && req.user.role === 'ADMIN';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const whereClause: any = {
      providerProfileId: id,
      deletedAt: null,
    };

    if (!isOwner && !isAdmin) {
      whereClause.status = 'PUBLISHED';
      whereClause.visibility = 'PUBLIC';
    }

    const services = await prisma.service.findMany({
      where: whereClause,
      include: {
        category: true,
        tags: { include: { tag: true } },
        analytics: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        services: serializeBigInt(services),
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error fetching provider services', err));
  }
}

/**
 * GET /categories
 */
export async function getCategories(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
    });
    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { categories },
    });
  } catch (err) {
    return next(new DatabaseError('Error fetching categories', err));
  }
}

/**
 * GET /tags
 */
export async function getTags(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const tags = await prisma.tag.findMany({
      include: {
        _count: {
          select: { services: true },
        },
      },
      orderBy: {
        services: {
          _count: 'desc',
        },
      },
    });

    const parsedTags = tags.map((t) => ({ name: t.name, count: t._count.services }));

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { tags: parsedTags },
    });
  } catch (err) {
    return next(new DatabaseError('Error fetching tags list', err));
  }
}

/**
 * GET /services/:id/health
 * Calculate availability, average latency, and health indicators for a service endpoint
 */
export async function getServiceHealth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;

    const service = await prisma.service.findFirst({
      where: { id, deletedAt: null },
    });

    if (!service) {
      return next(new NotFoundError('Service not found'));
    }

    // 1. Fetch total invocations
    const totalCalls = await prisma.invocationLog.count({
      where: { serviceId: id },
    });

    // 2. Fetch successful invocations (statusCode < 400)
    const successCalls = await prisma.invocationLog.count({
      where: {
        serviceId: id,
        statusCode: { lt: 400 },
      },
    });

    // 3. Fetch failed invocations
    const failedCalls = totalCalls - successCalls;

    // 4. Calculate average response time
    const stats = await prisma.invocationLog.aggregate({
      where: { serviceId: id },
      _avg: { responseTimeMs: true },
    });
    const averageResponseTimeMs = Math.round(stats._avg.responseTimeMs || 0);

    // 5. Availability Percent
    const availabilityPercent = totalCalls > 0 ? (successCalls / totalCalls) * 100 : 100;

    // 6. Health Status Indicator
    let healthStatus = 'UNKNOWN';
    if (totalCalls > 0) {
      if (availabilityPercent >= 95) {
        healthStatus = 'HEALTHY';
      } else if (availabilityPercent >= 85) {
        healthStatus = 'DEGRADED';
      } else {
        healthStatus = 'UNHEALTHY';
      }
    } else {
      if (service.isActive) {
        healthStatus = 'HEALTHY';
      }
    }

    const estimatedDowntimeMinutes = failedCalls * 5;

    const healthReport = {
      serviceId: id,
      name: service.name,
      slug: service.slug,
      availabilityPercent: parseFloat(availabilityPercent.toFixed(2)),
      averageResponseTimeMs,
      downtimeCount: failedCalls,
      estimatedDowntimeMinutes,
      totalInvocations: totalCalls,
      healthStatus,
    };

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { healthReport },
    });
  } catch (err) {
    return next(new DatabaseError('Error calculating service health metrics', err));
  }
}
