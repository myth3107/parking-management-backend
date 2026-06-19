import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { logger } from '../../config/logger';

/**
 * Service layer to handle CRUD business logic for System Configurations
 */
export class SystemConfigService {
  /**
   * Creates a new configuration key-value pair.
   */
  static async createConfig(
    data: { configKey: string; configValue: string; description?: string },
    adminContext: { userId: string; username: string },
  ) {
    const existing = await prisma.systemConfig.findUnique({
      where: { configKey: data.configKey },
    });

    if (existing) {
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        `Configuration with key '${data.configKey}' already exists.`,
      );
    }

    const config = await prisma.systemConfig.create({
      data,
    });

    logger.info(
      `System Config Created: ${config.configKey} = ${config.configValue} (ID: ${config.id}) by SuperAdmin ${adminContext.username} (ID: ${adminContext.userId})`,
      { context: 'SystemConfigService', configId: config.id, operatorId: adminContext.userId },
    );
    return config;
  }

  /**
   * Fetches all configuration settings.
   */
  static async getAllConfigs() {
    return prisma.systemConfig.findMany({
      orderBy: { configKey: 'asc' },
    });
  }

  /**
   * Fetches a single configuration setting by ID.
   */
  static async getConfigById(id: string) {
    const config = await prisma.systemConfig.findUnique({
      where: { id },
    });

    if (!config) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Configuration setting not found.');
    }

    return config;
  }

  /**
   * Updates an existing configuration key-value pair.
   */
  static async updateConfig(
    id: string,
    data: { configKey?: string; configValue?: string; description?: string | null },
    adminContext: { userId: string; username: string },
  ) {
    const config = await this.getConfigById(id);

    // If key is being modified, ensure there is no name collision
    if (data.configKey && data.configKey !== config.configKey) {
      const existing = await prisma.systemConfig.findUnique({
        where: { configKey: data.configKey },
      });
      if (existing) {
        throw new ApiError(
          HTTP_STATUS.BAD_REQUEST,
          `Configuration with key '${data.configKey}' already exists.`,
        );
      }
    }

    const updatedConfig = await prisma.systemConfig.update({
      where: { id },
      data,
    });

    logger.info(
      `System Config Updated: ${updatedConfig.configKey} = ${updatedConfig.configValue} (ID: ${updatedConfig.id}) by SuperAdmin ${adminContext.username} (ID: ${adminContext.userId})`,
      { context: 'SystemConfigService', configId: updatedConfig.id, operatorId: adminContext.userId },
    );
    return updatedConfig;
  }

  /**
   * Hard deletes a configuration setting from the database.
   */
  static async deleteConfig(id: string, adminContext: { userId: string; username: string }) {
    const config = await this.getConfigById(id);

    await prisma.systemConfig.delete({
      where: { id },
    });

    logger.info(
      `System Config Deleted: ${config.configKey} (ID: ${config.id}) by SuperAdmin ${adminContext.username} (ID: ${adminContext.userId})`,
      { context: 'SystemConfigService', configId: config.id, operatorId: adminContext.userId },
    );
  }
}
