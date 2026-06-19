import { prisma } from '../../config/prisma';
import { ApiError } from '../../utils/ApiError';
import { HTTP_STATUS } from '../../common/constants';
import { hashPassword } from '../../utils/password';
import { logger } from '../../config/logger';
import { User, Prisma } from '@prisma/client';
import { AuthService } from '../auth/auth.service';

/**
 * Service Layer for Operator Management
 */
export class OperatorService {
  /**
   * Registers a new operator. Accessible only by SUPER_ADMIN or ADMIN.
   */
  static async createOperator(data: Prisma.UserCreateInput, adminUser: User) {
    // 1. Validate username uniqueness
    const existingUsername = await prisma.user.findUnique({
      where: { username: data.username },
    });

    if (existingUsername) {
      throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Username '${data.username}' is already taken.`);
    }

    // 2. Validate email uniqueness if provided
    if (data.email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: data.email },
      });
      if (existingEmail) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Email '${data.email}' is already in use.`);
      }
    }

    // 3. Encrypt password payload
    const hashedPassword = await hashPassword(data.password);

    // 4. Save to Database
    const newOperator = await prisma.user.create({
      data: {
        ...data,
        password: hashedPassword,
      },
    });

    // 5. Audit Logging
    logger.info(
      `Operator Created: ${newOperator.username} (ID: ${newOperator.id}) by Admin ${adminUser.username} (ID: ${adminUser.id})`,
      {
        context: 'OperatorService.createOperator',
        createdUserId: newOperator.id,
        creatorId: adminUser.id,
      },
    );

    return AuthService.excludePassword(newOperator);
  }

  /**
   * Queries and returns a list of all operators/users.
   */
  static async getAllOperators() {
    const operators = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return operators.map((user) => AuthService.excludePassword(user));
  }

  /**
   * Finds and returns details of a single operator.
   */
  static async getOperatorById(id: string) {
    const operator = await prisma.user.findUnique({
      where: { id },
    });

    if (!operator) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Operator not found.');
    }

    return AuthService.excludePassword(operator);
  }

  /**
   * Updates an operator profile. Re-hashes password if provided.
   */
  static async updateOperator(id: string, data: Partial<User>, adminUser: User) {
    // 1. Verify target user exists
    const operator = await prisma.user.findUnique({
      where: { id },
    });

    if (!operator) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Operator not found.');
    }

    // 2. Validate username uniqueness if changed
    if (data.username && data.username !== operator.username) {
      const existingUsername = await prisma.user.findUnique({
        where: { username: data.username },
      });
      if (existingUsername) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Username '${data.username}' is already taken.`);
      }
    }

    // 3. Validate email uniqueness if changed
    if (data.email && data.email !== operator.email) {
      const existingEmail = await prisma.user.findUnique({
        where: { email: data.email },
      });
      if (existingEmail) {
        throw new ApiError(HTTP_STATUS.BAD_REQUEST, `Email '${data.email}' is already in use.`);
      }
    }

    // 4. Encrypt new password if supplied
    const updatePayload: Prisma.UserUpdateInput = { ...data };
    if (data.password) {
      updatePayload.password = await hashPassword(data.password);
    }

    // 5. Persist updates
    const updatedOperator = await prisma.user.update({
      where: { id },
      data: updatePayload,
    });

    // 6. Audit Logging based on the transition
    if (data.isActive === false && operator.isActive === true) {
      logger.info(
        `Operator Deactivated: ${updatedOperator.username} (ID: ${id}) by Admin ${adminUser.username} (ID: ${adminUser.id})`,
        {
          context: 'OperatorService.updateOperator.deactivate',
          deactivatedUserId: id,
          adminId: adminUser.id,
        },
      );
    } else {
      logger.info(
        `Operator Updated: ${updatedOperator.username} (ID: ${id}) by Admin ${adminUser.username} (ID: ${adminUser.id})`,
        {
          context: 'OperatorService.updateOperator',
          updatedUserId: id,
          adminId: adminUser.id,
        },
      );
    }

    return AuthService.excludePassword(updatedOperator);
  }

  /**
   * Performs soft deletion of an operator by switching the isActive flag.
   */
  static async deleteOperator(id: string, adminUser: User) {
    // 1. Verify existence
    const operator = await prisma.user.findUnique({
      where: { id },
    });

    if (!operator) {
      throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Operator not found.');
    }

    // 2. Perform soft deactivation
    const updatedOperator = await prisma.user.update({
      where: { id },
      data: { isActive: false },
    });

    // 3. Audit Logging
    logger.info(
      `Operator Deactivated (Soft Delete): ${updatedOperator.username} (ID: ${id}) by Admin ${adminUser.username} (ID: ${adminUser.id})`,
      {
        context: 'OperatorService.deleteOperator',
        deactivatedUserId: id,
        adminId: adminUser.id,
      },
    );

    return { message: 'Operator deactivated successfully.' };
  }
}
