import { firestore } from '../../config/firebase';
import { Timestamp, QueryDocumentSnapshot } from 'firebase-admin/firestore';
import { StorageService } from '../../services/storage.service';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { logger } from '../../config/logger';

export interface TicketFilters {
  from?: string;
  to?: string;
  operatorId?: string;
  vehicleType?: string;
  paymentMode?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class TicketService {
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
   * Helper function to format ticket document and generate temporary signed URL for photo
   */
  static async formatTicket(docData: any) {
    let photoUrl = null;
    if (docData.photoStoragePath) {
      try {
        const exists = await StorageService.fileExists(docData.photoStoragePath);
        if (exists) {
          photoUrl = await StorageService.getSignedPhotoUrl(docData.photoStoragePath);
        }
      } catch (err: any) {
        logger.warn(`Failed to generate signed URL for path ${docData.photoStoragePath}: ${err.message}`, {
          context: 'TicketService.formatTicket',
        });
      }
    }

    let createdAt = null;
    if (docData.createdAt) {
      if (typeof docData.createdAt.toDate === 'function') {
        createdAt = docData.createdAt.toDate().toISOString();
      } else if (docData.createdAt instanceof Date) {
        createdAt = docData.createdAt.toISOString();
      } else {
        createdAt = new Date(docData.createdAt).toISOString();
      }
    }

    return {
      ticketId: docData.ticketId || docData.id,
      vehicleNumber: docData.vehicleNumber || '',
      vehicleType: docData.vehicleType || '',
      amountPaid: docData.amountPaid || 0,
      paymentMode: docData.paymentMode || '',
      operatorId: docData.operatorId || '',
      status: docData.status || 'ACTIVE',
      createdAt,
      photoUrl,
    };
  }

  /**
   * Retrieves details of a single ticket by its document ID.
   */
  static async getTicketById(ticketId: string) {
    const doc = await this.getCollection().doc(ticketId).get();
    if (!doc.exists) {
      return null;
    }
    return this.formatTicket({ id: doc.id, ...doc.data() });
  }

  /**
   * Searches for tickets matching a vehicle number (case-insensitive prefix match)
   */
  static async searchByVehicleNumber(vehicleNumber: string) {
    const term = vehicleNumber.trim().toUpperCase();
    
    // Firestore prefix matching strategy
    const snapshot = await this.getCollection()
      .where('vehicleNumber', '>=', term)
      .where('vehicleNumber', '<=', term + '\uf8ff')
      .get();

    const tickets = await Promise.all(
      snapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );

    return tickets;
  }

  /**
   * Retrieves tickets synced within a specific Date range.
   */
  static async getTicketsByDateRange(startDate: Date, endDate: Date) {
    const snapshot = await this.getCollection()
      .where('createdAt', '>=', Timestamp.fromDate(startDate))
      .where('createdAt', '<=', Timestamp.fromDate(endDate))
      .orderBy('createdAt', 'desc')
      .get();

    return Promise.all(
      snapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );
  }

  /**
   * Retrieves tickets created by a specific operator.
   */
  static async getTicketsByOperator(operatorId: string) {
    const snapshot = await this.getCollection()
      .where('operatorId', '==', operatorId)
      .orderBy('createdAt', 'desc')
      .get();

    return Promise.all(
      snapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );
  }

  /**
   * Retrieves tickets matching a specific vehicle type.
   */
  static async getTicketsByVehicleType(vehicleType: string) {
    const snapshot = await this.getCollection()
      .where('vehicleType', '==', vehicleType.toUpperCase())
      .orderBy('createdAt', 'desc')
      .get();

    return Promise.all(
      snapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );
  }

  /**
   * Retrieves tickets matching a specific payment mode.
   */
  static async getTicketsByPaymentMode(paymentMode: string) {
    const snapshot = await this.getCollection()
      .where('paymentMode', '==', paymentMode.toUpperCase())
      .orderBy('createdAt', 'desc')
      .get();

    return Promise.all(
      snapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );
  }

  /**
   * Retrieves today's tickets.
   */
  static async getTodayTickets() {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    return this.getTicketsByDateRange(startOfToday, endOfToday);
  }

  /**
   * Retrieves the most recent tickets limited by a specific count.
   */
  static async getRecentTickets(limit: number) {
    const snapshot = await this.getCollection()
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();

    return Promise.all(
      snapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );
  }

  /**
   * Verifies a scanned ticket by checking its presence and checking if status is ACTIVE
   */
  static async verifyTicket(ticketId: string) {
    const ticket = await this.getTicketById(ticketId);

    if (!ticket) {
      return {
        valid: false,
        message: 'Ticket not found.',
        ticket: null,
      };
    }

    if (ticket.status !== 'ACTIVE') {
      return {
        valid: false,
        message: `Ticket is invalid. Current status is ${ticket.status}.`,
        ticket,
      };
    }

    return {
      valid: true,
      message: 'Ticket is valid.',
      ticket,
    };
  }

  /**
   * Query Builder: Queries tickets with combinations of filters, pagination, and sorting.
   */
  static async queryTickets(filters: TicketFilters) {
    const {
      from,
      to,
      operatorId,
      vehicleType,
      paymentMode,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    let query: any = this.getCollection();

    // 1. Where filters
    if (operatorId) {
      query = query.where('operatorId', '==', operatorId);
    }
    if (vehicleType) {
      query = query.where('vehicleType', '==', vehicleType.toUpperCase());
    }
    if (paymentMode) {
      query = query.where('paymentMode', '==', paymentMode.toUpperCase());
    }

    // Date range filters
    const hasDateFilters = !!(from || to);
    if (from) {
      const fromDate = new Date(from);
      query = query.where('createdAt', '>=', Timestamp.fromDate(fromDate));
    }
    if (to) {
      const toDate = new Date(to);
      query = query.where('createdAt', '<=', Timestamp.fromDate(toDate));
    }

    // 2. Sorting
    // Firestore limitation: If range filter is used, first order by field must be the range field ('createdAt')
    const sortField = hasDateFilters ? 'createdAt' : sortBy;
    query = query.orderBy(sortField, sortOrder);

    // 3. Count matching documents using Firestore count() aggregation
    const countSnapshot = await query.count().get();
    const totalCount = countSnapshot.data().count;

    // 4. Pagination limit & offset
    const offset = (page - 1) * limit;
    const docsSnapshot = await query.offset(offset).limit(limit).get();

    const tickets = await Promise.all(
      docsSnapshot.docs.map((doc: QueryDocumentSnapshot) => this.formatTicket({ id: doc.id, ...doc.data() }))
    );

    const totalPages = Math.ceil(totalCount / limit);

    return {
      tickets,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
      },
    };
  }
}
