import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/db';
import { BlockchainService } from '../services/BlockchainService';
import { emailService } from '../services/EmailService';
import { logAuditAction } from '../utils/security';
import crypto from 'crypto';

/**
 * GET /demo/setup
 * Sets up a demo translation service for evaluators
 */
export async function handleDemoSetup(req: Request, res: Response, next: NextFunction) {
  try {
    // 1. Ensure Category "Language" exists
    let category = await prisma.category.findFirst({
      where: { name: 'Language' }
    });

    if (!category) {
      category = await prisma.category.create({
        data: { name: 'Language' }
      });
    }

    // 2. Fetch or create a default provider profile
    let provider = await prisma.providerProfile.findFirst();
    if (!provider) {
      // Find or create admin user to host it
      let user = await prisma.user.findFirst({ where: { role: { name: 'PROVIDER' } } });
      if (!user) {
        user = await prisma.user.findFirst();
      }
      if (!user) {
        return res.status(400).json({ status: 'failed', message: 'No users found in database to map provider.' });
      }

      provider = await prisma.providerProfile.create({
        data: {
          userId: user.id,
          companyName: 'Aether Core Provider',
          website: 'https://aether.network'
        }
      });
    }

    // 3. Find or create translation service
    let service = await prisma.service.findFirst({
      where: { endpoint: 'http://localhost:5000/api/services/translation' }
    });

    if (!service) {
      service = await prisma.service.create({
        data: {
          name: 'Core translation API',
          slug: 'core-translation-api',
          shortDescription: 'Lossless text translator for English to French.',
          detailedDescription: 'Enterprise service translating text payloads to target standard formats.',
          endpoint: 'http://localhost:5000/api/services/translation',
          price: BigInt(10000000), // 10 ALGO
          pricingModel: 'PAY_PER_CALL',
          currency: 'ALGO',
          httpMethod: 'POST',
          version: '1.0.0',
          isActive: true,
          status: 'PUBLISHED',
          visibility: 'PUBLIC',
          providerProfileId: provider.id,
          categoryId: category.id
        }
      });

      // Initialize analytics
      await prisma.serviceAnalytics.create({
        data: {
          serviceId: service.id,
          invocationsCount: 0,
          totalRevenue: BigInt(0)
        }
      }).catch(() => {});
    }

    // Convert BigInt to string for JSON serialization
    const mappedService = {
      ...service,
      price: service.price.toString()
    };

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        service: mappedService,
        providerWallet: 'MOCK_PROVIDER_WALLET_ADDRESS_ALGO_992'
      }
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /demo/invoke
 * Simulates gateway invocation and challenges with HTTP 402 if no payment token
 */
export async function handleDemoInvoke(req: Request, res: Response, next: NextFunction) {
  try {
    const { text, source = 'English', target = 'French', serviceId } = req.body;
    const txId = req.headers['x-402-txid'] as string;

    if (!text) {
      return res.status(400).json({ status: 'failed', message: 'Missing "text" input payload to translate.' });
    }

    const service = await prisma.service.findFirst({
      where: { id: serviceId }
    });

    if (!service) {
      return res.status(404).json({ status: 'failed', message: 'Target translation service not found in registry.' });
    }

    // 1. Challenge check
    if (!txId) {
      const challengeCode = crypto.randomBytes(16).toString('hex');
      return res.status(402).json({
        status: 'payment_required',
        statusCode: 402,
        message: 'Algorand micro-payment transaction verification required.',
        challenge: {
          priceMicroAlgos: service.price.toString(),
          receiverAddress: 'MOCK_PROVIDER_WALLET_ADDRESS_ALGO_992',
          challengeCode,
          invoiceNote: `AETHER_402_CHALLENGE_${challengeCode}`
        }
      });
    }

    // 2. Verify payment on-chain (using simulated or real testnet check)
    const verification = await BlockchainService.verifyTransaction(
      txId,
      'MOCK_PROVIDER_WALLET_ADDRESS_ALGO_992',
      Number(service.price)
    );

    if (!verification.success) {
      return res.status(400).json({
        status: 'failed',
        statusCode: 400,
        message: `Transaction verification failed: ${verification.error || 'Unknown error'}`
      });
    }

    // 3. Increment revenue and analytics
    await prisma.serviceAnalytics.upsert({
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

    // 4. Determine user context or fallback to system admin to create notifications/logs
    let activeUserId: string | null = null;
    let activeUserEmail = 'sandbox-evaluator@aether.com';
    const firstUser = await prisma.user.findFirst();
    if (firstUser) {
      activeUserId = firstUser.id;
      activeUserEmail = firstUser.email;
    }

    if (activeUserId) {
      await prisma.notification.create({
        data: {
          userId: activeUserId,
          title: 'Payment Success',
          message: `Processed sandbox translation pay of ${(Number(service.price)/1000000)} ALGO. TxID: ${txId}`
        }
      });

      await logAuditAction(
        activeUserId,
        'PAYMENT_SUCCESS',
        `Sandbox payment verified for service "${service.name}". Tx ID: ${txId}`,
        req.ip
      );

      await logAuditAction(
        activeUserId,
        'API_INVOCATION',
        `Sandbox translation invoked. Input: "${text}"`,
        req.ip
      );
    }

    // Simulate Translation output
    let translatedText = '';
    if (text.toLowerCase().trim() === 'hello world') {
      translatedText = 'Bonjour le monde';
    } else {
      translatedText = `[Translated to ${target}]: ${text.split('').reverse().join('')}`;
    }

    // Send mock payment receipt email
    await emailService.sendPaymentReceiptEmail(
      activeUserId || 'guest',
      activeUserEmail,
      {
        receiptNumber: `REC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
        amount: (Number(service.price) / 1000000).toString(),
        currency: 'ALGO',
        txHash: txId,
        serviceName: service.name
      }
    );

    return res.status(200).json({
      status: 'success',
      statusCode: 200,
      data: {
        originalText: text,
        translatedText,
        sourceLanguage: source,
        targetLanguage: target,
        verificationLogs: {
          txHash: txId,
          amountVerified: (Number(service.price) / 1000000).toString() + ' ALGO',
          status: 'SUCCESSFUL_PAYMENT'
        }
      }
    });

  } catch (err) {
    return next(err);
  }
}
