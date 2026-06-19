import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { Role } from '@prisma/client';

export interface AccessTokenPayload {
  userId: string;
  role: Role;
  username: string;
}

export interface RefreshTokenPayload {
  userId: string;
}

/**
 * Generates a signed Access Token valid for 15 minutes.
 */
export const generateAccessToken = (payload: AccessTokenPayload): string => {
  return jwt.sign(
    {
      userId: payload.userId,
      role: payload.role,
      username: payload.username,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: '15m' },
  );
};

/**
 * Generates a signed Refresh Token valid for 7 days.
 */
export const generateRefreshToken = (payload: RefreshTokenPayload): string => {
  return jwt.sign(
    {
      userId: payload.userId,
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' },
  );
};

/**
 * Verifies a token and decodes its payload. Throws JsonWebTokenError on invalid token.
 * @param token JWT token string
 * @param isRefresh Flag indicating if verification should use the refresh secret
 */
export const verifyToken = <T extends object>(token: string, isRefresh = false): T => {
  const secret = isRefresh ? env.JWT_REFRESH_SECRET : env.JWT_ACCESS_SECRET;
  return jwt.verify(token, secret) as T;
};
