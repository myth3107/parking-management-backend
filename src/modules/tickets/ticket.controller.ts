import { Request, Response } from 'express';
import { HTTP_STATUS } from '../../common/constants';
import { catchAsync } from '../../utils/catchAsync';
import { TicketService } from './ticket.service';
import { ApiError } from '../../utils/ApiError';
import { logger } from '../../config/logger';
import { AuditService } from '../audit/audit.service';

export class TicketController {
  /**
   * Retrieves detail of a single ticket by ID.
   */
  static getTicketById = catchAsync(async (req: Request, res: Response) => {
    const { ticketId } = req.params;

    const ticket = await TicketService.getTicketById(ticketId);

    if (!ticket) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Ticket not found.');
    }

    // Winston Audit Logging
    logger.info(`Ticket Viewed: ${ticketId} by User ${req.user?.username} (${req.user?.id})`, {
      context: 'TicketController.getTicketById',
      ticketId,
      userId: req.user?.id,
      username: req.user?.username,
    });

    // Database Audit Logging
    await AuditService.log({
      userId: req.user?.id,
      action: 'Ticket View',
      module: 'Ticket',
      entityId: ticketId,
      ipAddress: req.ip,
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Ticket details retrieved successfully',
      data: ticket,
    });
  });

  /**
   * Searches tickets by vehicle number.
   */
  static searchByVehicleNumber = catchAsync(async (req: Request, res: Response) => {
    const vehicleNumber = req.query.vehicleNumber as string;

    const tickets = await TicketService.searchByVehicleNumber(vehicleNumber);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: `Found ${tickets.length} tickets matching vehicle number`,
      data: tickets,
    });
  });

  /**
   * Verifies scanned ticket barcode or QR.
   */
  static verifyTicket = catchAsync(async (req: Request, res: Response) => {
    const { ticketId } = req.params;

    const result = await TicketService.verifyTicket(ticketId);

    // Winston Audit Logging
    logger.info(`Ticket Verified: ${ticketId} by User ${req.user?.username} (${req.user?.id}) - Valid: ${result.valid}`, {
      context: 'TicketController.verifyTicket',
      ticketId,
      userId: req.user?.id,
      username: req.user?.username,
      valid: result.valid,
    });

    // Database Audit Logging
    await AuditService.log({
      userId: req.user?.id,
      action: 'Ticket Verification',
      module: 'Ticket',
      entityId: ticketId,
      ipAddress: req.ip,
      metadata: { valid: result.valid },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: result.message,
      data: {
        valid: result.valid,
        ticket: result.ticket || {},
      },
    });
  });

  /**
   * Lists tickets based on filters (date range, operator, type, payment, pagination)
   */
  static getTickets = catchAsync(async (req: Request, res: Response) => {
    // Extracted query filters validated by validate middleware
    const filters = req.query;

    const result = await TicketService.queryTickets(filters);

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Tickets retrieved successfully',
      data: result,
    });
  });
}
