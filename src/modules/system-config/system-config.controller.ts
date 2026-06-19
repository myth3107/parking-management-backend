import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../common/constants';
import { catchAsync } from '../../utils/catchAsync';
import { SystemConfigService } from './system-config.service';
import { ApiError } from '../../utils/ApiError';

/**
 * Controller class to handle all system configuration API endpoints
 */
export class SystemConfigController {
  /**
   * Creates a new system configuration.
   */
  static createConfig = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const adminContext = { userId: req.user.id, username: req.user.username };
    const config = await SystemConfigService.createConfig(req.body, adminContext);

    return res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: 'System configuration created successfully',
      data: config,
    });
  });

  /**
   * Retrieves all system configurations.
   */
  static getAllConfigs = catchAsync(async (req: Request, res: Response) => {
    const configs = await SystemConfigService.getAllConfigs();

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'System configurations retrieved successfully',
      data: configs,
    });
  });

  /**
   * Updates an existing system configuration.
   */
  static updateConfig = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const { id } = req.params;
    const adminContext = { userId: req.user.id, username: req.user.username };
    const config = await SystemConfigService.updateConfig(id, req.body, adminContext);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'System configuration updated successfully',
      data: config,
    });
  });

  /**
   * Hard deletes a system configuration.
   */
  static deleteConfig = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const { id } = req.params;
    const adminContext = { userId: req.user.id, username: req.user.username };
    await SystemConfigService.deleteConfig(id, adminContext);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'System configuration deleted successfully',
      data: {},
    });
  });
}
