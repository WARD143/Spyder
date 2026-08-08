import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { serializeBigInt } from './service';
import {
  ValidationError,
  NotFoundError,
  AuthorizationError,
  DatabaseError,
} from '../utils/errors';
import { AuthenticatedRequest } from '../middleware/auth';
import { TrustScoreService } from '../services/TrustScoreService';

/**
 * Helper to compute average rating for a service
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function computeAverageRating(reviews: any[]): number {
  if (!reviews || reviews.length === 0) return 5.0; // Default high rating for new services
  const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
  return parseFloat((sum / reviews.length).toFixed(1));
}

/**
 * GET /marketplace
 */
export async function getMarketplaceHome(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const baseWhere = {
      isActive: true,
      deletedAt: null,
      status: 'PUBLISHED',
      visibility: 'PUBLIC',
    };

    // 1. Fetch Featured (popular services combo, select 8)
    const featured = await prisma.service.findMany({
      where: baseWhere,
      take: 8,
      include: {
        category: true,
        tags: { include: { tag: true } },
        providerProfile: true,
        analytics: true,
        reviews: { select: { rating: true } },
      },
      orderBy: { analytics: { views: 'desc' } },
    });

    // 2. Fetch Trending (most invocations, select 6)
    const trending = await prisma.service.findMany({
      where: baseWhere,
      take: 6,
      include: {
        category: true,
        tags: { include: { tag: true } },
        providerProfile: true,
        analytics: true,
        reviews: { select: { rating: true } },
      },
      orderBy: { analytics: { invocationsCount: 'desc' } },
    });

    // 3. Fetch Newest (select 6)
    const newest = await prisma.service.findMany({
      where: baseWhere,
      take: 6,
      include: {
        category: true,
        tags: { include: { tag: true } },
        providerProfile: true,
        analytics: true,
        reviews: { select: { rating: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // 4. Fetch Recently Updated (select 6)
    const recentlyUpdated = await prisma.service.findMany({
      where: baseWhere,
      take: 6,
      include: {
        category: true,
        tags: { include: { tag: true } },
        providerProfile: true,
        analytics: true,
        reviews: { select: { rating: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    // 5. Popular Categories
    const categoriesList = await prisma.category.findMany({
      include: {
        _count: {
          select: { services: { where: baseWhere } },
        },
      },
      orderBy: {
        services: { _count: 'desc' },
      },
      take: 8,
    });

    // 6. Top Providers
    const providers = await prisma.providerProfile.findMany({
      take: 4,
      include: {
        user: { select: { email: true, createdAt: true } },
        services: {
          where: baseWhere,
          include: { reviews: { select: { rating: true } } },
        },
      },
    });

    // Format top providers to compute ratings and totals
    const formattedProviders = providers.map((p) => {
      const activeServicesCount = p.services.length;
      let totalRating = 0;
      let reviewCount = 0;
      p.services.forEach((s) => {
        s.reviews.forEach((r) => {
          totalRating += r.rating;
          reviewCount++;
        });
      });
      const avgRating = reviewCount > 0 ? parseFloat((totalRating / reviewCount).toFixed(1)) : 5.0;

      return {
        id: p.id,
        companyName: p.companyName,
        website: p.website,
        joinedDate: p.createdAt,
        email: p.user?.email,
        totalServices: activeServicesCount,
        averageRating: avgRating,
      };
    });

    // 7. Stats
    const totalServicesCount = await prisma.service.count({ where: baseWhere });
    const totalProvidersCount = await prisma.providerProfile.count();
    const totalCategoriesCount = await prisma.category.count();

    // Map Average Ratings into Service Lists
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapServices = (list: any[]) =>
      list.map((s) => ({
        ...s,
        averageRating: computeAverageRating(s.reviews),
        reviewsCount: s.reviews.length,
      }));

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        featured: serializeBigInt(mapServices(featured)),
        trending: serializeBigInt(mapServices(trending)),
        newest: serializeBigInt(mapServices(newest)),
        recentlyUpdated: serializeBigInt(mapServices(recentlyUpdated)),
        categories: categoriesList,
        providers: formattedProviders,
        statistics: {
          totalServices: totalServicesCount,
          activeProviders: totalProvidersCount,
          categories: totalCategoriesCount,
          successfulInvocations: 148520, // Placeholder
        },
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error fetching marketplace data', err));
  }
}

/**
 * GET /marketplace/featured
 */
export async function getFeaturedServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const services = await prisma.service.findMany({
      where: { isActive: true, deletedAt: null, status: 'PUBLISHED', visibility: 'PUBLIC' },
      include: { category: true, tags: { include: { tag: true } }, providerProfile: true, reviews: { select: { rating: true } } },
      orderBy: { analytics: { views: 'desc' } },
      take: 12,
    });
    const mapped = services.map((s) => ({ ...s, averageRating: computeAverageRating(s.reviews), reviewsCount: s.reviews.length }));
    return res.status(200).json({ status: 'success', statusCode: 200, data: { services: serializeBigInt(mapped) } });
  } catch (err) {
    return next(new DatabaseError('Error loading featured catalog', err));
  }
}

/**
 * GET /marketplace/trending
 */
export async function getTrendingServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const services = await prisma.service.findMany({
      where: { isActive: true, deletedAt: null, status: 'PUBLISHED', visibility: 'PUBLIC' },
      include: { category: true, tags: { include: { tag: true } }, providerProfile: true, reviews: { select: { rating: true } } },
      orderBy: { analytics: { invocationsCount: 'desc' } },
      take: 12,
    });
    const mapped = services.map((s) => ({ ...s, averageRating: computeAverageRating(s.reviews), reviewsCount: s.reviews.length }));
    return res.status(200).json({ status: 'success', statusCode: 200, data: { services: serializeBigInt(mapped) } });
  } catch (err) {
    return next(new DatabaseError('Error loading trending catalog', err));
  }
}

/**
 * GET /marketplace/new
 */
export async function getNewServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const services = await prisma.service.findMany({
      where: { isActive: true, deletedAt: null, status: 'PUBLISHED', visibility: 'PUBLIC' },
      include: { category: true, tags: { include: { tag: true } }, providerProfile: true, reviews: { select: { rating: true } } },
      orderBy: { createdAt: 'desc' },
      take: 12,
    });
    const mapped = services.map((s) => ({ ...s, averageRating: computeAverageRating(s.reviews), reviewsCount: s.reviews.length }));
    return res.status(200).json({ status: 'success', statusCode: 200, data: { services: serializeBigInt(mapped) } });
  } catch (err) {
    return next(new DatabaseError('Error loading newest catalog', err));
  }
}

/**
 * GET /marketplace/popular
 */
export async function getPopularServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    // Return services with highest ratings
    const services = await prisma.service.findMany({
      where: { isActive: true, deletedAt: null, status: 'PUBLISHED', visibility: 'PUBLIC' },
      include: { category: true, tags: { include: { tag: true } }, providerProfile: true, reviews: { select: { rating: true } } },
      take: 12,
    });
    const mapped = services
      .map((s) => ({ ...s, averageRating: computeAverageRating(s.reviews), reviewsCount: s.reviews.length }))
      .sort((a, b) => b.averageRating - a.averageRating);
    return res.status(200).json({ status: 'success', statusCode: 200, data: { services: serializeBigInt(mapped) } });
  } catch (err) {
    return next(new DatabaseError('Error loading popular catalog', err));
  }
}

/**
 * GET /providers
 */
export async function getProvidersList(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const providers = await prisma.providerProfile.findMany({
      include: {
        user: { select: { email: true, createdAt: true } },
        services: {
          where: { isActive: true, deletedAt: null, status: 'PUBLISHED' },
          include: { reviews: { select: { rating: true } } },
        },
      },
    });

    const formatted = providers.map((p) => {
      let totalRating = 0;
      let reviewCount = 0;
      p.services.forEach((s) => {
        s.reviews.forEach((r) => {
          totalRating += r.rating;
          reviewCount++;
        });
      });
      const avg = reviewCount > 0 ? parseFloat((totalRating / reviewCount).toFixed(1)) : 5.0;

      return {
        id: p.id,
        companyName: p.companyName,
        website: p.website,
        joinedDate: p.createdAt,
        email: p.user?.email,
        totalServices: p.services.length,
        averageRating: avg,
      };
    });

    return res.status(200).json({ status: 'success', statusCode: 200, data: { providers: formatted } });
  } catch (err) {
    return next(new DatabaseError('Error fetching providers', err));
  }
}

