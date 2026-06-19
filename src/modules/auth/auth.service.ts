import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { comparePassword } from '../../utils/password';
import { generateAccessToken, generateRefreshToken, verifyToken, RefreshTokenPayload } from '../../utils/jwt';
import { logger } from '../../config/logger';
import { User } from '@prisma/client';

/**
 * Authentication Service layer
 */
export class AuthService {
  /**
   * Logs a user in by validating credentials and returning new access and refresh tokens.
   */
  static async login(usernameInput: string, passwordInput: string) {
    const user = await prisma.user.findUnique({
      where: { username: usernameInput },
    });

    if (!user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid username or password.');
    }

    if (!user.isActive) {
      throw new ApiError(
        HTTP_STATUS.UNAUTHORIZED,
        'Your account is deactivated. Please contact your system administrator.',
      );
    }

    const isPasswordValid = await comparePassword(passwordInput, user.password);
    if (!isPasswordValid) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid username or password.');
    }

    // Generate token payloads
    const accessToken = generateAccessToken({
      userId: user.id,
      role: user.role,
      username: user.username,
    });

    const refreshToken = generateRefreshToken({
      userId: user.id,
    });

    // Update lastLoginAt timestamp
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Audit Logging
    logger.info(`User login successful: ${user.username} (${user.id})`, {
      context: 'AuthService.login',
      userId: user.id,
      username: user.username,
    });

    const userResponse = this.excludePassword(updatedUser);

    return {
      accessToken,
      refreshToken,
      user: userResponse,
    };
  }

  /**
   * Refreshes a short-lived access token using a valid, long-lived refresh token.
   */
  static async refreshToken(token: string) {
    try {
      const decoded = verifyToken<RefreshTokenPayload>(token, true);

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      });

      if (!user) {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User associated with this token does not exist.');
      }

      if (!user.isActive) {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account is deactivated. Please contact an administrator.');
      }

      const accessToken = generateAccessToken({
        userId: user.id,
        role: user.role,
        username: user.username,
      });

      return { accessToken };
    } catch (error: any) {
      if (error.name === 'TokenExpiredError') {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Refresh token has expired. Please login again.');
      }
      if (error.name === 'JsonWebTokenError') {
        throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid refresh token.');
      }
      throw error;
    }
  }

  /**
   * Logs a user out by recording the audit trace event.
   */
  static async logout(user: User) {
    // Audit Logging
    logger.info(`User logged out: ${user.username} (${user.id})`, {
      context: 'AuthService.logout',
      userId: user.id,
      username: user.username,
    });

    return { message: 'Logged out successfully' };
  }

  /**
   * Helper utility to strip password field from User object.
   */
  static excludePassword(user: User) {
    const userCopy = { ...user } as Partial<User>;
    delete userCopy.password;
    return userCopy as Omit<User, 'password'>;
  }
}
