import { firestore } from '../../config/firebase';
import { Timestamp, QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { logger } from '../../config/logger';

export class DashboardService {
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
   * Helper to get start and end dates of today
   */
  private static getTodayRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start, end };
  }

  /**
   * Helper to get start and end dates of yesterday
   */
  private static getYesterdayRange() {
    const { start: todayStart } = this.getTodayRange();
    const start = new Date(todayStart);
    start.setDate(start.getDate() - 1);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  /**
   * Helper to get start of current month
   */
  private static getMonthlyRange() {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start, end };
  }

  /**
   * Fetches ticket documents in a specific date range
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
   * Calculates dashboard summary metrics for today
   */
  static async getDashboardSummary() {
    const { start, end } = this.getTodayRange();
    const tickets = await this.getTicketsInRange(start, end);

    let todayRevenue = 0;
    let cashRevenue = 0;
    let upiRevenue = 0;
    const operatorSet = new Set<string>();

    for (const ticket of tickets) {
      const amt = Number(ticket.amountPaid) || 0;
      todayRevenue += amt;

      const mode = (ticket.paymentMode || '').toUpperCase();
      if (mode === 'CASH') {
        cashRevenue += amt;
      } else if (mode === 'UPI') {
        upiRevenue += amt;
      }

      if (ticket.operatorId) {
        operatorSet.add(ticket.operatorId);
      }
    }

    return {
      todayRevenue,
      todayTickets: tickets.length,
      activeOperators: operatorSet.size,
      cashRevenue,
      upiRevenue,
    };
  }

  /**
   * Calculates total revenue for today
   */
  static async getTodayRevenue(): Promise<number> {
    const { start, end } = this.getTodayRange();
    const tickets = await this.getTicketsInRange(start, end);
    return tickets.reduce((sum, t) => sum + (Number(t.amountPaid) || 0), 0);
  }

  /**
   * Calculates total revenue for yesterday
   */
  static async getYesterdayRevenue(): Promise<number> {
    const { start, end } = this.getYesterdayRange();
    const tickets = await this.getTicketsInRange(start, end);
    return tickets.reduce((sum, t) => sum + (Number(t.amountPaid) || 0), 0);
  }

  /**
   * Calculates total revenue for current month
   */
  static async getMonthlyRevenue(): Promise<number> {
    const { start, end } = this.getMonthlyRange();
    const tickets = await this.getTicketsInRange(start, end);
    return tickets.reduce((sum, t) => sum + (Number(t.amountPaid) || 0), 0);
  }

  /**
   * Calculates total revenue by a custom date range
   */
  static async getRevenueByDateRange(startDate: Date, endDate: Date): Promise<number> {
    const tickets = await this.getTicketsInRange(startDate, endDate);
    return tickets.reduce((sum, t) => sum + (Number(t.amountPaid) || 0), 0);
  }

  /**
   * Calculates revenue breakdown by payment mode
   */
  static async getRevenueByPaymentMode(startDate: Date, endDate: Date) {
    const tickets = await this.getTicketsInRange(startDate, endDate);
    const result: Record<string, number> = {};

    for (const ticket of tickets) {
      const mode = (ticket.paymentMode || 'UNKNOWN').toUpperCase();
      const amt = Number(ticket.amountPaid) || 0;
      result[mode] = (result[mode] || 0) + amt;
    }

    return result;
  }

  /**
   * Calculates revenue breakdown by vehicle type
   */
  static async getRevenueByVehicleType(startDate: Date, endDate: Date) {
    const tickets = await this.getTicketsInRange(startDate, endDate);
    const result: Record<string, number> = {};

    for (const ticket of tickets) {
      const type = (ticket.vehicleType || 'UNKNOWN').toUpperCase();
      const amt = Number(ticket.amountPaid) || 0;
      result[type] = (result[type] || 0) + amt;
    }

    return result;
  }

  /**
   * Calculates revenue analytics metrics inside a date range
   */
  static async getRevenueAnalytics(startDate?: Date, endDate?: Date) {
    // If range is not specified, default to current month
    const range = (startDate && endDate) 
      ? { start: startDate, end: endDate } 
      : this.getMonthlyRange();

    const tickets = await this.getTicketsInRange(range.start, range.end);

    let totalRevenue = 0;
    let cashRevenue = 0;
    let upiRevenue = 0;
    let onlineRevenue = 0;

    for (const ticket of tickets) {
      const amt = Number(ticket.amountPaid) || 0;
      totalRevenue += amt;

      const mode = (ticket.paymentMode || '').toUpperCase();
      if (mode === 'CASH') {
        cashRevenue += amt;
      } else if (mode === 'UPI') {
        upiRevenue += amt;
      } else {
        // Any other mode is counted as online/other
        onlineRevenue += amt;
      }
    }

    return {
      totalRevenue,
      cashRevenue,
      upiRevenue,
      onlineRevenue,
    };
  }

  /**
   * Calculates counts for vehicle types
   */
  static async getVehicleDistribution(startDate?: Date, endDate?: Date) {
    // If range is not specified, default to last 30 days
    const end = endDate || new Date();
    const start = startDate || new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    const tickets = await this.getTicketsInRange(start, end);

    const counts: Record<string, number> = {
      BIKE: 0,
      CAR: 0,
      SUV: 0,
      BUS: 0,
      TRUCK: 0,
    };

    for (const ticket of tickets) {
      const type = (ticket.vehicleType || '').toUpperCase();
      if (type in counts) {
        counts[type]++;
      } else if (type) {
        counts[type] = (counts[type] || 0) + 1;
      }
    }

    return counts;
  }

  /**
   * Calculates count of specific vehicle type
   */
  static async getVehicleCountByType(type: string, startDate?: Date, endDate?: Date): Promise<number> {
    const distribution = await this.getVehicleDistribution(startDate, endDate);
    return distribution[type.toUpperCase()] || 0;
  }

  /**
   * Calculates operator performance statistics
   */
  static async getOperatorPerformance(startDate?: Date, endDate?: Date) {
    // If range is not specified, default to last 30 days
    const end = endDate || new Date();
    const start = startDate || new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);

    const tickets = await this.getTicketsInRange(start, end);

    const operatorStatsMap: Record<string, { operatorId: string; tickets: number; revenue: number }> = {};

    for (const ticket of tickets) {
      const opId = ticket.operatorId || 'UNKNOWN';
      const amt = Number(ticket.amountPaid) || 0;

      if (!operatorStatsMap[opId]) {
        operatorStatsMap[opId] = {
          operatorId: opId,
          tickets: 0,
          revenue: 0,
        };
      }

      operatorStatsMap[opId].tickets++;
      operatorStatsMap[opId].revenue += amt;
    }

    // Convert map to list and sort by revenue descending
    const operatorStatsList = Object.values(operatorStatsMap).sort((a, b) => b.revenue - a.revenue);

    return operatorStatsList;
  }
}
