import { Request, Response, NextFunction } from 'express';
import { verifyToken, AccessTokenPayload } from '../utils/jwt';
import { prisma } from '../config/prisma';
import { catchAsync } from '../utils/catchAsync';
import { ApiError } from '../utils/ApiError';
import { HTTP_STATUS } from '../common/constants';

/**
 * Authentication middleware that verifies JWT access tokens.
 * Injects the authenticated User instance into req.user.
 */
export const auth = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Authentication required. Please provide a Bearer token in the Authorization header.',
    );
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = verifyToken<AccessTokenPayload>(token, false);

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
    });

    if (!user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User associated with this token no longer exists.');
    }

    if (!user.isActive) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account is deactivated. Please contact an administrator.');
    }

    // Attach active user object to request
    req.user = user;
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Access token has expired.');
    }
    if (error.name === 'JsonWebTokenError') {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid access token.');
    }
    throw error;
  }
});

export default auth;
