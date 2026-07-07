// ----------------------------------------------------
// Stable third-party mocks for Firebase Admin SDK (immune to resetMocks)
// ----------------------------------------------------
jest.mock('firebase-admin/app', () => ({
  initializeApp: () => {},
  cert: () => {},
  getApps: () => [],
  getApp: () => {},
}));

jest.mock('firebase-admin/firestore', () => {
  const mockFirestore: any = {};
  mockFirestore.collection = () => mockFirestore;
  mockFirestore.doc = () => mockFirestore;
  mockFirestore.where = () => mockFirestore;
  mockFirestore.orderBy = () => mockFirestore;
  mockFirestore.limit = () => mockFirestore;
  mockFirestore.offset = () => mockFirestore;
  mockFirestore.get = () => Promise.resolve({
    exists: true,
    docs: [],
    forEach: () => {},
  });
  mockFirestore.set = () => Promise.resolve({});
  mockFirestore.update = () => Promise.resolve({});

  return {
    getFirestore: () => mockFirestore,
    Timestamp: {
      fromDate: (d: any) => ({
        toDate: () => d,
        ...d,
      }),
    },
  };
});

jest.mock('firebase-admin/storage', () => ({
  getStorage: () => ({
    bucket: () => ({
      exists: () => Promise.resolve([true]),
      file: () => ({
        getSignedUrl: () => Promise.resolve(['http://mock-signed-url.com/image.jpg']),
      }),
    }),
  }),
}));

import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';
import { generateAccessToken } from '../src/utils/jwt';
import { Role } from '@prisma/client';
import bcrypt from 'bcrypt';

describe('Smart Daily Pass Parking Management System - API Testing Suite', () => {
  let superAdminToken: string;
  let superAdminId: string;
  let testOperatorToken: string;
  let testOperatorId: string;
  const timestamp = Date.now();

  beforeAll(async () => {
    // Hash password
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create a Super Admin for tests
    const superAdmin = await prisma.user.create({
      data: {
        username: `test_sadmin_${timestamp}`,
        email: `test_sadmin_${timestamp}@example.com`,
        password: hashedPassword,
        name: 'Test Super Admin',
        role: Role.SUPER_ADMIN,
        isActive: true,
      },
    });

    superAdminId = superAdmin.id;
    superAdminToken = generateAccessToken({
      userId: superAdmin.id,
      role: Role.SUPER_ADMIN,
      username: superAdmin.username,
    });

    // Create an Operator for role escalation testing
    const operator = await prisma.user.create({
      data: {
        username: `test_operator_${timestamp}`,
        email: `test_operator_${timestamp}@example.com`,
        password: hashedPassword,
        name: 'Test Operator',
        role: Role.OPERATOR,
        isActive: true,
      },
    });

    testOperatorId = operator.id;
    testOperatorToken = generateAccessToken({
      userId: operator.id,
      role: Role.OPERATOR,
      username: operator.username,
    });
  });

  afterAll(async () => {
    // Cleanup created users
    await prisma.auditLog.deleteMany({
      where: {
        userId: { in: [superAdminId, testOperatorId] },
      },
    });
    await prisma.user.deleteMany({
      where: {
        id: { in: [superAdminId, testOperatorId] },
      },
    });
    await prisma.$disconnect();
  });

  // ==========================================
  // Health & Service Check
  // ==========================================
  describe('GET /api/v1/health', () => {
    it('should return 200 OK for general health check', async () => {
      const res = await request(app).get('/api/v1/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        success: true,
        message: 'Parking Backend Running',
        data: {},
      });
    });
  });

  // ==========================================
  // Authentication & Security Middleware
  // ==========================================
  describe('Authentication Security', () => {
    it('should block report endpoint when Authorization header is missing', async () => {
      const res = await request(app).get('/api/v1/reports/daily?date=2026-06-22');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Authentication required');
    });

    it('should block report endpoint with invalid access token signature', async () => {
      const res = await request(app)
        .get('/api/v1/reports/daily?date=2026-06-22')
        .set('Authorization', 'Bearer invalidtoken123');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Invalid access token');
    });

    it('should block non-admin operators from accessing reports (role authorization check)', async () => {
      const res = await request(app)
        .get('/api/v1/reports/daily?date=2026-06-22')
        .set('Authorization', `Bearer ${testOperatorToken}`);
      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Access Denied');
    });
  });

  // ==========================================
  // Rate Rules Validation Testing
  // ==========================================
  describe('POST /api/v1/rates', () => {
    it('should fail to create rate rule when amount is negative', async () => {
      const res = await request(app)
        .post('/api/v1/rates')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          vehicleType: 'CAR',
          amount: -25.5,
          description: 'Invalid rate',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should fail to create rate rule when vehicleType is invalid', async () => {
      const res = await request(app)
        .post('/api/v1/rates')
        .set('Authorization', `Bearer ${superAdminToken}`)
        .send({
          vehicleType: 'BICYCLE',
          amount: 20,
          description: 'Unsupported type',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // Reports Module Input Validation Testing
  // ==========================================
  describe('Reports Date Validation', () => {
    it('should retrieve daily report successfully with valid date', async () => {
      const res = await request(app)
        .get('/api/v1/reports/daily?date=2026-06-22')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('totalTickets');
      expect(res.body.data).toHaveProperty('totalRevenue');
    });

    it('should reject daily report request with invalid date format', async () => {
      const res = await request(app)
        .get('/api/v1/reports/daily?date=22-06-2026')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject monthly report request with invalid month/year formats', async () => {
      const res = await request(app)
        .get('/api/v1/reports/monthly?month=15&year=2026')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  // ==========================================
  // SQL Audit Log Retrieval Testing
  // ==========================================
  describe('GET /api/v1/audit', () => {
    it('should list system audit logs with pagination details', async () => {
      const res = await request(app)
        .get('/api/v1/audit?page=1&limit=5')
        .set('Authorization', `Bearer ${superAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('logs');
      expect(res.body.data).toHaveProperty('pagination');
    });
  });
});
