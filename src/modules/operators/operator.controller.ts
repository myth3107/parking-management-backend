import { Request, Response } from 'express';
import { OperatorService } from './operator.service';
import { catchAsync } from '../../utils/catchAsync';
import { sendResponse } from '../../utils/sendResponse';
import { HTTP_STATUS } from '../../common/constants';
import { ApiError } from '../../utils/ApiError';
import { AuditService } from '../audit/audit.service';

/**
 * Controller class managing Operator HTTP endpoints
 */
export class OperatorController {
  /**
   * Registers a new operator.
   */
  static createOperator = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const newOperator = await OperatorService.createOperator(req.body, req.user);

    // Persistent Audit Logging
    await AuditService.log({
      userId: req.user.id,
      action: 'Operator Creation',
      module: 'Operator',
      entityId: newOperator.id,
      ipAddress: req.ip,
      metadata: { username: newOperator.username },
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.CREATED,
      success: true,
      message: 'Operator created successfully',
      data: newOperator,
    });
  });

  /**
   * Returns a complete list of operators.
   */
  static getAllOperators = catchAsync(async (req: Request, res: Response) => {
    const operators = await OperatorService.getAllOperators();

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: 'Operators list retrieved successfully',
      data: operators,
    });
  });

  /**
   * Returns details for a specific operator.
   */
  static getOperatorById = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const operator = await OperatorService.getOperatorById(id);

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: 'Operator details retrieved successfully',
      data: operator,
    });
  });

  /**
   * Updates an existing operator's profile.
   */
  static updateOperator = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const { id } = req.params;
    const updatedOperator = await OperatorService.updateOperator(id, req.body, req.user);

    // Persistent Audit Logging
    await AuditService.log({
      userId: req.user.id,
      action: 'Operator Update',
      module: 'Operator',
      entityId: id,
      ipAddress: req.ip,
      metadata: { username: updatedOperator.username },
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: 'Operator updated successfully',
      data: updatedOperator,
    });
  });

  /**
   * Performs soft deletion of an operator.
   */
  static deleteOperator = catchAsync(async (req: Request, res: Response) => {
    if (!req.user) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication is required.');
    }
    const { id } = req.params;
    const result = await OperatorService.deleteOperator(id, req.user);

    // Persistent Audit Logging
    await AuditService.log({
      userId: req.user.id,
      action: 'Operator Deactivation',
      module: 'Operator',
      entityId: id,
      ipAddress: req.ip,
    });

    sendResponse(res, {
      statusCode: HTTP_STATUS.OK,
      success: true,
      message: result.message,
    });
  });
}
