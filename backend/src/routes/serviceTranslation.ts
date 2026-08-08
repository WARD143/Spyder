import { Router, Response } from 'express';
import { x402Middleware, X402Request } from '../middleware/x402';

const router = Router();

/**
 * POST /api/services/translation
 * AI Translation API. Protected by x402Middleware.
 */
router.post(
  '/translation',
  x402Middleware,
  (req: X402Request, res: Response) => {
    const { text, target } = req.body;

    // High fidelity mock translation mapping
    let translatedText = 'Bonjour le monde';
    
    if (text) {
      const lower = text.toLowerCase().trim();
      if (lower === 'hello world') {
        translatedText = 'Bonjour le monde';
      } else if (lower === 'hello agent') {
        translatedText = 'Bonjour agent';
      } else if (lower === 'synthesize data logs for flight telemetry.') {
        translatedText = 'Synthétiser les journaux de données pour la télémétrie de vol.';
      } else {
        // Simple translation substitution representation
        translatedText = `[Translated to ${target || 'French'}]: ${text}`;
      }
    }

    return res.status(200).json({
      translatedText,
      status: 'success',
      paymentVerified: true,
      transactionId: req.paymentTxId || 'sim_tx_mock_hash'
    });
  }
);

export default router;
