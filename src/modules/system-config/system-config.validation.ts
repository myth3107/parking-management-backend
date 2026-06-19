import { z } from 'zod';

/**
 * Validation schema for creating a new system configuration setting
 */
export const createConfigSchema = z.object({
  body: z.object({
    configKey: z
      .string({ required_error: 'Config key is required.' })
      .trim()
      .min(1, 'Config key cannot be empty.')
      .max(100),
    configValue: z
      .string({ required_error: 'Config value is required.' })
      .trim()
      .min(1, 'Config value cannot be empty.'),
    description: z.string().trim().max(255).optional().or(z.literal('')),
  }),
});

/**
 * Validation schema for updating an existing system configuration setting
 */
export const updateConfigSchema = z.object({
  body: z.object({
    configKey: z.string().trim().min(1).max(100).optional(),
    configValue: z.string().trim().min(1).optional(),
    description: z
      .string()
      .trim()
      .max(255)
      .optional()
      .or(z.literal(''))
      .nullable(),
  }),
});
