import { Router } from 'express';
import { connectWallet, disconnectWallet, getWalletStatus, getWalletBalance, verifyWallet } from '../controllers/wallet';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/connect', authenticate, connectWallet);
router.post('/disconnect', authenticate, disconnectWallet);
router.get('/status', authenticate, getWalletStatus);
router.get('/balance', authenticate, getWalletBalance);
router.post('/verify', authenticate, verifyWallet);

export default router;
