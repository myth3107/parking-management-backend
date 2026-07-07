import { Router } from 'express';
import { Role } from '@prisma/client';
import { auth } from '../../middleware/auth.middleware';
import { role } from '../../middleware/role.middleware';
import { validate } from '../../middleware/validate.middleware';
import { ReportController } from './report.controller';
import {
  dailyReportSchema,
  monthlyReportSchema,
  dateRangeQuerySchema,
  dailyClosingQuerySchema,
} from './report.validation';

const reportRouter = Router();
const allowedRoles = [Role.SUPER_ADMIN, Role.ADMIN];

// Apply base authentication and authorization check
reportRouter.use(auth);
reportRouter.use(role(allowedRoles));

// General Report Endpoints
reportRouter.get('/daily', validate(dailyReportSchema), ReportController.getDailyReport);
reportRouter.get('/monthly', validate(monthlyReportSchema), ReportController.getMonthlyReport);
reportRouter.get('/operators', validate(dateRangeQuerySchema), ReportController.getOperatorReport);
reportRouter.get('/revenue-trend', validate(dateRangeQuerySchema), ReportController.getRevenueTrend);
reportRouter.get('/daily-closing', validate(dailyClosingQuerySchema), ReportController.getDailyClosing);
reportRouter.get('/analytics', validate(dateRangeQuerySchema), ReportController.getAdvancedAnalytics);

// CSV Export Endpoints
reportRouter.get('/export/csv/daily', validate(dailyReportSchema), ReportController.exportDailyCSV);
reportRouter.get('/export/csv/monthly', validate(monthlyReportSchema), ReportController.exportMonthlyCSV);
reportRouter.get('/export/csv/operators', validate(dateRangeQuerySchema), ReportController.exportOperatorsCSV);

// PDF Export Endpoints
reportRouter.get('/export/pdf/daily', validate(dailyReportSchema), ReportController.exportDailyPDF);
reportRouter.get('/export/pdf/monthly', validate(monthlyReportSchema), ReportController.exportMonthlyPDF);
reportRouter.get('/export/pdf/operators', validate(dateRangeQuerySchema), ReportController.exportOperatorsPDF);

export default reportRouter;
