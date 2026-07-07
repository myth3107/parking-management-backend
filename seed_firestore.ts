import { firestore } from './src/config/firebase';
import { Timestamp } from 'firebase-admin/firestore';

const mockTickets = [
  // Today's tickets
  {
    ticketId: 'PARK01-20260622-0001',
    vehicleNumber: 'CG04AB1234',
    vehicleType: 'CAR',
    paymentMode: 'UPI',
    amountPaid: 50,
    operatorId: 'OP07',
    status: 'ACTIVE',
    photoStoragePath: 'tickets/PARK01-20260622-0001/customer.jpg',
    createdAt: new Date(), // Today
  },
  {
    ticketId: 'PARK01-20260622-0002',
    vehicleNumber: 'MH12CD5678',
    vehicleType: 'BIKE',
    paymentMode: 'CASH',
    amountPaid: 20,
    operatorId: 'OP07',
    status: 'ACTIVE',
    photoStoragePath: '',
    createdAt: new Date(), // Today
  },
  {
    ticketId: 'PARK01-20260622-0003',
    vehicleNumber: 'DL01EF9012',
    vehicleType: 'SUV',
    paymentMode: 'UPI',
    amountPaid: 80,
    operatorId: 'OP08',
    status: 'ACTIVE',
    photoStoragePath: '',
    createdAt: new Date(), // Today
  },
  // Yesterday's tickets
  {
    ticketId: 'PARK01-20260621-0001',
    vehicleNumber: 'KA03GH3456',
    vehicleType: 'CAR',
    paymentMode: 'CASH',
    amountPaid: 50,
    operatorId: 'OP08',
    status: 'ACTIVE',
    photoStoragePath: '',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
  },
  {
    ticketId: 'PARK01-20260621-0002',
    vehicleNumber: 'HR26IJ7890',
    vehicleType: 'BUS',
    paymentMode: 'ONLINE',
    amountPaid: 150,
    operatorId: 'OP09',
    status: 'ACTIVE',
    photoStoragePath: '',
    createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
  },
  // Earlier this month
  {
    ticketId: 'PARK01-20260615-0001',
    vehicleNumber: 'UP16KL1234',
    vehicleType: 'TRUCK',
    paymentMode: 'ONLINE',
    amountPaid: 200,
    operatorId: 'OP09',
    status: 'ACTIVE',
    photoStoragePath: '',
    createdAt: new Date(new Date().getFullYear(), new Date().getMonth(), 15, 10, 30, 0),
  },
  {
    ticketId: 'PARK01-20260610-0001',
    vehicleNumber: 'GJ01MN5678',
    vehicleType: 'BIKE',
    paymentMode: 'CASH',
    amountPaid: 20,
    operatorId: 'OP07',
    status: 'EXPIRED',
    photoStoragePath: '',
    createdAt: new Date(new Date().getFullYear(), new Date().getMonth(), 10, 14, 15, 0),
  },
];

async function seed() {
  if (!firestore) {
    console.log('\n❌ [Firebase Initialization Error]');
    console.log('Firebase Admin SDK failed to initialize. This usually happens when the FIREBASE_PRIVATE_KEY in .env is invalid or mock.');
    console.log('\n💡 [How to solve this for testing]:');
    console.log('1. Supply a valid production/development Firebase service account JSON private key inside the `.env` file.');
    console.log('2. OR, if you wish to run a local emulator:');
    console.log('   - Start the Firebase Firestore Emulator: `firebase emulators:start --only firestore`');
    console.log('   - Set the host environment variable: `export FIRESTORE_EMULATOR_HOST=localhost:8080`');
    console.log('   - Rerun this seed script inside that shell context.\n');
    return;
  }

  console.log('Seeding tickets into Firestore via application configuration...');
  const batch = firestore.batch();
  const ticketsCol = firestore.collection('tickets');

  for (const ticket of mockTickets) {
    const docRef = ticketsCol.doc(ticket.ticketId);
    batch.set(docRef, {
      ...ticket,
      createdAt: Timestamp.fromDate(ticket.createdAt),
    });
  }

  await batch.commit();
  console.log('Firestore seeding completed successfully.');
}

seed().catch((err) => {
  console.error('Firestore seeding failed:', err);
  process.exit(1);
});
