import { Router } from 'express';
import { getPaymentHistory, getPaymentById } from '../controllers/payment';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/history', authenticate, getPaymentHistory);
router.get('/:id', authenticate, getPaymentById);

export default router;
