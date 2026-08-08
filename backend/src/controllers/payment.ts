import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, AuthorizationError } from '../utils/errors';

/**
 * GET /payment/history
 */
export async function getPaymentHistory(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new AuthorizationError('User session is unauthenticated'));
    }

    let payments;

    if (req.user.role === 'ADMIN') {
      payments = await prisma.payment.findMany({
        include: {
          service: true,
          status: true,
          user: {
            select: { id: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });
    } else if (req.user.role === 'PROVIDER') {
      // Find all payments made for services owned by this provider
      payments = await prisma.payment.findMany({
        where: {
          service: {
            providerProfile: {
              userId: req.user.id
            }
          }
        },
        include: {
          service: true,
          status: true,
          user: {
            select: { id: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      });
    } else {
      // Agents see their own payments
      payments = await prisma.payment.findMany({
        where: { userId: req.user.id },
        include: {
          service: true,
          status: true
        },
        orderBy: { createdAt: 'desc' }
      });
    }

    // Map BigInt to String to prevent serialization errors
    const serialized = payments.map((p) => ({
      ...p,
      amount: p.amount.toString()
    }));

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: serialized
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /payment/:id
 */
export async function getPaymentById(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params;

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: {
        service: {
          include: {
            providerProfile: true
          }
        },
        status: true,
        user: {
          select: { id: true, email: true }
        },
        receipts: true
      }
    });

    if (!payment) {
      return next(new NotFoundError('Payment registry record not found'));
    }

    // Verify ownership
    const isBuyer = payment.userId === req.user?.id;
    const isSeller = payment.service.providerProfile.userId === req.user?.id;
    const isAdmin = req.user?.role === 'ADMIN';

    if (!isBuyer && !isSeller && !isAdmin) {
      return next(new AuthorizationError('Forbidden: Access denied to payment record details'));
    }

    const serialized = {
      ...payment,
      amount: payment.amount.toString(),
      receipts: payment.receipts.map((r) => ({
        ...r,
        amount: r.amount.toString()
      }))
    };

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: serialized
    });
  } catch (err) {
    next(err);
  }
}
