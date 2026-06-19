import { z } from 'zod';
import { VehicleType } from '@prisma/client';

/**
 * Validation schema for creating a new vehicle rate rule
 */
export const createRateSchema = z.object({
  body: z.object({
    vehicleType: z.nativeEnum(VehicleType, {
      errorMap: () => ({ message: 'Invalid vehicle type. Allowed types are BIKE, CAR, SUV, BUS, or TRUCK.' }),
    }),
    amount: z.number({ required_error: 'Amount is required.' }).positive('Amount must be greater than 0.'),
    description: z.string().trim().max(255).optional().or(z.literal('')),
  }),
});

/**
 * Validation schema for updating an existing vehicle rate rule
 */
export const updateRateSchema = z.object({
  body: z.object({
    vehicleType: z.nativeEnum(VehicleType).optional(),
    amount: z.number().positive('Amount must be greater than 0.').optional(),
    description: z
      .string()
      .trim()
      .max(255)
      .optional()
      .or(z.literal(''))
      .nullable(),
    isActive: z.boolean().optional(),
  }),
});
