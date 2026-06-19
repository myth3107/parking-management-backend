import { Router } from 'express';
import { OperatorController } from './operator.controller';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { createOperatorSchema, updateOperatorSchema } from './operator.validation';
import { Role } from '@prisma/client';

const operatorRouter = Router();

// Secure all operator endpoints with authentication
operatorRouter.use(auth);

// Define authorization constraint: Only SUPER_ADMIN and ADMIN can manage operators
const adminRoles = [Role.SUPER_ADMIN, Role.ADMIN];

operatorRouter.post(
  '/',
  role(adminRoles),
  validate(createOperatorSchema),
  OperatorController.createOperator,
);

operatorRouter.get('/', role(adminRoles), OperatorController.getAllOperators);

operatorRouter.get('/:id', role(adminRoles), OperatorController.getOperatorById);

operatorRouter.patch(
  '/:id',
  role(adminRoles),
  validate(updateOperatorSchema),
  OperatorController.updateOperator,
);

operatorRouter.delete('/:id', role(adminRoles), OperatorController.deleteOperator);

export default operatorRouter;
