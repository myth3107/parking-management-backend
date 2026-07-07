import { z } from 'zod';

/**
 * Validation schema for retrieving audit logs with filters and pagination
 */
export const queryAuditLogsSchema = z.object({
  query: z.object({
    userId: z.string().trim().uuid('Invalid user ID format').optional().or(z.literal('')),
    action: z.string().trim().min(1).optional().or(z.literal('')),
    from: z
      .string()
      .trim()
      .datetime({ message: 'Invalid start date format (must be ISO-8601)' })
      .optional()
      .or(z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (must be YYYY-MM-DD)').optional())
      .or(z.literal('')),
    to: z
      .string()
      .trim()
      .datetime({ message: 'Invalid end date format (must be ISO-8601)' })
      .optional()
      .or(z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (must be YYYY-MM-DD)').optional())
      .or(z.literal('')),
    page: z
      .string()
      .regex(/^\d+$/, 'Page must be a positive integer')
      .transform(Number)
      .default('1'),
    limit: z
      .string()
      .regex(/^\d+$/, 'Limit must be a positive integer')
      .transform(Number)
      .default('10'),
  }),
});
