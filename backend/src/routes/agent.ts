import { Router } from 'express';
import { getAgentsList, getMyAgentProfile, getAgentProfileById, updateAgentProfile } from '../controllers/agent';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/**
 * GET /agents
 * Retrieve a list of all registered agent profiles
 */
router.get('/', getAgentsList);

/**
 * GET /agents/me
 * Fetch detail profile of the active agent user
 */
router.get('/me', getMyAgentProfile);

/**
 * GET /agents/:id
 * Retrieve details for a specific agent by ID
 */
router.get('/:id', getAgentProfileById);

/**
 * PUT /agents/me
 * Update detail parameters for current agent profile
 */
router.put('/me', updateAgentProfile);

/**
 * PUT /agents/:id
 * Update details of a specific agent by ID (Admin/Self)
 */
router.put('/:id', updateAgentProfile);

export default router;
