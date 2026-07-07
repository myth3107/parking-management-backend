import { Request, Response } from 'express';
import * as path from 'path';
import * as fs from 'fs';
import { HTTP_STATUS } from '../../common/constants';
import { catchAsync } from '../../utils/catchAsync';
import { ReportService } from './report.service';
import { CsvExportService } from '../../services/csv-export.service';
import { PdfExportService } from '../../services/pdf-export.service';
import { AuditService } from '../audit/audit.service';
import { ApiError } from '../../utils/ApiError';

export class ReportController {
  private static getTempPath(extension: string): string {
    const dir = path.join(process.cwd(), 'tmp-export');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return path.join(dir, `report_${Date.now()}_${Math.floor(Math.random() * 1000)}.${extension}`);
  }

  /**
   * GET /api/v1/reports/daily
   */
  static getDailyReport = catchAsync(async (req: Request, res: Response) => {
    const { date } = req.query as { date: string };
    const reportData = await ReportService.getDailyReportData(date);

    await AuditService.log({
      userId: req.user?.id,
      action: 'Report Generation',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Daily', date },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Daily report retrieved successfully',
      data: reportData,
    });
  });

  /**
   * GET /api/v1/reports/monthly
   */
  static getMonthlyReport = catchAsync(async (req: Request, res: Response) => {
    const { month, year } = req.query as { month: string; year: string };
    const reportData = await ReportService.getMonthlyReportData(month, year);

    await AuditService.log({
      userId: req.user?.id,
      action: 'Report Generation',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Monthly', month, year },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Monthly report retrieved successfully',
      data: reportData,
    });
  });

  /**
   * GET /api/v1/reports/operators
   */
  static getOperatorReport = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query as { from?: string; to?: string };
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(to) : undefined;

    const reportData = await ReportService.getOperatorReportData(start, end);

