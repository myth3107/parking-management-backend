import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../common/constants';
import { catchAsync } from '../../utils/catchAsync';
import { DashboardService } from './dashboard.service';
import { logger } from '../../config/logger';
import { AuditService } from '../audit/audit.service';

export class DashboardController {
  /**
   * Retrieves today's summary metrics
   */
  static getDashboardSummary = catchAsync(async (req: Request, res: Response) => {
    const summary = await DashboardService.getDashboardSummary();

    // Winston Audit Logging
    logger.info(`Dashboard Accessed by User ${req.user?.username} (${req.user?.id})`, {
      context: 'DashboardController.getDashboardSummary',
      userId: req.user?.id,
      username: req.user?.username,
    });

    // Database Audit Logging
    await AuditService.log({
      userId: req.user?.id,
      action: 'Dashboard Access',
      module: 'Dashboard',
      ipAddress: req.ip,
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Dashboard summary retrieved successfully',
      data: summary,
    });
  });

  /**
   * Retrieves revenue analytics based on from and to dates
   */
  static getRevenueAnalytics = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query;

    const startDate = from ? new Date(from as string) : undefined;
    const endDate = to ? new Date(to as string) : undefined;

    const revenue = await DashboardService.getRevenueAnalytics(startDate, endDate);

    // Audit Logging
    logger.info(`Revenue Analytics Viewed by User ${req.user?.username} (${req.user?.id})`, {
      context: 'DashboardController.getRevenueAnalytics',
      userId: req.user?.id,
      username: req.user?.username,
      query: { from, to },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Revenue analytics retrieved successfully',
      data: revenue,
    });
  });

  /**
   * Retrieves vehicle distribution counts
   */
  static getVehicleAnalytics = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query;

    const startDate = from ? new Date(from as string) : undefined;
    const endDate = to ? new Date(to as string) : undefined;

    const vehicles = await DashboardService.getVehicleDistribution(startDate, endDate);

    // Audit Logging
    logger.info(`Vehicle Analytics Accessed by User ${req.user?.username} (${req.user?.id})`, {
      context: 'DashboardController.getVehicleAnalytics',
      userId: req.user?.id,
      username: req.user?.username,
      query: { from, to },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Vehicle analytics retrieved successfully',
      data: vehicles,
    });
  });

  /**
   * Retrieves operator performance metrics
   */
  static getOperatorAnalytics = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query;

    const startDate = from ? new Date(from as string) : undefined;
    const endDate = to ? new Date(to as string) : undefined;

    const operators = await DashboardService.getOperatorPerformance(startDate, endDate);

    // Audit Logging
    logger.info(`Operator Analytics Accessed by User ${req.user?.username} (${req.user?.id})`, {
      context: 'DashboardController.getOperatorAnalytics',
      userId: req.user?.id,
      username: req.user?.username,
      query: { from, to },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Operator analytics retrieved successfully',
      data: operators,
    });
  });
}
