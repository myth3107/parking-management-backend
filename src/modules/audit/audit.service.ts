import { prisma } from '../../config/prisma';
import { logger } from '../../config/logger';

export interface AuditLogFilters {
  userId?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export class AuditService {
  /**
   * Persists an audit log entry in the database.
   * Silently catches errors to prevent crashing the main request flow.
   */
  static async log(data: {
    userId?: string | null;
    action: string;
    module: string;
    entityId?: string | null;
    metadata?: any;
    ipAddress?: string | null;
  }) {
    try {
      const logEntry = await prisma.auditLog.create({
        data: {
          userId: data.userId || null,
          action: data.action,
          module: data.module,
          entityId: data.entityId || null,
          metadata: data.metadata || undefined,
          ipAddress: data.ipAddress || null,
        },
      });

      logger.info(`Audit Log [${data.module}]: ${data.action} by user ${data.userId || 'System'}`, {
        context: 'AuditService',
        action: data.action,
        userId: data.userId,
      });

      return logEntry;
    } catch (error: any) {
      logger.error('Failed to save audit log:', {
        message: error.message,
        stack: error.stack,
        context: 'AuditService.log',
      });
    }
  }

  /**
   * Retrieves paginated audit logs based on filters.
   */
  static async getAuditLogs(filters: AuditLogFilters) {
    const { userId, action, from, to, page = 1, limit = 10 } = filters;

    const where: any = {};

    if (userId) {
      where.userId = userId;
    }

    if (action) {
      where.action = action;
    }

    if (from || to) {
      where.createdAt = {};
      if (from) {
        where.createdAt.gte = new Date(from);
      }
      if (to) {
        where.createdAt.lte = new Date(to);
      }
    }

    const skip = (page - 1) * limit;

    const [totalCount, logs] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);

    const totalPages = Math.ceil(totalCount / limit);

    return {
      logs,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
      },
    };
  }
}
