import { Router } from 'express';
import { handleDemoSetup, handleDemoInvoke } from '../controllers/demo';

const router = Router();

/**
 * GET /demo/setup
 * Triggers database sandbox translation service config check
 */
router.get('/setup', handleDemoSetup);

/**
 * POST /demo/invoke
 * Simulates micro-payment gateway invocation challenge
 */
router.post('/invoke', handleDemoInvoke);

export default router;
