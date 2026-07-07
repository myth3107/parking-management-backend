import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import { TicketController } from './ticket.controller';
import {
  ticketIdParamSchema,
  searchTicketSchema,
  queryTicketsSchema,
} from './ticket.validation';

const ticketRouter = Router();

const allowedRoles = [Role.SUPER_ADMIN, Role.ADMIN];

// Search tickets by vehicle number
// GET /api/v1/tickets/search?vehicleNumber=...
ticketRouter.get(
  '/search',
  auth,
  role(allowedRoles),
  validate(searchTicketSchema),
  TicketController.searchByVehicleNumber,
);

// Verify scanned ticket
// GET /api/v1/tickets/verify/:ticketId
ticketRouter.get(
  '/verify/:ticketId',
  auth,
  role(allowedRoles),
  validate(ticketIdParamSchema),
  TicketController.verifyTicket,
);

// Get single ticket details
// GET /api/v1/tickets/:ticketId
ticketRouter.get(
  '/:ticketId',
  auth,
  role(allowedRoles),
  validate(ticketIdParamSchema),
  TicketController.getTicketById,
);

// Get tickets list with filters
// GET /api/v1/tickets
ticketRouter.get(
  '/',
  auth,
  role(allowedRoles),
  validate(queryTicketsSchema),
  TicketController.getTickets,
);

export default ticketRouter;
