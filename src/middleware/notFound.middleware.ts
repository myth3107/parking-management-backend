import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/ApiError';
import { HTTP_STATUS } from '../common/constants';

export const notFoundMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const error = new ApiError(HTTP_STATUS.NOT_FOUND, `Route not found - ${req.originalUrl}`);
  next(error);
};

export default notFoundMiddleware;
