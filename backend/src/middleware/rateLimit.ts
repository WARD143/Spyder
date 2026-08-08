import rateLimit from 'express-rate-limit';
import { env } from '../config/env';
import { logger } from '../config/logger';

/**
 * Configure global API rate limiting policy to prevent denial of service (DoS) attacks
 */
export const limiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logger.warn(`Rate limit exceeded by client IP: ${req.ip}`);
    return res.status(429).json({
      status: 'error',
      statusCode: 429,
      message: 'Too many requests, please try again later.',
    });
  },
});