    await AuditService.log({
      userId: req.user?.id,
      action: 'Report Generation',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'OperatorPerformance', from, to },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Operator report retrieved successfully',
      data: reportData,
    });
  });

  /**
   * GET /api/v1/reports/revenue-trend
   */
  static getRevenueTrend = catchAsync(async (req: Request, res: Response) => {
    const type = (req.query.type as string || 'daily').toLowerCase();
    let trend: any[] = [];

    if (type === 'daily') {
      trend = await ReportService.getDailyRevenueTrend(14);
    } else if (type === 'weekly') {
      trend = await ReportService.getWeeklyRevenueTrend(8);
    } else if (type === 'monthly') {
      trend = await ReportService.getMonthlyRevenueTrend(6);
    } else {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid trend type. Allowed types: daily, weekly, monthly');
    }

    await AuditService.log({
      userId: req.user?.id,
      action: 'Report Generation',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'RevenueTrend', trendType: type },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: `${type.toUpperCase()} revenue trend retrieved successfully`,
      data: { trend },
    });
  });

  /**
   * GET /api/v1/reports/daily-closing
   */
  static getDailyClosing = catchAsync(async (req: Request, res: Response) => {
    const dateStr = req.query.date as string | undefined;
    const reportData = await ReportService.getDailyClosingReport(dateStr);

    await AuditService.log({
      userId: req.user?.id,
      action: 'Report Generation',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'DailyClosing', date: reportData.date },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Daily closing report retrieved successfully',
      data: reportData,
    });
  });

  /**
   * GET /api/v1/reports/analytics
   */
  static getAdvancedAnalytics = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query as { from?: string; to?: string };
    const start = from ? new Date(from) : undefined;
    const end = to ? new Date(to) : undefined;

    const analyticsData = await ReportService.getAdvancedAnalytics(start, end);

    await AuditService.log({
      userId: req.user?.id,
      action: 'Report Generation',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'AdvancedAnalytics', from, to },
    });

    return res.status(HTTP_STATUS.OK).json({
      success: true,
      message: 'Advanced analytics report retrieved successfully',
      data: analyticsData,
    });
  });

  // ==========================================
  // CSV EXPORT APIS
  // ==========================================

  /**
   * GET /api/v1/reports/export/csv/daily
   */
  static exportDailyCSV = catchAsync(async (req: Request, res: Response) => {
    const { date } = req.query as { date: string };
    const tempPath = ReportController.getTempPath('csv');

    await CsvExportService.exportDailyReportCSV(date, tempPath);

    await AuditService.log({
      userId: req.user?.id,
      action: 'CSV Export',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Daily', date },
    });

    res.download(tempPath, `daily_report_${date}.csv`, (err) => {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    });
  });

  /**
   * GET /api/v1/reports/export/csv/monthly
   */
  static exportMonthlyCSV = catchAsync(async (req: Request, res: Response) => {
    const { month, year } = req.query as { month: string; year: string };
    const tempPath = ReportController.getTempPath('csv');

    await CsvExportService.exportMonthlyReportCSV(month, year, tempPath);

    await AuditService.log({
      userId: req.user?.id,
      action: 'CSV Export',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Monthly', month, year },
    });

    res.download(tempPath, `monthly_report_${year}_${month}.csv`, (err) => {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    });
  });

  /**
   * GET /api/v1/reports/export/csv/operators
   */
  static exportOperatorsCSV = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query as { from?: string; to?: string };
    const tempPath = ReportController.getTempPath('csv');

    await CsvExportService.exportOperatorReportCSV(from, to, tempPath);

    await AuditService.log({
      userId: req.user?.id,
      action: 'CSV Export',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Operators', from, to },
    });

    res.download(tempPath, 'operators_report.csv', (err) => {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    });
  });

  // ==========================================
  // PDF EXPORT APIS
  // ==========================================

  /**
   * GET /api/v1/reports/export/pdf/daily
   */
  static exportDailyPDF = catchAsync(async (req: Request, res: Response) => {
    const { date } = req.query as { date: string };
    const tempPath = ReportController.getTempPath('pdf');
    const generatedBy = req.user?.name || req.user?.username || 'Admin';

    await PdfExportService.generateDailyReportPDF(date, generatedBy, tempPath);

    await AuditService.log({
      userId: req.user?.id,
      action: 'PDF Export',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Daily', date },
    });

    res.download(tempPath, `daily_report_${date}.pdf`, (err) => {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    });
  });

  /**
   * GET /api/v1/reports/export/pdf/monthly
   */
  static exportMonthlyPDF = catchAsync(async (req: Request, res: Response) => {
    const { month, year } = req.query as { month: string; year: string };
    const tempPath = ReportController.getTempPath('pdf');
    const generatedBy = req.user?.name || req.user?.username || 'Admin';

    await PdfExportService.generateMonthlyReportPDF(month, year, generatedBy, tempPath);

    await AuditService.log({
      userId: req.user?.id,
      action: 'PDF Export',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Monthly', month, year },
    });

    res.download(tempPath, `monthly_report_${year}_${month}.pdf`, (err) => {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    });
  });

  /**
   * GET /api/v1/reports/export/pdf/operators
   */
  static exportOperatorsPDF = catchAsync(async (req: Request, res: Response) => {
    const { from, to } = req.query as { from?: string; to?: string };
    const tempPath = ReportController.getTempPath('pdf');
    const generatedBy = req.user?.name || req.user?.username || 'Admin';

    // Set default dates if not provided
    const startStr = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endStr = to || new Date().toISOString().split('T')[0];

    await PdfExportService.generateOperatorReportPDF(startStr, endStr, generatedBy, tempPath);

    await AuditService.log({
      userId: req.user?.id,
      action: 'PDF Export',
      module: 'Reports',
      ipAddress: req.ip,
      metadata: { reportType: 'Operators', from: startStr, to: endStr },
    });

    res.download(tempPath, 'operators_report.pdf', (err) => {
      if (fs.existsSync(tempPath)) {
        fs.unlinkSync(tempPath);
      }
    });
  });
}
