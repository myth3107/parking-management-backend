import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { VehicleType } from '@prisma/client';
import { logger } from '../../config/logger';

/**
 * Service layer to handle CRUD business logic for Vehicle Rates
 */
export class RateService {
  /**
   * Creates a new vehicle rate rule.
   */
  static async createRate(
    data: { vehicleType: VehicleType; amount: number; description?: string },
    adminContext: { userId: string; username: string },
  ) {
    const rate = await prisma.vehicleRate.create({
      data,
    });

    logger.info(
      `Rate Created: ${rate.vehicleType} - ${rate.amount} (ID: ${rate.id}) by Admin ${adminContext.username} (ID: ${adminContext.userId})`,
      { context: 'RateService', rateId: rate.id, operatorId: adminContext.userId },
    );
    return rate;
  }

  /**
   * Fetches all registered vehicle rates.
   */
  static async getAllRates() {
    return prisma.vehicleRate.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Fetches details of a single vehicle rate by ID.
   */
  static async getRateById(id: string) {
    const rate = await prisma.vehicleRate.findUnique({
      where: { id },
    });

    if (!rate) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Vehicle rate not found.');
    }

    return rate;
  }

  /**
   * Updates an existing vehicle rate rule.
   */
  static async updateRate(
    id: string,
    data: { vehicleType?: VehicleType; amount?: number; description?: string | null; isActive?: boolean },
    adminContext: { userId: string; username: string },
  ) {
    // Verify existence
    await this.getRateById(id);

    const updatedRate = await prisma.vehicleRate.update({
      where: { id },
      data,
    });

    logger.info(
      `Rate Updated: ${updatedRate.vehicleType} - ${updatedRate.amount} (ID: ${updatedRate.id}) by Admin ${adminContext.username} (ID: ${adminContext.userId})`,
      { context: 'RateService', rateId: updatedRate.id, operatorId: adminContext.userId },
    );
    return updatedRate;
  }

  /**
   * Deactivates (soft deletes) a vehicle rate rule by setting isActive to false.
   */
  static async deleteRate(id: string, adminContext: { userId: string; username: string }) {
    // Verify existence
    await this.getRateById(id);

    const deactivatedRate = await prisma.vehicleRate.update({
      where: { id },
      data: { isActive: false },
    });

    logger.info(
      `Rate Deleted (Deactivated): ${deactivatedRate.vehicleType} (ID: ${deactivatedRate.id}) by Admin ${adminContext.username} (ID: ${adminContext.userId})`,
      { context: 'RateService', rateId: deactivatedRate.id, operatorId: adminContext.userId },
    );
    return deactivatedRate;
  }
}
