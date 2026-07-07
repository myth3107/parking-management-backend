import { firestore } from '../../config/firebase';
import { Timestamp, QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { logger } from '../../config/logger';

export class ReportService {
  private static getCollection() {
    if (!firestore) {
      throw new ApiError(
        HTTP_STATUS.INTERNAL_SERVER_ERROR,
        'Firestore is not initialized. Check Firebase Admin SDK configurations.',
      );
    }
    return firestore.collection('tickets');
  }

  /**
   * Retrieves ticket documents in a specific date range
   */
  private static async getTicketsInRange(startDate: Date, endDate: Date): Promise<any[]> {
    const snapshot = await this.getCollection()
      .where('createdAt', '>=', Timestamp.fromDate(startDate))
      .where('createdAt', '<=', Timestamp.fromDate(endDate))
      .get();

    return snapshot.docs.map((doc: QueryDocumentSnapshot) => ({
      id: doc.id,
      ...doc.data(),
    }));
  }

  /**
   * Daily Report API Data Calculation
   */
  static async getDailyReportData(dateStr: string) {
    const start = new Date(`${dateStr}T00:00:00.000`);
    const end = new Date(`${dateStr}T23:59:59.999`);

    const tickets = await this.getTicketsInRange(start, end);

    let totalRevenue = 0;
    let cashRevenue = 0;
    let upiRevenue = 0;

    const vehicleBreakdown: Record<string, number> = {
      BIKE: 0,
      CAR: 0,
      SUV: 0,
      BUS: 0,
      TRUCK: 0,
    };

    const operatorMap: Record<string, { operatorId: string; tickets: number; revenue: number }> = {};

    for (const ticket of tickets) {
      const amt = Number(ticket.amountPaid) || 0;
      totalRevenue += amt;

      const mode = (ticket.paymentMode || '').toUpperCase();
      if (mode === 'CASH') {
        cashRevenue += amt;
      } else if (mode === 'UPI') {
        upiRevenue += amt;
      }

      const type = (ticket.vehicleType || '').toUpperCase();
      if (type in vehicleBreakdown) {
        vehicleBreakdown[type]++;
      } else if (type) {
        vehicleBreakdown[type] = (vehicleBreakdown[type] || 0) + 1;
      }

      const opId = ticket.operatorId || 'UNKNOWN';
      if (!operatorMap[opId]) {
        operatorMap[opId] = { operatorId: opId, tickets: 0, revenue: 0 };
      }
      operatorMap[opId].tickets++;
      operatorMap[opId].revenue += amt;
    }

    const operatorBreakdown = Object.values(operatorMap).sort((a, b) => b.revenue - a.revenue);

    return {
      date: dateStr,
      totalTickets: tickets.length,
      totalRevenue,
      cashRevenue,
      upiRevenue,
      vehicleBreakdown,
      operatorBreakdown,
    };
  }

  /**
   * Monthly Report API Data Calculation
   */
  static async getMonthlyReportData(monthStr: string, yearStr: string) {
    const year = parseInt(yearStr);
    const month = parseInt(monthStr) - 1; // 0-indexed month

    const start = new Date(year, month, 1, 0, 0, 0, 0);
    const end = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const tickets = await this.getTicketsInRange(start, end);

    let totalRevenue = 0;

    const dailyMap: Record<string, { date: string; revenue: number; tickets: number }> = {};

    // Pre-populate days in month
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const dayStr = d.toString().padStart(2, '0');
      const dateKey = `${yearStr}-${monthStr}-${dayStr}`;
      dailyMap[dateKey] = { date: dateKey, revenue: 0, tickets: 0 };
    }

    for (const ticket of tickets) {
      const amt = Number(ticket.amountPaid) || 0;
      totalRevenue += amt;

      let createdAt: Date;
      if (ticket.createdAt && typeof ticket.createdAt.toDate === 'function') {
        createdAt = ticket.createdAt.toDate();
      } else {
        createdAt = new Date(ticket.createdAt);
      }

      const localDateStr = createdAt.toISOString().split('T')[0]; // YYYY-MM-DD
      if (dailyMap[localDateStr]) {
        dailyMap[localDateStr].revenue += amt;
        dailyMap[localDateStr].tickets++;
      }
    }

    const dailyRevenue = Object.values(dailyMap).sort((a, b) => a.date.localeCompare(b.date));

    return {
      month: monthStr,
      year: yearStr,
      totalRevenue,
      totalTickets: tickets.length,
      dailyRevenue,
    };
  }

  /**
   * Operator Performance Report
   */
  static async getOperatorReportData(startDate?: Date, endDate?: Date) {
    const end = endDate || new Date();
    const start = startDate || new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    const tickets = await this.getTicketsInRange(start, end);

    const operatorMap: Record<string, { operatorId: string; tickets: number; revenue: number }> = {};

    for (const ticket of tickets) {
      const opId = ticket.operatorId || 'UNKNOWN';
      const amt = Number(ticket.amountPaid) || 0;

      if (!operatorMap[opId]) {
        operatorMap[opId] = { operatorId: opId, tickets: 0, revenue: 0 };
      }
      operatorMap[opId].tickets++;
      operatorMap[opId].revenue += amt;
    }

    return Object.values(operatorMap).sort((a, b) => b.revenue - a.revenue);
  }

  /**
   * Daily Revenue Trend (past 14 days)
   */
  static async getDailyRevenueTrend(days = 14) {
    const end = new Date();
    const start = new Date(end.getTime() - days * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);

    const tickets = await this.getTicketsInRange(start, end);

    const trendMap: Record<string, number> = {};
    for (let i = 0; i < days; i++) {
      const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
      const dateKey = d.toISOString().split('T')[0];
      trendMap[dateKey] = 0;
    }

    for (const ticket of tickets) {
      let createdAt: Date;
      if (ticket.createdAt && typeof ticket.createdAt.toDate === 'function') {
        createdAt = ticket.createdAt.toDate();
      } else {
        createdAt = new Date(ticket.createdAt);
      }
      const dateKey = createdAt.toISOString().split('T')[0];
      if (dateKey in trendMap) {
        trendMap[dateKey] += Number(ticket.amountPaid) || 0;
      }
    }

    return Object.keys(trendMap).sort().map(date => ({
      label: date,
      revenue: trendMap[date],
    }));
  }

  /**
   * Weekly Revenue Trend (past 8 weeks)
   */
  static async getWeeklyRevenueTrend(weeks = 8) {
    const end = new Date();
    const start = new Date(end.getTime() - weeks * 7 * 24 * 60 * 60 * 1000);
    start.setHours(0, 0, 0, 0);

    const tickets = await this.getTicketsInRange(start, end);

    const trendMap: Record<string, number> = {};
    for (let i = 0; i < weeks; i++) {
      const d = new Date(start.getTime() + i * 7 * 24 * 60 * 60 * 1000);
      // Week format label: e.g. "Week of YYYY-MM-DD"
      const dateKey = `Week of ${d.toISOString().split('T')[0]}`;
      trendMap[dateKey] = 0;
    }

    const weekKeys = Object.keys(trendMap).sort();

    for (const ticket of tickets) {
      let createdAt: Date;
      if (ticket.createdAt && typeof ticket.createdAt.toDate === 'function') {
        createdAt = ticket.createdAt.toDate();
      } else {
        createdAt = new Date(ticket.createdAt);
      }

      // Find which week block this ticket belongs to
      const diffMs = createdAt.getTime() - start.getTime();
      const weekIdx = Math.floor(diffMs / (7 * 24 * 60 * 60 * 1000));
      if (weekIdx >= 0 && weekIdx < weeks) {
        const key = weekKeys[weekIdx];
        trendMap[key] += Number(ticket.amountPaid) || 0;
      }
    }

    return weekKeys.map(key => ({
      label: key,
      revenue: trendMap[key],
    }));
  }

  /**
   * Monthly Revenue Trend (past 6 months)
   */
  static async getMonthlyRevenueTrend(monthsCount = 6) {
    const end = new Date();
    const start = new Date(end.getFullYear(), end.getMonth() - monthsCount + 1, 1, 0, 0, 0, 0);

    const tickets = await this.getTicketsInRange(start, end);

    const trendMap: Record<string, number> = {};
    for (let i = 0; i < monthsCount; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const monthStr = (d.getMonth() + 1).toString().padStart(2, '0');
      const dateKey = `${d.getFullYear()}-${monthStr}`;
      trendMap[dateKey] = 0;
    }

    for (const ticket of tickets) {
      let createdAt: Date;
      if (ticket.createdAt && typeof ticket.createdAt.toDate === 'function') {
        createdAt = ticket.createdAt.toDate();
      } else {
        createdAt = new Date(ticket.createdAt);
      }
      const monthStr = (createdAt.getMonth() + 1).toString().padStart(2, '0');
      const dateKey = `${createdAt.getFullYear()}-${monthStr}`;
      if (dateKey in trendMap) {
        trendMap[dateKey] += Number(ticket.amountPaid) || 0;
      }
    }

    return Object.keys(trendMap).sort().map(month => ({
      label: month,
      revenue: trendMap[month],
    }));
  }

  /**
   * Daily Closing Report
   */
  static async getDailyClosingReport(dateStr?: string) {
    const targetDateStr = dateStr || new Date().toISOString().split('T')[0];

    const start = new Date(`${targetDateStr}T00:00:00.000`);
    const end = new Date(`${targetDateStr}T23:59:59.999`);

    const tickets = await this.getTicketsInRange(start, end);

    let cashRevenue = 0;
    let upiRevenue = 0;
    let onlineRevenue = 0;
    let totalRevenue = 0;

    for (const ticket of tickets) {
      const amt = Number(ticket.amountPaid) || 0;
      totalRevenue += amt;

      const mode = (ticket.paymentMode || '').toUpperCase();
      if (mode === 'CASH') {
        cashRevenue += amt;
      } else if (mode === 'UPI') {
        upiRevenue += amt;
      } else {
        onlineRevenue += amt;
      }
    }

    return {
      date: targetDateStr,
      cashRevenue,
      upiRevenue,
      onlineRevenue,
      totalRevenue,
      totalTickets: tickets.length,
    };
  }

  /**
   * Advanced Analytics Report
   */
  static async getAdvancedAnalytics(startDate?: Date, endDate?: Date) {
    const end = endDate || new Date();
    const start = startDate || new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days default

    const tickets = await this.getTicketsInRange(start, end);

    if (tickets.length === 0) {
      return {
        topRevenueDay: null,
        topOperator: null,
        mostUsedPaymentMode: null,
        mostCommonVehicleType: null,
        peakHours: [],
      };
    }

    // 1. Top Revenue Day
    const dayRevenueMap: Record<string, number> = {};
    // 2. Top Performing Operator
    const opRevenueMap: Record<string, number> = {};
    // 3. Most Used Payment Mode
    const paymentModeMap: Record<string, number> = {};
    // 4. Most Common Vehicle Type
    const vehicleTypeMap: Record<string, number> = {};
    // 5. Peak Hour Analysis (Grouped by hour of day 0-23)
    const hourMap: Record<number, number> = {};
    for (let h = 0; h < 24; h++) hourMap[h] = 0;

    for (const ticket of tickets) {
      const amt = Number(ticket.amountPaid) || 0;

      let createdAt: Date;
      if (ticket.createdAt && typeof ticket.createdAt.toDate === 'function') {
        createdAt = ticket.createdAt.toDate();
      } else {
        createdAt = new Date(ticket.createdAt);
      }

      // Group by Day
      const dateKey = createdAt.toISOString().split('T')[0];
      dayRevenueMap[dateKey] = (dayRevenueMap[dateKey] || 0) + amt;

      // Group by Operator
      const opId = ticket.operatorId || 'UNKNOWN';
      opRevenueMap[opId] = (opRevenueMap[opId] || 0) + amt;

      // Group by Payment Mode
      const mode = (ticket.paymentMode || 'UNKNOWN').toUpperCase();
      paymentModeMap[mode] = (paymentModeMap[mode] || 0) + 1;

      // Group by Vehicle Type
      const type = (ticket.vehicleType || 'UNKNOWN').toUpperCase();
      vehicleTypeMap[type] = (vehicleTypeMap[type] || 0) + 1;

      // Group by Hour
      const hour = createdAt.getHours();
      hourMap[hour]++;
    }

    // Calculations
    const topRevenueDay = this.getTopKeyFromMap(dayRevenueMap);
    const topOperatorId = this.getTopKeyFromMap(opRevenueMap);
    const mostUsedPaymentMode = this.getTopKeyFromMap(paymentModeMap);
    const mostCommonVehicleType = this.getTopKeyFromMap(vehicleTypeMap);

    // Peak Hour Formatting (returns sorted array of hours and count)
    const peakHours = Object.keys(hourMap)
      .map(h => ({ hour: parseInt(h), tickets: hourMap[parseInt(h)] }))
      .sort((a, b) => b.tickets - a.tickets)
      .slice(0, 5); // top 5 peak hours

    return {
      topRevenueDay: topRevenueDay ? { date: topRevenueDay, revenue: dayRevenueMap[topRevenueDay] } : null,
      topOperator: topOperatorId ? { operatorId: topOperatorId, revenue: opRevenueMap[topOperatorId] } : null,
      mostUsedPaymentMode: mostUsedPaymentMode ? { mode: mostUsedPaymentMode, count: paymentModeMap[mostUsedPaymentMode] } : null,
      mostCommonVehicleType: mostCommonVehicleType ? { type: mostCommonVehicleType, count: vehicleTypeMap[mostCommonVehicleType] } : null,
      peakHours,
    };
  }

  private static getTopKeyFromMap(map: Record<string, number>): string | null {
    let topKey: string | null = null;
    let maxVal = -1;
    for (const [key, val] of Object.entries(map)) {
      if (val > maxVal) {
        maxVal = val;
        topKey = key;
      }
    }
    return topKey;
  }
}
