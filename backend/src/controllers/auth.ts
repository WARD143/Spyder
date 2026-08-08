import { Response, NextFunction } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { registerSchema, loginSchema } from '../utils/validation';
import {
  ValidationError,
  AuthenticationError,
  NotFoundError,
  DatabaseError,
} from '../utils/errors';
import { AuthenticatedRequest } from '../middleware/auth';
import { logAuditAction } from '../utils/security';

/**
 * Generate SHA-256 hash of refresh token for database indexing/matching
 */
function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Mint JWT access and refresh tokens
 */
function generateTokens(user: { id: string; email: string; role: string }) {
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { id: user.id },
    env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
}

/**
 * POST /auth/register
 */
export async function register(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    // 1. Validate request body parameters
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ValidationError('Registration validation failed', parsed.error.format()));
    }

    const { email, password, roleName, companyName, website, agentName, purpose } = parsed.data;

    // 2. Check if email already registered
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return next(new ValidationError('Email address already registered'));
    }

    // 3. Verify target role exists
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) {
      return next(new ValidationError(`System role "${roleName}" is invalid or not configured`));
    }

    // 4. Hash user password
    const passwordHash = await bcrypt.hash(password, 10);

    // 5. Create user and profile in a transaction
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          roleId: role.id,
        },
      });

      if (roleName === 'PROVIDER') {
        await tx.providerProfile.create({
          data: {
            userId: user.id,
            companyName: companyName || null,
            website: website || null,
          },
        });
      } else if (roleName === 'AGENT') {
        await tx.agentProfile.create({
          data: {
            userId: user.id,
            agentName: agentName || 'Unnamed Agent',
            purpose: purpose || null,
          },
        });
      }

      return user;
    });

    // 6. Create user session
    const { accessToken, refreshToken } = generateTokens({
      id: newUser.id,
      email: newUser.email,
      role: roleName,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.session.create({
      data: {
        userId: newUser.id,
        refreshTokenHash: hashToken(refreshToken),
        userAgent: req.headers['user-agent'] || null,
        ipAddress: req.ip || null,
        expiresAt,
      },
    });

    return res.status(201).json({
      status: 'success',
      statusCode: 201,
      message: 'User registered successfully',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: newUser.id,
          email: newUser.email,
          role: roleName,
        },
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred registering user', err));
  }
}

/**
 * POST /auth/login
 */
export async function login(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    // 1. Validate credentials inputs
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return next(new ValidationError('Login validation failed', parsed.error.format()));
    }

    const { email, password } = parsed.data;

    // 2. Fetch user and their role
    const user = await prisma.user.findUnique({
      where: { email },
      include: { role: true },
    });

    if (!user || user.deletedAt) {
      return next(new AuthenticationError('Invalid email or password'));
    }

    // 3. Verify password hash matches
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return next(new AuthenticationError('Invalid email or password'));
    }

    // 4. Issue access and refresh tokens
    const { accessToken, refreshToken } = generateTokens({
      id: user.id,
      email: user.email,
      role: user.role.name,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await prisma.session.create({
      data: {
        userId: user.id,
        refreshTokenHash: hashToken(refreshToken),
        userAgent: req.headers['user-agent'] || null,
        ipAddress: req.ip || null,
        expiresAt,
      },
    });

    // Write login audit log
    await logAuditAction(
      user.id,
      'USER_LOGIN',
      `User ${user.email} logged in successfully`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Login successful',
      data: {
        accessToken,
        refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role.name,
        },
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred logging in user', err));
  }
}

/**
 * POST /auth/logout
 */
export async function logout(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new ValidationError('Refresh token is required for logging out'));
    }

    const tokenHash = hashToken(refreshToken);

    // Delete active session matching token hash
    const deletedSession = await prisma.session.delete({
      where: { refreshTokenHash: tokenHash },
      select: { userId: true }
    }).catch(() => null);

    if (deletedSession) {
      await logAuditAction(
        deletedSession.userId,
        'USER_LOGOUT',
        `User logged out and session revoked`,
        req.ip
      );
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Logged out successfully',
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred logging out user', err));
  }
}

/**
 * POST /auth/refresh
 */
export async function refresh(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return next(new ValidationError('Refresh token is required'));
    }

    // 1. Verify token signature
    try {
      jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
    } catch {
      return next(new AuthenticationError('Invalid refresh token signature'));
    }

    // 2. Fetch session from database
    const tokenHash = hashToken(refreshToken);
    const session = await prisma.session.findUnique({
      where: { refreshTokenHash: tokenHash },
      include: {
        user: {
          include: { role: true },
        },
      },
    });

    if (!session) {
      return next(new AuthenticationError('Session not found or already revoked'));
    }

    // 3. Verify session hasn't expired
    if (session.expiresAt < new Date()) {
      await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
      return next(new AuthenticationError('Refresh token has expired'));
    }

    // 4. Perform session rotation (delete old, issue new)
    const { accessToken, refreshToken: newRefreshToken } = generateTokens({
      id: session.user.id,
      email: session.user.email,
      role: session.user.role.name,
    });

    const nextExpiration = new Date();
    nextExpiration.setDate(nextExpiration.getDate() + 7);

    await prisma.$transaction([
      prisma.session.delete({ where: { id: session.id } }),
      prisma.session.create({
        data: {
          userId: session.user.id,
          refreshTokenHash: hashToken(newRefreshToken),
          userAgent: req.headers['user-agent'] || null,
          ipAddress: req.ip || null,
          expiresAt: nextExpiration,
        },
      }),
    ]);

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Tokens refreshed successfully',
      data: {
        accessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred rotating refresh token', err));
  }
}

/**
 * GET /auth/me
 */
export async function me(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthenticationError('Identity context not available'));
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        email: true,
        role: {
          select: { name: true },
        },
        providerProfile: true,
        agentProfile: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return next(new NotFoundError('Current user profile not found'));
    }

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        user,
      },
    });
  } catch (err) {
    return next(new DatabaseError('Error occurred retrieving active profile', err));
  }
}