/**
 * GET /providers/:id
 */
export async function getProviderById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const provider = await prisma.providerProfile.findUnique({
      where: { id },
      include: {
        user: { select: { email: true, createdAt: true } },
        services: {
          where: { isActive: true, deletedAt: null, status: 'PUBLISHED', visibility: 'PUBLIC' },
          include: { category: true, tags: { include: { tag: true } }, reviews: { select: { rating: true } } },
        },
      },
    });

    if (!provider) {
      return next(new NotFoundError('Provider profile not found'));
    }

    let totalRating = 0;
    let reviewCount = 0;
    provider.services.forEach((s) => {
      s.reviews.forEach((r) => {
        totalRating += r.rating;
        reviewCount++;
      });
    });
    const avgRating = reviewCount > 0 ? parseFloat((totalRating / reviewCount).toFixed(1)) : 5.0;

    const formattedServices = provider.services.map((s) => ({
      ...s,
      averageRating: computeAverageRating(s.reviews),
      reviewsCount: s.reviews.length,
    }));

    const trustReport = await TrustScoreService.calculateProviderTrust(provider.userId);

    const response = {
      id: provider.id,
      companyName: provider.companyName,
      website: provider.website,
      joinedDate: provider.createdAt,
      email: provider.user?.email,
      totalServices: provider.services.length,
      averageRating: avgRating,
      services: formattedServices,
      followers: 128, // Placeholder
      completedTransactions: trustReport.completedTransactionsCount,
      trustReport,
    };

    return res.status(200).json({ status: 'success', statusCode: 200, data: { provider: serializeBigInt(response) } });
  } catch (err) {
    return next(new DatabaseError('Error loading provider profile details', err));
  }
}

