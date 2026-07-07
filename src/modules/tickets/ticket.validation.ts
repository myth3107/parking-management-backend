import { z } from 'zod';
import { VehicleType } from '@prisma/client';

/**
 * Validation schema for retrieving a ticket by ID or verifying a ticket
 */
export const ticketIdParamSchema = z.object({
  params: z.object({
    ticketId: z.string().trim().min(1, 'Ticket ID is required'),
  }),
});

/**
 * Validation schema for searching by vehicle number
 */
export const searchTicketSchema = z.object({
  query: z.object({
    vehicleNumber: z.string().trim().min(1, 'Vehicle number is required for search'),
  }),
});

/**
 * Validation schema for querying tickets with filters, pagination, and sorting
 */
export const queryTicketsSchema = z.object({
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
    operatorId: z.string().trim().optional().or(z.literal('')),
    vehicleType: z.nativeEnum(VehicleType).optional().or(z.literal('')),
    paymentMode: z.string().trim().toUpperCase().optional().or(z.literal('')),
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
    sortBy: z.string().trim().default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
  }),
});
