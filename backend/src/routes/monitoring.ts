import { Router } from 'express';
import { getMonitoringData } from '../controllers/monitoring';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/monitoring', authenticate, getMonitoringData);

export default router;
