import { z } from 'zod';

/**
 * Zod validation schema for user login payload
 */
export const loginSchema = z.object({
  body: z.object({
    username: z
      .string()
      .trim()
      .min(1, 'Username is required')
      .max(50, 'Username must not exceed 50 characters'),
    password: z.string().min(1, 'Password is required'),
  }),
});

/**
 * Zod validation schema for JWT refresh token request
 */
export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});
