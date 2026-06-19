import { Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { ApiError } from '../utils/ApiError';
import { HTTP_STATUS } from '../common/constants';

/**
 * Role authorization middleware.
 * @param allowedRoles Array of Roles permitted to access the route
 */
export const role = (allowedRoles: Role[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required before checking permissions.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          HTTP_STATUS.FORBIDDEN,
          `Access Denied. Your role (${req.user.role}) does not have permission to perform this action.`,
        ),
      );
    }

    return next();
  };
};

export default role;
