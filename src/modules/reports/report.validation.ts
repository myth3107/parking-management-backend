import { z } from 'zod';

/**
 * Validation schema for daily report parameters
 */
export const dailyReportSchema = z.object({
  query: z.object({
    date: z
      .string({ required_error: 'Date query param is required' })
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  }),
});

/**
 * Validation schema for monthly report parameters
 */
export const monthlyReportSchema = z.object({
  query: z.object({
    month: z
      .string({ required_error: 'Month query param is required' })
      .regex(/^(0[1-9]|1[0-2])$/, 'Month must be a two-digit string between 01 and 12'),
    year: z
      .string({ required_error: 'Year query param is required' })
      .regex(/^\d{4}$/, 'Year must be a four-digit number string (e.g. 2026)'),
  }),
});

/**
 * Validation schema for range report parameters (e.g. operator stats, trends, analytics)
 */
export const dateRangeQuerySchema = z.object({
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

/**
 * Validation schema for daily closing report parameters (date is optional, defaults to today)
 */
export const dailyClosingQuerySchema = z.object({
  query: z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
      .optional()
      .or(z.literal('')),
  }),
});
