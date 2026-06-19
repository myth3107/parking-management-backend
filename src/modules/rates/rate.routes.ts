import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import { createRateSchema, updateRateSchema } from './rate.validation';
import { RateController } from './rate.controller';

const rateRouter = Router();

const adminRoles = [Role.SUPER_ADMIN, Role.ADMIN];
const allRoles = [Role.SUPER_ADMIN, Role.ADMIN, Role.OPERATOR];

// Create Vehicle Rate (SUPER_ADMIN, ADMIN)
rateRouter.post(
  '/',
  auth,
  role(adminRoles),
  validate(createRateSchema),
  RateController.createRate,
);

// Get All Rates (SUPER_ADMIN, ADMIN, OPERATOR)
rateRouter.get('/', auth, role(allRoles), RateController.getAllRates);

// Get Single Rate (SUPER_ADMIN, ADMIN, OPERATOR)
rateRouter.get('/:id', auth, role(allRoles), RateController.getRateById);

// Update Rate (SUPER_ADMIN, ADMIN)
rateRouter.patch(
  '/:id',
  auth,
  role(adminRoles),
  validate(updateRateSchema),
  RateController.updateRate,
);

// Soft Delete Rate (SUPER_ADMIN, ADMIN)
rateRouter.delete('/:id', auth, role(adminRoles), RateController.deleteRate);

export default rateRouter;
