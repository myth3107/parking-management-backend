import { initializeApp, cert, getApps, getApp } from 'firebase-admin/app';
import { getFirestore, Firestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import { env } from './env';
import { logger } from './logger';

let firestoreInstance: Firestore;
let storageBucketInstance: any;

try {
  // Replace escaped newline characters from environment string
  const privateKey = env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n');

  const app = getApps().length === 0
    ? initializeApp({
        credential: cert({
          projectId: env.FIREBASE_PROJECT_ID,
          clientEmail: env.FIREBASE_CLIENT_EMAIL,
          privateKey,
        }),
        storageBucket: env.FIREBASE_STORAGE_BUCKET,
      })
    : getApp();

  firestoreInstance = getFirestore(app);
  storageBucketInstance = getStorage(app).bucket();

  logger.info('Firebase Admin SDK initialized successfully.');
} catch (error: any) {
  logger.error('Firebase Admin SDK initialization failed:', {
    message: error.message,
    stack: error.stack,
    context: 'FirebaseConfigInit',
  });
}

export const firestore = firestoreInstance!;
export const storageBucket = storageBucketInstance!;
