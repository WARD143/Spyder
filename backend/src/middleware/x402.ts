import { Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { BlockchainService } from '../services/BlockchainService';
import { AuthenticatedRequest } from './auth';
import { ValidationError, AppError } from '../utils/errors';
import crypto from 'crypto';
import { logAuditAction } from '../utils/security';

export interface X402Request extends AuthenticatedRequest {
  paymentVerified?: boolean;
  paymentTxId?: string;
  paymentAmount?: bigint;
}

export async function x402Middleware(
  req: X402Request,
  res: Response,
  next: NextFunction
) {
  const serviceSlug = 'translation'; // Target AI translation service slug
  const startTime = Date.now();

  // 1. Fetch Service and Provider Profile
  let service;
  try {
    service = await prisma.service.findFirst({
      where: { slug: serviceSlug, deletedAt: null },
      include: { providerProfile: true }
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (err: any) {
    return next(new AppError('Database error retrieving translation service parameters', 500));
  }

  if (!service) {
    return next(new AppError('Translation service is not registered in the catalog', 503));
  }

  // 2. Resolve Receiver Wallet Address
  let receiverAddress = 'GD3W7EKK7D5OIZWCPTUX7H6MNECEJUXUIPR46Q7Q76V5V76EHE56N42F7Y'; // Default Testnet receiver fallback
  try {
    const providerWallet = await prisma.wallet.findFirst({
      where: { userId: service.providerProfile.userId }
    });
    if (providerWallet) {
      receiverAddress = providerWallet.address;
    }
  } catch (wErr) {
    // Ignore and use default fallback address
  }

  // 3. Check for Payment Proof Header
  let txId = req.headers['x-402-txid'] as string;
  if (!txId) {
    txId = req.headers['x-402-txid-proof'] as string;
  }

  if (!txId) {
    // Return HTTP 402 Payment Required challenge
    const ref = crypto.randomUUID();
    res.setHeader('X-402-Payment-Price', service.price.toString());
    res.setHeader('X-402-Payment-Address', receiverAddress);
    res.setHeader('X-402-Payment-Currency', 'ALGO');

    return res.status(402).json({
      status: 'payment_required',
      message: 'HTTP 402 Payment Required: Algorand micro-payment required for API invocation.',
      paymentMetadata: {
        serviceId: service.id,
        provider: service.providerProfile.companyName || 'Aether Provider Inc.',
        amount: service.price.toString(),
        currency: 'ALGO',
        walletAddress: receiverAddress,
        transactionReference: ref,
        expiry: new Date(Date.now() + 1800000).toISOString(), // 30 minutes
        paymentUrl: `http://localhost:3000/payments/pay?ref=${ref}&service=${service.id}`
      }
    });
  }

  // 4. Validate Duplicate Payment / Replay Attacks
  try {
    const duplicate = await prisma.payment.findFirst({
      where: {
        txHash: txId,
        status: {
          name: 'COMPLETED'
        }
      }
    });

    if (duplicate) {
      return res.status(402).json({
        status: 'failed',
        message: 'Duplicate payment detected. This transaction ID has already been spent. Replay prevented.'
      });
    }
  } catch (dupErr) {
    return next(new AppError('Error checking for duplicate transactions', 500));
  }

  // 5. Verify Transaction On-chain
  console.log(`[x402 Middleware]: Verifying transaction hash ${txId}...`);
  const verification = await BlockchainService.verifyTransaction(
    txId,
    receiverAddress,
    Number(service.price)
  );

  if (!verification.success) {
    let resolvedCallerId = req.user?.id;
    if (!resolvedCallerId) {
      try {
        const senderWallet = await prisma.wallet.findFirst({
          where: { address: verification.sender || '' }
        });
        if (senderWallet) resolvedCallerId = senderWallet.userId;
      } catch {}
    }
    if (resolvedCallerId) {
      await prisma.notification.create({
        data: {
          userId: resolvedCallerId,
          title: 'Payment Failure',
          message: `On-chain verification failed for Tx ID: ${txId}. Reason: ${verification.error || 'Unknown error'}`
        }
      }).catch(console.error);

      await logAuditAction(
        resolvedCallerId,
        'PAYMENT_FAILURE',
        `On-chain verification failed for Tx ID: ${txId}. Reason: ${verification.error || 'Unknown error'}`,
        req.ip
      );
    }

    return res.status(402).json({
      status: 'failed',
      message: `On-chain payment verification failed: ${verification.error || 'Invalid payment parameters'}`
    });
  }

  // 6. Resolve Caller Identity
  let callerUserId = req.user?.id;
  if (!callerUserId) {
    try {
      // Try to look up user by sender wallet address
      const senderWallet = await prisma.wallet.findFirst({
        where: { address: verification.sender }
      });
      if (senderWallet) {
        callerUserId = senderWallet.userId;
      } else {
        // Fallback to the default agent user in db
        const defaultAgent = await prisma.user.findFirst({
          where: { role: { name: 'AGENT' } }
        });
        if (defaultAgent) {
          callerUserId = defaultAgent.id;
        }
      }
    } catch (uErr) {
      // Ignore
    }
  }

  if (!callerUserId) {
    return next(new ValidationError('Could not identify calling agent credentials or wallet bindings'));
  }

  // 7. Write Database State (Transaction, Payment, Receipt, Analytics)
  try {
    await prisma.$transaction(async (tx) => {
      // Record transaction
      await tx.blockchainTransaction.upsert({
        where: { txHash: txId },
        update: { status: 'CONFIRMED' },
        create: {
          txHash: txId,
          senderAddress: verification.sender,
          receiverAddress,
          amount: service.price,
          status: 'CONFIRMED'
        }
      });

      // Get or create payment status COMPLETED
      let completedStatus = await tx.paymentStatus.findFirst({
        where: { name: 'COMPLETED' }
      });
      if (!completedStatus) {
        completedStatus = await tx.paymentStatus.create({
          data: { name: 'COMPLETED' }
        });
      }

      // Create Payment
      const payment = await tx.payment.create({
        data: {
          serviceId: service.id,
          userId: callerUserId!,
          amount: service.price,
          currency: 'ALGO',
          statusId: completedStatus.id,
          txHash: txId
        }
      });

      // Create Receipt
      await tx.paymentReceipt.create({
        data: {
          paymentId: payment.id,
          receiptNumber: `REC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
          amount: service.price,
          txHash: txId
        }
      });

      // Update Service Analytics
      await tx.serviceAnalytics.upsert({
        where: { serviceId: service.id },
        update: {
          invocationsCount: { increment: 1 },
          totalRevenue: { increment: service.price }
        },
        create: {
          serviceId: service.id,
          invocationsCount: 1,
          totalRevenue: service.price
        }
      });

      // Create Payment Success & Service Purchased & Invocation Completed Notifications
      await tx.notification.create({
        data: {
          userId: callerUserId!,
          title: 'Payment Success',
          message: `Successfully processed Algorand payment of ${service.price} microAlgos for "${service.name}".`,
        }
      });
      await tx.notification.create({
        data: {
          userId: callerUserId!,
          title: 'Service Purchased',
          message: `You have successfully purchased/invoked "${service.name}".`,
        }
      });
      await tx.notification.create({
        data: {
          userId: callerUserId!,
          title: 'Invocation Completed',
          message: `Successfully invoked service "${service.name}". Transaction Hash: ${txId}`,
        }
      });

      // Log payment success in audit logs
      await tx.auditLog.create({
        data: {
          userId: callerUserId!,
          action: 'PAYMENT_SUCCESS',
          details: `Processed payment of ${service.price} microAlgos for "${service.name}". Tx ID: ${txId}`,
          ipAddress: req.ip || null
        }
      });

      // Log service publication/invocation in audit logs
      await tx.auditLog.create({
        data: {
          userId: callerUserId!,
          action: 'API_INVOCATION',
          details: `Invoked service "${service.name}" (${service.id}) using txHash ${txId}`,
          ipAddress: req.ip || null
        }
      });
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (dbErr: any) {
    console.error('[x402 Middleware]: Error writing transaction payload to database:', dbErr.message);
    return next(new AppError('Payment verification transaction registry failed', 500));
  }

  // 8. Log service telemetry in InvocationLog
  const duration = Date.now() - startTime;
  try {
    await prisma.invocationLog.create({
      data: {
        serviceId: service.id,
        userId: callerUserId,
        providerId: service.providerProfile.userId,
        endpoint: req.originalUrl,
        method: req.method,
        statusCode: 200,
        responseTimeMs: duration,
        ipAddress: req.ip || null,
        userAgent: req.headers['user-agent'] || null,
        requestSize: JSON.stringify(req.body || {}).length,
        responseSize: 0, // Set by final response
        errorMessage: null
      }
    });

    await prisma.apiUsage.create({
      data: {
        serviceId: service.id,
        userId: callerUserId,
        requestCount: 1,
        errorCount: 0,
        totalLatencyMs: duration
      }
    });
  } catch (logErr) {
    // Non-blocking log failures
  }

  // Bind values and execute endpoint
  req.paymentVerified = true;
  req.paymentTxId = txId;
  req.paymentAmount = service.price;
  next();
}
