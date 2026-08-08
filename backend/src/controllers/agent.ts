import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError, AuthorizationError, DatabaseError } from '../utils/errors';
import { logAuditAction } from '../utils/security';

/**
 * GET /agents
 * List all agent profiles (with basic fields)
 */
export async function getAgentsList(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const agents = await prisma.agentProfile.findMany({
      include: {
        user: {
          select: {
            email: true,
            createdAt: true,
          },
        },
      },
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { agents },
    });
  } catch (err) {
    return next(new DatabaseError('Error listing agent profiles', err));
  }
}

/**
 * GET /agents/me
 * Fetch the current authenticated agent's profile details & consumption history
 */
export async function getMyAgentProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const agentProfile = await prisma.agentProfile.findFirst({
      where: { userId: req.user.id },
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!agentProfile) {
      return next(new NotFoundError('Agent profile not found for the active user'));
    }

    // Retrieve consumption history
    const history = await prisma.invocationLog.findMany({
      where: { userId: req.user.id },
      include: {
        service: {
          select: {
            name: true,
            slug: true,
            providerProfile: {
              select: { companyName: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        agent: {
          ...agentProfile,
          email: agentProfile.user?.email,
          apiConsumptionHistory: history,
        },
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error fetching agent profile', err));
  }
}

/**
 * GET /agents/:id
 * Retrieve details for a specific agent profile
 */
export async function getAgentProfileById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    const agentProfile = await prisma.agentProfile.findFirst({
      where: {
        OR: [
          { id },
          { userId: id }
        ]
      },
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
    });

    if (!agentProfile) {
      return next(new NotFoundError(`Agent profile with identifier "${id}" not found`));
    }

    // Retrieve consumption history
    const history = await prisma.invocationLog.findMany({
      where: { userId: agentProfile.userId },
      include: {
        service: {
          select: {
            name: true,
            slug: true,
            providerProfile: {
              select: { companyName: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        agent: {
          ...agentProfile,
          email: agentProfile.user?.email,
          apiConsumptionHistory: history,
        },
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error fetching agent profile by ID', err));
  }
}

/**
 * PUT /agents/me or PUT /agents/:id
 * Update details of an agent profile
 */
export async function updateAgentProfile(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('Unauthenticated request context'));
    }

    const { id } = req.params;
    
    // Find target profile
    let agentProfile;
    if (id && id !== 'me') {
      agentProfile = await prisma.agentProfile.findFirst({
        where: {
          OR: [
            { id },
            { userId: id }
          ]
        }
      });
    } else {
      agentProfile = await prisma.agentProfile.findFirst({
        where: { userId: req.user.id }
      });
    }

    if (!agentProfile) {
      return next(new NotFoundError('Agent profile to update not found'));
    }

    // Enforce ownership: only self or admin can update profile
    if (agentProfile.userId !== req.user.id && req.user.role !== 'ADMIN') {
      return next(new AuthorizationError('Forbidden: You can only update your own agent profile'));
    }

    const {
      agentName,
      description,
      organization,
      walletAddress,
      supportedCapabilities,
      preferredCategories,
      trustScore,
      verificationStatus,
    } = req.body;

    const data: any = {};
    if (agentName !== undefined) data.agentName = agentName;
    if (description !== undefined) data.description = description;
    if (organization !== undefined) data.organization = organization;
    if (walletAddress !== undefined) data.walletAddress = walletAddress;
    if (supportedCapabilities !== undefined) data.supportedCapabilities = supportedCapabilities;
    if (preferredCategories !== undefined) data.preferredCategories = preferredCategories;
    
    // Admin only fields
    if (req.user.role === 'ADMIN') {
      if (trustScore !== undefined) data.trustScore = parseInt(trustScore, 10);
      if (verificationStatus !== undefined) data.verificationStatus = verificationStatus;
    }

    const updated = await prisma.agentProfile.update({
      where: { id: agentProfile.id },
      data,
    });

    // Write audit log
    await logAuditAction(
      req.user.id,
      'AGENT_PROFILE_UPDATE',
      `Updated agent profile ${updated.agentName} (${updated.id})`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Agent profile updated successfully',
      data: { agent: updated },
    });
  } catch (err) {
    return next(new DatabaseError('Error updating agent profile', err));
  }
}
