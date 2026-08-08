import { Router } from 'express';
import { getHealthDashboard } from '../controllers/health';

const router = Router();

/**
 * GET /health
 * Simple system status check endpoint
 */
router.get('/health', (req, res) => {
  return res.status(200).json({
    status: 'success',
    statusCode: 200,
    message: 'System healthy',
    timestamp: new Date(),
  });
});

/**
 * GET /health/dashboard
 * Detailed health dashboard report metrics
 */
router.get('/health/dashboard', getHealthDashboard);

export default router;
