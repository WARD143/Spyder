import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { BlockchainService } from '../services/BlockchainService';
import { AuthenticatedRequest } from '../middleware/auth';
import { ValidationError, NotFoundError } from '../utils/errors';
import { logAuditAction } from '../utils/security';

/**
 * POST /wallet/connect
 */
export async function connectWallet(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { address, provider } = req.body;
    if (!address) {
      return next(new ValidationError('Missing wallet address in body'));
    }

    if (!req.user) {
      return next(new ValidationError('User session is unauthenticated'));
    }

    const wallet = await prisma.wallet.upsert({
      where: { address },
      update: {
        provider: provider || 'PERA',
        userId: req.user.id
      },
      create: {
        address,
        provider: provider || 'PERA',
        userId: req.user.id
      }
    });

    // Create wallet connection notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Wallet Connected',
        message: `Successfully connected wallet address ${address} using provider ${provider || 'PERA'}.`
      }
    }).catch(console.error);

    // Audit log wallet connection
    await logAuditAction(
      req.user.id,
      'WALLET_CONNECT',
      `Wallet address ${address} connected successfully with provider ${provider || 'PERA'}`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: { wallet }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /wallet/disconnect
 */
export async function disconnectWallet(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new ValidationError('Unauthenticated user context'));
    }
    const { address } = req.body;
    if (!address) {
      return next(new ValidationError('Missing wallet address to disconnect'));
    }

    const wallet = await prisma.wallet.findUnique({
      where: { address }
    });

    if (!wallet) {
      return next(new NotFoundError('Wallet address not registered'));
    }

    await prisma.wallet.delete({
      where: { address }
    });

    // Audit log wallet disconnection
    await logAuditAction(
      req.user.id,
      'WALLET_DISCONNECT',
      `Wallet address ${address} disconnected successfully`,
      req.ip
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      message: 'Wallet disconnected successfully'
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /wallet/status
 */
export async function getWalletStatus(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    if (!req.user) {
      return next(new ValidationError('User session is unauthenticated'));
    }

    const wallets = await prisma.wallet.findMany({
      where: { userId: req.user.id }
    });

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        connected: wallets.length > 0,
        wallets
      }
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /wallet/balance
 */
export async function getWalletBalance(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const address = req.query.address as string;
    if (!address) {
      return next(new ValidationError('Missing address parameter in query'));
    }

    const balance = await BlockchainService.getBalance(address);

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: balance
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /wallet/verify
 */
export async function verifyWallet(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const { address, signature } = req.body;
    if (!address) {
      return next(new ValidationError('Missing address parameter'));
    }

    // Mock wallet signature verification (always true for simulated testnet demo keys)
    const verified = signature ? true : true;

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        address,
        verified
      }
    });
  } catch (err) {
    next(err);
  }
}
