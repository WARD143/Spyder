import { Router } from 'express';
import {
  getAggregatedUsage,
  getServiceUsage,
  getProviderUsage,
  getAgentUsage,
  getInvocationHistory,
} from '../controllers/usage';
import { authenticate } from '../middleware/auth';

const router = Router();

// Require session credentials for analytics queries
router.use(authenticate);

/**
 * GET /usage/history
 * Fetch invocation logs history
 */
router.get('/history', getInvocationHistory);

/**
 * GET /usage
 * Fetch aggregated dashboard metrics
 */
router.get('/', getAggregatedUsage);

/**
 * GET /usage/services
 * Get metrics grouped by registered services
 */
router.get('/services', getServiceUsage);

/**
 * GET /usage/providers
 * Get metrics grouped by service providers (Admin only)
 */
router.get('/providers', getProviderUsage);

/**
 * GET /usage/agents
 * Get metrics grouped by consuming agents (Provider/Admin only)
 */
router.get('/agents', getAgentUsage);

export default router;
