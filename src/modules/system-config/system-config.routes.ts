import { Router } from 'express';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { Role } from '@prisma/client';
import { createConfigSchema, updateConfigSchema } from './system-config.validation';
import { SystemConfigController } from './system-config.controller';

const configRouter = Router();

// Enforce authentication and SUPER_ADMIN constraint across all endpoints in this router
configRouter.use(auth);
configRouter.use(role([Role.SUPER_ADMIN]));

// Create Config Entry
configRouter.post('/', validate(createConfigSchema), SystemConfigController.createConfig);

// Retrieve All Config Entries
configRouter.get('/', SystemConfigController.getAllConfigs);

// Update Config Entry
configRouter.patch('/:id', validate(updateConfigSchema), SystemConfigController.updateConfig);

// Delete Config Entry
configRouter.delete('/:id', SystemConfigController.deleteConfig);

export default configRouter;
