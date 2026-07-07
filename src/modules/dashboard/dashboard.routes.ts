import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import { DashboardController } from './dashboard.controller';
import { dashboardQuerySchema } from './dashboard.validation';

const dashboardRouter = Router();

const allowedRoles = [Role.SUPER_ADMIN, Role.ADMIN];

// Dashboard summary
// GET /api/v1/dashboard/summary
dashboardRouter.get(
  '/summary',
  auth,
  role(allowedRoles),
  DashboardController.getDashboardSummary,
);

// Revenue analytics
// GET /api/v1/dashboard/revenue
dashboardRouter.get(
  '/revenue',
  auth,
  role(allowedRoles),
  validate(dashboardQuerySchema),
  DashboardController.getRevenueAnalytics,
);

// Vehicle analytics
// GET /api/v1/dashboard/vehicles
dashboardRouter.get(
  '/vehicles',
  auth,
  role(allowedRoles),
  validate(dashboardQuerySchema),
  DashboardController.getVehicleAnalytics,
);

// Operator performance analytics
// GET /api/v1/dashboard/operators
dashboardRouter.get(
  '/operators',
  auth,
  role(allowedRoles),
  validate(dashboardQuerySchema),
  DashboardController.getOperatorAnalytics,
);

export default dashboardRouter;
