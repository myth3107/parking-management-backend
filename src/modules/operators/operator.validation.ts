import { z } from 'zod';
import { Role } from '@prisma/client';

/**
 * Validation schema for creating a new Operator/User
 */
export const createOperatorSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Name is required')
      .max(100, 'Name must not exceed 100 characters'),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(50, 'Username must not exceed 50 characters')
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
      .toLowerCase(),
    email: z
      .string()
      .trim()
      .email('Invalid email format')
      .optional()
      .or(z.literal(''))
      .nullable(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.nativeEnum(Role, {
      errorMap: () => ({ message: 'Invalid role. Must be SUPER_ADMIN, ADMIN, or OPERATOR.' }),
    }),
  }),
});

/**
 * Validation schema for updating an existing Operator/User
 */
export const updateOperatorSchema = z.object({
  body: z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Name cannot be empty')
      .max(100)
      .optional(),
    username: z
      .string()
      .trim()
      .min(3, 'Username must be at least 3 characters')
      .max(50)
      .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
      .toLowerCase()
      .optional(),
    email: z
      .string()
      .trim()
      .email('Invalid email format')
      .optional()
      .or(z.literal(''))
      .nullable(),
    password: z.string().min(6, 'Password must be at least 6 characters').optional(),
    role: z.nativeEnum(Role).optional(),
    isActive: z.boolean().optional(),
  }),
});
