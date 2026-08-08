import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';
import { AppError } from '../utils/errors';

/**
 * Express error-handling middleware to intercept and normalize all custom AppError exceptions
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  let statusCode = 500;
  let message = 'Internal Server Error';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let details: any = undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else {
    logger.error(`Unhandled native error on ${req.method} ${req.url}: ${err.message}`);
    if (err.stack) {
      logger.debug(err.stack);
    }
  }

  if (statusCode === 500 && !(err instanceof AppError)) {
    // Hide native stack traces in production responses
    return res.status(500).json({
      status: 'error',
      statusCode: 500,
      message: 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && {
        stack: err.stack,
      }),
    });
  }

  logger.error(`AppError ${statusCode} on ${req.method} ${req.url}: ${message}`);

  return res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
    ...(details && { details }),
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
    }),
  });
}
