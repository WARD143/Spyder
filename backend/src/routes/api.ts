import { Router } from 'express';
import healthRouter from './health';
import authRouter from './auth';
import serviceRouter from './service';
import marketplaceRouter from './marketplace';
import apiKeyRouter from './apiKey';
import usageRouter from './usage';
import gatewayRouter from './gateway';
import walletRouter from './wallet';
import paymentRouter from './payment';
import translationRouter from './serviceTranslation';
import serviceModulesRouter from './serviceModules';
import monitoringRouter from './monitoring';
import agentRouter from './agent';
import notificationRouter from './notification';
import exportRouter from './export';
import demoRouter from './demo';
import { getProviderServices, getCategories, getTags } from '../controllers/service';

const router = Router();

// Mount health and authentication routers
router.use('/', healthRouter);
router.use('/auth', authRouter);

// Mount wallets, payments, and admin monitoring routers
router.use('/wallet', walletRouter);
router.use('/payment', paymentRouter);
router.use('/admin', monitoringRouter);
router.use('/agents', agentRouter);
router.use('/notifications', notificationRouter);
router.use('/exports', exportRouter);
router.use('/demo', demoRouter);

// Mount translation and module service APIs before main service catalog to prioritize static paths
router.use('/services', translationRouter);
router.use('/services', serviceModulesRouter);
router.use('/services', serviceRouter);

// Mount API Keys management and analytics routes
router.use('/apikeys', apiKeyRouter);
router.use('/usage', usageRouter);

// Mount API Gateway routes (status and invocation proxy)
router.use('/', gatewayRouter);

// Mount marketplace routers (reviews, compare, bookmarks, providers)
router.use('/', marketplaceRouter);

// Mount supplementary metadata lookups
router.get('/providers/:id/services', getProviderServices);
router.get('/categories', getCategories);
router.get('/tags', getTags);

export default router;
