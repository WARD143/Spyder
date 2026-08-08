import { Router } from 'express';
import { handleDataExport } from '../controllers/export';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/**
 * GET /exports/:type
 * Supported types: payments, transactions, invocations, analytics
 * Supported formats: ?format=csv or ?format=pdf (Print HTML)
 */
router.get('/:type', handleDataExport);

export default router;
