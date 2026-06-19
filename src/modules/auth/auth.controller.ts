import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { HTTP_STATUS } from '../../common/constants';
import { ApiError } from '../../utils/ApiError';

/**
 * Authentication Module Controller
 */
export class AuthController {
  /**
   * Performs user login verification
   */
  static login = catchAsync(async (req: Request, res: Response) => {
    const { username, password } = req.body;
    const result = await AuthService.login(username, password);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: 'Login successful',
      data: result,
    });
  });

  /**
   * Refreshes user access tokens using a refresh token
   */
  static refreshToken = catchAsync(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    const result = await AuthService.refreshToken(refreshToken);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: 'Access token refreshed successfully',
      data: result,
    });
  });

  /**
   * Performs user logout audits
   */
  static logout = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const result = await AuthService.logout(req.user);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: result.message,
    });
  });

  /**
   * Retrieves the current user's profile
   */
  static me = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const profile = AuthService.excludePassword(req.user);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: 'Profile retrieved successfully',
      data: profile,
    });
  });
}
