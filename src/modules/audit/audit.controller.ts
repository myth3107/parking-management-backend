import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../common/constants';
import { catchAsync } from '../../utils/catchAsync';
import { AuditService } from './audit.service';

export class AuditController {
  /**
   * Retrieves paginated audit logs based on filters.
   */
  static getAuditLogs = catchAsync(async (req: Request, res: Response) => {
    const filters = req.query;
    const result = await AuditService.getAuditLogs(filters);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Audit logs retrieved successfully',
      data: result,
    });
  });
}
