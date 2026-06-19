import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { logger } from '../config/logger';
import { HTTP_STATUS } from '../common/constants';
import { env } from '../config/env';

export const errorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) => {
  let error = err;

  // Convert Prisma-specific Database Errors into readable ApiErrors
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    let message = 'Database operation failed';
    let statusCode: number = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    let errors: any[] = [];

    switch (error.code) {
      case 'P2002': { // Unique constraint violation
        statusCode = HTTP_STATUS.BAD_REQUEST;
        const targets = (error.meta?.target as string[]) || [];
        message = `Unique constraint failed on field(s): ${targets.join(', ')}`;
        errors = targets.map((t) => ({ field: t, message: 'Value must be unique' }));
        break;
      }
      case 'P2025': // Record not found
        statusCode = HTTP_STATUS.NOT_FOUND;
        message = (error.meta?.cause as string) || 'Record not found';
        break;
      case 'P2003': // Foreign key constraint failed
        statusCode = HTTP_STATUS.BAD_REQUEST;
        message = 'Foreign key constraint violation';
        break;
      default:
        message = `Database error: ${error.message}`;
    }
    error = new ApiError(statusCode, message, errors, true, err.stack);
  } else if (!(error instanceof ApiError)) {
    // Convert generic/unhandled errors to ApiError
    const statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
    const message = error.message || 'Internal server error';
    error = new ApiError(statusCode, message, [], false, err.stack);
  }

  const apiError = error as ApiError;

  // Log error using our winston logger configuration
  logger.error(`${req.method} ${req.originalUrl} - status: ${apiError.statusCode} - message: ${apiError.message}`, {
    stack: apiError.stack,
    errors: apiError.errors,
  });

  const response = {
    success: false,
    message: apiError.message,
    errors: apiError.errors,
    ...(env.NODE_ENV === 'development' && { stack: apiError.stack }),
  };

  res.status(apiError.statusCode).json(response);
};

export default errorMiddleware;
