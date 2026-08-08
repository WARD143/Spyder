import { Router } from 'express';
import {
  createApiKey,
  getApiKeys,
  updateApiKey,
  deleteApiKey,
  rotateApiKey,
  revokeApiKey,
  getApiKeyUsage,
} from '../controllers/apiKey';
import { authenticate } from '../middleware/auth';

const router = Router();

// Apply auth authentication filter to all key routes
router.use(authenticate);

/**
 * POST /apikeys
 * Generate a new API Key
 */
router.post('/', createApiKey);

/**
 * GET /apikeys
 * Retrieve a list of API Keys
 */
router.get('/', getApiKeys);

/**
 * PATCH /apikeys/:id
 * Modify existing API Key parameters
 */
router.patch('/:id', updateApiKey);

/**
 * DELETE /apikeys/:id
 * Revoke and delete API Key
 */
router.delete('/:id', deleteApiKey);

/**
 * POST /apikeys/:id/rotate
 * Rotate API Key credential value
 */
router.post('/:id/rotate', rotateApiKey);

/**
 * POST /apikeys/:id/revoke
 * Revoke API Key
 */
router.post('/:id/revoke', revokeApiKey);

/**
 * GET /apikeys/:id/usage
 * Get individual API Key metrics history
 */
router.get('/:id/usage', getApiKeyUsage);

export default router;