/**
 * GET /providers/:id/trust
 * Retrieve trust score details and tier for a provider profile
 */
export async function getProviderTrustReport(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const profile = await prisma.providerProfile.findUnique({
      where: { id },
    });

    if (!profile) {
      return next(new NotFoundError('Provider profile not found'));
    }

    const report = await TrustScoreService.calculateProviderTrust(profile.userId);

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { report },
    });
  } catch (err) {
    return next(new DatabaseError('Error retrieving provider trust report', err));
  }
}

/**
 * GET /services/search (Suggestions / Autocomplete)
 */
export async function getSearchSuggestions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { q } = req.query;
    
    // 1. Fetch Popular searches (group by query in SearchHistory, take top 5)
    const popularData = await prisma.searchHistory.groupBy({
      by: ['query'],
      _count: { query: true },
      orderBy: { _count: { query: 'desc' } },
      take: 5
    });
    const popularSearches = popularData.map(d => d.query);

    // 2. Fetch Recent searches for logged in user (take top 5)
    let recentSearches: string[] = [];
    if (req.user) {
      const recentData = await prisma.searchHistory.findMany({
        where: { userId: req.user.id },
        select: { query: true },
        orderBy: { createdAt: 'desc' },
        take: 10
      });
      recentSearches = Array.from(new Set(recentData.map(d => d.query))).slice(0, 5);
    }

    // 3. Define Smart Suggestions/Trending terms
    const smartSuggestions = ['translation', 'weather', 'language', 'compression', 'analytics', 'oracle'];

    if (!q || typeof q !== 'string') {
      return res.status(200).json({
        status: 'success',
        statusCode: 200,
        data: {
          suggestions: [],
          recentSearches,
          popularSearches,
          smartSuggestions
        }
      });
    }

    // 4. Fuzzy Search services
    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        OR: [
          { name: { contains: q } },
          { shortDescription: { contains: q } },
          { detailedDescription: { contains: q } }
        ]
      },
      select: { id: true, name: true, slug: true },
      take: 6,
    });

    // Search tags fuzzy
    const tags = await prisma.tag.findMany({
      where: { name: { contains: q.toLowerCase() } },
      select: { name: true },
      take: 4,
    });

    // Record Search History if query length is reasonable and authenticated
    if (req.user && q.trim().length > 1) {
      await prisma.searchHistory.create({
        data: { userId: req.user.id, query: q.trim() },
      }).catch(() => {});
    }

    const suggestions = [
      ...services.map((s) => ({ id: s.id, label: s.name, type: 'service', slug: s.slug })),
      ...tags.map((t) => ({ label: `#${t.name}`, type: 'tag', query: t.name })),
    ];

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        suggestions,
        recentSearches,
        popularSearches,
        smartSuggestions
      }
    });
  } catch (err) {
    return next(new DatabaseError('Error loading suggestions', err));
  }
}

