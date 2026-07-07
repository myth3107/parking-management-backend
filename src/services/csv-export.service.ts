import { createObjectCsvWriter } from 'csv-writer';
import * as fs from 'fs';
import * as path from 'path';
import { ReportService } from '../modules/reports/report.service';
import { firestore } from '../config/firebase';
import { Timestamp, QueryDocumentSnapshot } from 'firebase-admin/firestore';

export class CsvExportService {
  /**
   * Helper to ensure target directory exists
   */
  private static ensureDirectory(filePath: string) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  /**
   * Helper to fetch tickets for a date range (same as in report service)
   */
  private static async getTicketsInRange(startDate: Date, endDate: Date): Promise<any[]> {
    if (!firestore) {
      throw new Error('Firestore is not initialized.');
    }
    const snapshot = await firestore.collection('tickets')
      .where('createdAt', '>=', Timestamp.fromDate(startDate))
      .where('createdAt', '<=', Timestamp.fromDate(endDate))
      .get();

    return snapshot.docs.map((doc: QueryDocumentSnapshot) => ({
      id: doc.id,
      ...doc.data(),
    }));
  }

  /**
   * Exports Daily Report to CSV
   */
  static async exportDailyReportCSV(dateStr: string, filePath: string): Promise<string> {
    this.ensureDirectory(filePath);

    const start = new Date(`${dateStr}T00:00:00.000`);
    const end = new Date(`${dateStr}T23:59:59.999`);
    const tickets = await this.getTicketsInRange(start, end);

    const csvWriter = createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'ticketId', title: 'TICKET ID' },
        { id: 'vehicleNumber', title: 'VEHICLE NUMBER' },
        { id: 'vehicleType', title: 'VEHICLE TYPE' },
        { id: 'amountPaid', title: 'AMOUNT PAID' },
        { id: 'paymentMode', title: 'PAYMENT MODE' },
        { id: 'operatorId', title: 'OPERATOR ID' },
        { id: 'status', title: 'STATUS' },
        { id: 'createdAt', title: 'CREATED AT' },
      ],
    });

    const records = tickets.map((t) => {
      let createdTimeStr = '';
      if (t.createdAt && typeof t.createdAt.toDate === 'function') {
        createdTimeStr = t.createdAt.toDate().toISOString();
      } else if (t.createdAt) {
        createdTimeStr = new Date(t.createdAt).toISOString();
      }
      return {
        ticketId: t.ticketId || '',
        vehicleNumber: t.vehicleNumber || '',
        vehicleType: t.vehicleType || '',
        amountPaid: t.amountPaid || 0,
        paymentMode: t.paymentMode || '',
        operatorId: t.operatorId || '',
        status: t.status || '',
        createdAt: createdTimeStr,
      };
    });

    await csvWriter.writeRecords(records);
    return filePath;
  }

  /**
   * Exports Monthly Report to CSV
   */
  static async exportMonthlyReportCSV(monthStr: string, yearStr: string, filePath: string): Promise<string> {
    this.ensureDirectory(filePath);

    const data = await ReportService.getMonthlyReportData(monthStr, yearStr);

    const csvWriter = createObjectCsvWriter({
      path: filePath,
      header: [
        { id: 'date', title: 'DATE' },
        { id: 'revenue', title: 'REVENUE' },
        { id: 'tickets', title: 'TICKETS COUNT' },
      ],
    });

    const records = data.dailyRevenue.map((d) => ({
      date: d.date,
      revenue: d.revenue,
      tickets: d.tickets,
    }));

    await csvWriter.writeRecords(records);
    return filePath;
  }

  /**
   * Exports Operator Report to CSV
   */
  static async exportOperatorReportCSV(startDateStr?: string, endDateStr?: string, filePath?: string): Promise<string> {
    const finalPath = filePath || path.join(__dirname, `../../tmp-export/operator_report_${Date.now()}.csv`);
    this.ensureDirectory(finalPath);

    const start = startDateStr ? new Date(startDateStr) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDateStr ? new Date(endDateStr) : new Date();

    const data = await ReportService.getOperatorReportData(start, end);

    const csvWriter = createObjectCsvWriter({
      path: finalPath,
      header: [
        { id: 'operatorId', title: 'OPERATOR ID' },
        { id: 'tickets', title: 'TOTAL TICKETS' },
        { id: 'revenue', title: 'TOTAL REVENUE' },
      ],
    });

    const records = data.map((item) => ({
      operatorId: item.operatorId,
      tickets: item.tickets,
      revenue: item.revenue,
    }));

    await csvWriter.writeRecords(records);
    return finalPath;
  }
}
