import { Router } from 'express';
import { sendResponse } from '../utils/sendResponse';
import { HTTP_STATUS } from '../common/constants';
import authRouter from '../modules/auth/auth.routes';
import operatorRouter from '../modules/operators/operator.routes';
import rateRouter from '../modules/rates/rate.routes';
import configRouter from '../modules/system-config/system-config.routes';
import ticketRouter from '../modules/tickets/ticket.routes';
import dashboardRouter from '../modules/dashboard/dashboard.routes';
import auditRouter from '../modules/audit/audit.routes';
import reportRouter from '../modules/reports/report.routes';
import { firestore, storageBucket } from '../config/firebase';
import { logger } from '../config/logger';

const router = Router();

// General server health check
router.get('/health', (req, res) => {
  sendResponse(res, {
    statusCode: HTTP_STATUS.OK,
    success: true,
    message: 'Parking Backend Running',
  });
});

// Firebase services health check
router.get('/health/firebase', async (req, res) => {
  let firestoreStatus = 'disconnected';
  let storageStatus = 'disconnected';
  let success = true;

  // Verify Firestore connection
  try {
    if (!firestore) {
      throw new Error('Firestore instance is undefined.');
    }
    // Perform a dry run query to check network/API status
    await firestore.collection('tickets').limit(1).get();
    firestoreStatus = 'connected';
  } catch (error: any) {
    success = false;
    firestoreStatus = 'disconnected';
    logger.error('Firebase Connection Error (Firestore):', {
      message: error.message,
      stack: error.stack,
      context: 'FirebaseHealthCheck',
    });
  }

  // Verify Storage connection
  try {
    if (!storageBucket) {
      throw new Error('Storage bucket instance is undefined.');
    }
    // Perform a dry run check on bucket existence to test network/API status
    const [exists] = await storageBucket.exists();
    if (exists) {
      storageStatus = 'connected';
    } else {
      throw new Error('Bucket does not exist on Firebase storage.');
    }
  } catch (error: any) {
    success = false;
    storageStatus = 'disconnected';
    logger.error('Firebase Connection Error (Storage):', {
      message: error.message,
      stack: error.stack,
      context: 'FirebaseHealthCheck',
    });
  }

  return res.status(HTTP_STATUS.OK).json({
    success,
    firestore: firestoreStatus,
    storage: storageStatus,
  });
});

// Route Mounts
router.use('/auth', authRouter);
router.use('/operators', operatorRouter);
router.use('/rates', rateRouter);
router.use('/system-config', configRouter);
router.use('/tickets', ticketRouter);
router.use('/dashboard', dashboardRouter);
router.use('/audit', auditRouter);
router.use('/reports', reportRouter);

export default router;