/**
 * GET /services/recommended (Rule-based recommendation engine)
 */
export async function getRecommendedServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id;

    // 1. Get agent's preferred categories
    let preferredCategories: string[] = [];
    let invokedServiceIds: string[] = [];

    if (userId) {
      const agentProfile = await prisma.agentProfile.findFirst({
        where: { userId }
      });
      if (agentProfile?.preferredCategories) {
        preferredCategories = agentProfile.preferredCategories.split(',').map(s => s.trim().toLowerCase());
      }

      // Find services they invoked
      const logs = await prisma.invocationLog.findMany({
        where: { userId },
        select: { serviceId: true },
        take: 100
      });
      invokedServiceIds = Array.from(new Set(logs.map(l => l.serviceId)));
    }

    // 2. Fetch all published services
    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        status: 'PUBLISHED',
        visibility: 'PUBLIC'
      },
      include: {
        category: true,
        providerProfile: true,
        reviews: { select: { rating: true } },
        analytics: true
      }
    });

    // 3. For each service, calculate recommendation score
    const scoredServices = [];

    for (const service of services) {
      let score = 50; // base score

      // Category match
      if (preferredCategories.includes(service.category.name.toLowerCase())) {
        score += 30;
      }

      // Ratings contribution
      const avgRating = computeAverageRating(service.reviews);
      score += (avgRating / 5.0) * 20;

      // Provider Trust score contribution
      try {
        const trustReport = await TrustScoreService.calculateProviderTrust(service.providerProfile.userId);
        if (trustReport.tier === 'PLATINUM') score += 20;
        else if (trustReport.tier === 'GOLD') score += 15;
        else if (trustReport.tier === 'SILVER') score += 10;
        else score += 5;
      } catch {
        score += 10; // fallback default
      }

      // Invocation success rate
      const totalCalls = service.analytics?.invocationsCount || 0;
      if (totalCalls > 0) {
        const successLogs = await prisma.invocationLog.count({
          where: { serviceId: service.id, statusCode: { lt: 400 } }
        });
        const successRate = successLogs / totalCalls;
        score += successRate * 20;
      } else {
        score += 15; // default if no calls
      }

      // Recently used
      if (invokedServiceIds.includes(service.id)) {
        score += 10;
      }

      scoredServices.push({
        ...service,
        averageRating: avgRating,
        reviewsCount: service.reviews.length,
        score,
        reason: score >= 90 ? 'Perfect Match for Your Needs' :
                score >= 75 ? 'Highly Recommended for You' : 'Recommended Based on Category Preference'
      });
    }

    scoredServices.sort((a, b) => b.score - a.score);
    const recommended = scoredServices.slice(0, 4);

    // 4. Fetch Trending for You
    const trendingList = await prisma.service.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        status: 'PUBLISHED',
        visibility: 'PUBLIC',
        ...(preferredCategories.length > 0 ? {
          category: { name: { in: preferredCategories } }
        } : {})
      },
      take: 4,
      include: {
        category: true,
        providerProfile: true,
        reviews: { select: { rating: true } },
        analytics: true
      },
      orderBy: {
        analytics: {
          invocationsCount: 'desc'
        }
      }
    });

    const trending = trendingList.map(s => ({
      ...s,
      averageRating: computeAverageRating(s.reviews),
      reviewsCount: s.reviews.length,
      reason: 'Popular Service'
    }));

    // 5. Fetch Recently Used
    let recentlyUsed: any[] = [];
    if (userId) {
      const recentLogs = await prisma.invocationLog.findMany({
        where: { userId },
        include: {
          service: {
            include: {
              category: true,
              providerProfile: true,
              reviews: { select: { rating: true } }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 30
      });

      const uniqueServicesMap = new Map();
      recentLogs.forEach(log => {
        if (log.service && !uniqueServicesMap.has(log.serviceId)) {
          uniqueServicesMap.set(log.serviceId, log.service);
        }
      });

      recentlyUsed = Array.from(uniqueServicesMap.values()).slice(0, 4).map(s => ({
        ...s,
        averageRating: computeAverageRating(s.reviews),
        reviewsCount: s.reviews.length,
        reason: 'Recently Used'
      }));
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        recommended: serializeBigInt(recommended),
        trending: serializeBigInt(trending),
        recentlyUsed: serializeBigInt(recentlyUsed)
      }
    });
  } catch (err) {
    return next(new DatabaseError('Error computing recommendations', err));
  }
}

