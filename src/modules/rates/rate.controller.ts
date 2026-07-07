import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../common/constants';
import { catchAsync } from '../../utils/catchAsync';
import { RateService } from './rate.service';
import { ApiError } from '../../utils/ApiError';
import { AuditService } from '../audit/audit.service';

/**
 * Controller class to handle all vehicle rate API endpoints
 */
export class RateController {
  /**
   * Creates a new vehicle rate.
   */
  static createRate = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const adminContext = { userId: req.user.id, username: req.user.username };
    const rate = await RateService.createRate(req.body, adminContext);

    // Persistent Audit Logging
    await AuditService.log({
      userId: req.user.id,
      action: 'Rate Creation',
      module: 'Rate',
      entityId: rate.id,
      ipAddress: req.ip,
      metadata: { vehicleType: rate.vehicleType, amount: rate.amount },
    });

    return res.status(HTTP_STATUS.CREATED).json({
      success: true,
      message: 'Vehicle rate created successfully',
      data: rate,
    });
  });

  /**
   * Retrieves all vehicle rates.
   */
  static getAllRates = catchAsync(async (req: Request, res: Response) => {
    const rates = await RateService.getAllRates();

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Vehicle rates retrieved successfully',
      data: rates,
    });
  });

  /**
   * Retrieves detail of a single rate.
   */
  static getRateById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const rate = await RateService.getRateById(id);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Vehicle rate details retrieved successfully',
      data: rate,
    });
  });

  /**
   * Updates an existing vehicle rate.
   */
  static updateRate = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const { id } = req.params;
    const adminContext = { userId: req.user.id, username: req.user.username };
    const rate = await RateService.updateRate(id, req.body, adminContext);

    // Persistent Audit Logging
    await AuditService.log({
      userId: req.user.id,
      action: 'Rate Update',
      module: 'Rate',
      entityId: id,
      ipAddress: req.ip,
      metadata: { vehicleType: rate.vehicleType, amount: rate.amount },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Vehicle rate updated successfully',
      data: rate,
    });
  });

  /**
   * Soft deletes (deactivates) a vehicle rate.
   */
  static deleteRate = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const { id } = req.params;
    const adminContext = { userId: req.user.id, username: req.user.username };
    await RateService.deleteRate(id, adminContext);

    // Persistent Audit Logging
    await AuditService.log({
      userId: req.user.id,
      action: 'Rate Changes', // action matches requested Rate Changes
      module: 'Rate',
      entityId: id,
      ipAddress: req.ip,
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Vehicle rate deactivated successfully.',
      data: {},
    });
  });
}
