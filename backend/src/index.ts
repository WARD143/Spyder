import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { logger } from './config/logger';
import { limiter } from './middleware/rateLimit';
import { errorHandler } from './middleware/error';
import apiRouter from './routes/api';
import swaggerUi from 'swagger-ui-express';
import swaggerDocument from './swagger.json';

const app = express();

// 1. Security Headers & CORS
app.use(helmet());
app.use(cors());

// 2. Request Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Rate Limiter (Prevent Brute-Force/DDoS)
app.use(limiter);

// 4. Request Logging Middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url} - IP: ${req.ip}`);
  next();
});

// 5. API Routes
app.get('/', (req, res) => {
  res.redirect('/api/docs');
});
app.use('/api', apiRouter);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// 6. Centralized Error Handler (must be registered last)
app.use(errorHandler);

// 7. Server Initialization
const server = app.listen(env.PORT, () => {
  logger.info(`[Server]: Express backend running in ${env.NODE_ENV} mode on port ${env.PORT}`);
});

// 8. Graceful Shutdown Management
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received. Initiating graceful shutdown...');
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received. Initiating graceful shutdown...');
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
});
