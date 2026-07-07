import { z } from 'zod';

/**
 * Validation schema for dashboard query filters (from and to dates)
 */
export const dashboardQuerySchema = z.object({
  query: z.object({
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
  }),
});
