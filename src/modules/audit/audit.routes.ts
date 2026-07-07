import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import { AuditController } from './audit.controller';
import { queryAuditLogsSchema } from './audit.validation';

const auditRouter = Router();

const allowedRoles = [Role.SUPER_ADMIN, Role.ADMIN];

// Retrieve paginated audit logs
// GET /api/v1/audit
auditRouter.get(
  '/',
  auth,
  role(allowedRoles),
  validate(queryAuditLogsSchema),
  AuditController.getAuditLogs,
);

export default auditRouter;