/**
 * POST /reviews
 */
export async function createReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated client context'));
    }

    const { serviceId, rating, title, comment } = req.body;

    if (!serviceId) return next(new ValidationError('serviceId is required'));
    const ratingInt = parseInt(rating, 10);
    if (isNaN(ratingInt) || ratingInt < 1 || ratingInt > 5) {
      return next(new ValidationError('Rating must be an integer between 1 and 5'));
    }
    if (!comment || comment.length < 5) {
      return next(new ValidationError('Comment must be at least 5 characters long'));
    }

    // Verify service exists
    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || service.deletedAt) {
      return next(new NotFoundError('Service not found'));
    }

    // Enforce unique review per user per service
    const existing = await prisma.review.findFirst({
      where: { userId: req.user.id, serviceId },
    });
    if (existing) {
      return next(new ValidationError('You have already submitted a review for this service.'));
    }

    const review = await prisma.review.create({
      data: {
        serviceId,
        userId: req.user.id,
        rating: ratingInt,
        title: title || undefined,
        comment,
      },
      include: {
        user: { select: { email: true } },
      },
    });

    return res.status(201).json({ status: 'success', statusCode: 201, message: 'Review posted successfully', data: { review } });
  } catch (err) {
    return next(new DatabaseError('Error occurred publishing review', err));
  }
}

/**
 * PATCH /reviews/:id
 */
export async function updateReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    if (!req.user) return next(new AuthorizationError('Unauthenticated'));

    const { rating, title, comment } = req.body;

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return next(new NotFoundError('Review not found'));

    if (review.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('You do not have permission to modify this review'));
    }

    let ratingInt = review.rating;
    if (rating !== undefined) {
      ratingInt = parseInt(rating, 10);
      if (isNaN(ratingInt) || ratingInt < 1 || ratingInt > 5) {
        return next(new ValidationError('Rating must be between 1 and 5'));
      }
    }

    const updated = await prisma.review.update({
      where: { id },
      data: {
        ...(rating !== undefined && { rating: ratingInt }),
        ...(title !== undefined && { title }),
        ...(comment !== undefined && { comment }),
      },
    });

    return res.status(200).json({ status: 'success', statusCode: 200, message: 'Review updated successfully', data: { review: updated } });
  } catch (err) {
    return next(new DatabaseError('Error updating review', err));
  }
}

/**
 * DELETE /reviews/:id
 */
export async function deleteReview(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    if (!req.user) return next(new AuthorizationError('Unauthenticated'));

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return next(new NotFoundError('Review not found'));

    if (review.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('You do not have permission to remove this review'));
    }

    await prisma.review.delete({ where: { id } });

    return res.status(200).json({ status: 'success', statusCode: 200, message: 'Review deleted successfully' });
  } catch (err) {
    return next(new DatabaseError('Error deleting review', err));
  }
}

/**
 * POST /reviews/:id/vote
 */
