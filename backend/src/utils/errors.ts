/**
 * Base custom error class for the application.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  public readonly details?: any;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, statusCode: number, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 400 Bad Request - Validation Failure
 */
export class ValidationError extends AppError {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, details?: any) {
    super(message, 400, details);
  }
}

/**
 * 401 Unauthorized - Authentication Failure
 */
export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication failed') {
    super(message, 401);
  }
}

/**
 * 403 Forbidden - Authorization / Privilege Failure
 */
export class AuthorizationError extends AppError {
  constructor(message: string = 'Access denied') {
    super(message, 403);
  }
}

/**
 * 404 Not Found - Entity does not exist
 */
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found') {
    super(message, 404);
  }
}

/**
 * 500 Internal Server Error - Database Operation Failure
 */
export class DatabaseError extends AppError {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string = 'Database operation failed', details?: any) {
    super(message, 500, details);
  }
}
