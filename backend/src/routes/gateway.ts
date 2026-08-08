import { Router } from 'express';
import { getGatewayStatus, handleInvocation } from '../controllers/gateway';
import { gatewayMiddleware } from '../middleware/gateway';

const router = Router();

/**
 * GET /gateway/status
 * Telemetry and uptime status of Aether API Gateway
 */
router.get('/status', getGatewayStatus);

/**
 * ALL /gateway/invoke/:serviceId
 * Route all HTTP verbs through the Gateway middleware proxy execution handler
 */
router.all('/invoke/:serviceId', gatewayMiddleware, handleInvocation);

export default router;