export async function voteReviewHelpful(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    if (!req.user) return next(new AuthorizationError('Unauthenticated'));

    const review = await prisma.review.findUnique({ where: { id } });
    if (!review) return next(new NotFoundError('Review not found'));

    // Upsert vote
    await prisma.reviewVote.upsert({
      where: { userId_reviewId: { userId: req.user.id, reviewId: id } },
      update: { isHelpful: true },
      create: { userId: req.user.id, reviewId: id, isHelpful: true },
    });

    return res.status(200).json({ status: 'success', statusCode: 200, message: 'Review upvoted successfully' });
  } catch (err) {
    return next(new DatabaseError('Error upvoting review', err));
  }
}

/**
 * POST /bookmarks
 */
export async function createBookmark(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) return next(new AuthorizationError('Unauthenticated'));

    const { serviceId } = req.body;
    if (!serviceId) return next(new ValidationError('serviceId is required'));

    const service = await prisma.service.findUnique({ where: { id: serviceId } });
    if (!service || service.deletedAt) return next(new NotFoundError('Service not found'));

    const bookmark = await prisma.bookmark.upsert({
      where: { userId_serviceId: { userId: req.user.id, serviceId } },
      update: {},
      create: { userId: req.user.id, serviceId },
    });

    return res.status(201).json({ status: 'success', statusCode: 201, message: 'Service bookmarked successfully', data: { bookmark } });
  } catch (err) {
    return next(new DatabaseError('Error bookmarking service', err));
  }
}

/**
 * DELETE /bookmarks/:id (removes by serviceId or bookmarkId)
 */
export async function deleteBookmark(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params; // this can be serviceId or bookmarkId
    if (!req.user) return next(new AuthorizationError('Unauthenticated'));

    // Try finding by serviceId first, then by bookmarkId
    const bookmark = await prisma.bookmark.findFirst({
      where: {
        OR: [
          { id },
          { AND: [{ serviceId: id }, { userId: req.user.id }] },
        ],
      },
    });

    if (!bookmark) {
      return next(new NotFoundError('Bookmark record not found'));
    }

    if (bookmark.userId !== req.user.id) {
      return next(new AuthorizationError('Forbidden'));
    }

    await prisma.bookmark.delete({ where: { id: bookmark.id } });

    return res.status(200).json({ status: 'success', statusCode: 200, message: 'Bookmark removed successfully' });
  } catch (err) {
    return next(new DatabaseError('Error removing bookmark', err));
  }
}

/**
 * GET /bookmarks
 */
export async function getBookmarks(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) return next(new AuthorizationError('Unauthenticated'));

    const bookmarks = await prisma.bookmark.findMany({
      where: { userId: req.user.id },
      include: {
        service: {
          include: {
            category: true,
            tags: { include: { tag: true } },
            providerProfile: true,
            reviews: { select: { rating: true } },
          },
        },
      },
    });

    const mapped = bookmarks.map((b) => ({
      id: b.id,
      serviceId: b.serviceId,
      createdAt: b.createdAt,
      service: {
        ...b.service,
        averageRating: computeAverageRating(b.service.reviews),
        reviewsCount: b.service.reviews.length,
      },
    }));

    return res.status(200).json({ status: 'success', statusCode: 200, data: { bookmarks: serializeBigInt(mapped) } });
  } catch (err) {
    return next(new DatabaseError('Error fetching bookmarks list', err));
  }
}

/**
 * POST /compare
 */
export async function compareServices(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { serviceIds } = req.body;
    if (!serviceIds || !Array.isArray(serviceIds) || serviceIds.length === 0) {
      return next(new ValidationError('serviceIds must be a non-empty array of strings'));
    }

    const services = await prisma.service.findMany({
      where: {
        id: { in: serviceIds },
        deletedAt: null,
      },
      include: {
        category: true,
        tags: { include: { tag: true } },
        providerProfile: true,
        reviews: {
          include: { user: { select: { email: true } } },
        },
        endpointRelation: true,
        analytics: true,
      },
    });

    const formatted = services.map((s) => ({
      ...s,
      averageRating: computeAverageRating(s.reviews),
      reviewsCount: s.reviews.length,
    }));

    return res.status(200).json({ status: 'success', statusCode: 200, data: { services: serializeBigInt(formatted) } });
  } catch (err) {
    return next(new DatabaseError('Error comparing services', err));
  }
}
