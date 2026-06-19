import { firestore } from '../config/firebase';
import { ApiError } from '../utils/ApiError';
import { HTTP_STATUS } from '../common/constants';
import { Timestamp, QueryDocumentSnapshot } from 'firebase-admin/firestore';

/**
 * Firestore Service Layer for Ticket Data Access
 */
export class FirestoreService {
  /**
   * Safe getter for the 'tickets' collection reference.
   */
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
   * Retrieves a single ticket document by its document ID.
   */
  static async getTicketById(ticketId: string) {
    const doc = await this.getCollection().doc(ticketId).get();
    if (!doc.exists) {
      return null;
    }
    return { id: doc.id, ...doc.data() };
  }

  /**
   * Retrieves tickets synchronized within a specific Date range.
   */
  static async getTicketsByDateRange(startDate: Date, endDate: Date) {
    const snapshot = await this.getCollection()
      .where('createdAt', '>=', Timestamp.fromDate(startDate))
      .where('createdAt', '<=', Timestamp.fromDate(endDate))
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc: QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Retrieves tickets created by a specific operator.
   */
  static async getTicketsByOperator(operatorId: string) {
    const snapshot = await this.getCollection()
      .where('operatorId', '==', operatorId)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc: QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Retrieves tickets matching a specific vehicle type.
   */
  static async getTicketsByVehicleType(vehicleType: string) {
    const snapshot = await this.getCollection()
      .where('vehicleType', '==', vehicleType)
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc: QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Retrieves the most recent tickets limited by a specific count.
   */
  static async getRecentTickets(limit: number) {
    const snapshot = await this.getCollection()
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: QueryDocumentSnapshot) => ({ id: doc.id, ...doc.data() }));
  }

  /**
   * Aggregates and counts the total number of ticket documents in Firestore.
   */
  static async countTickets() {
    const snapshot = await this.getCollection().count().get();
    return snapshot.data().count;
  }

  /**
   * Aggregates and counts tickets created by a specific operator.
   */
  static async countTicketsByOperator(operatorId: string) {
    const snapshot = await this.getCollection()
      .where('operatorId', '==', operatorId)
      .count()
      .get();
    return snapshot.data().count;
  }
}
