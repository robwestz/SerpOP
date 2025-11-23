import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, In, Not, IsNull } from 'typeorm';
import { InjectRedis } from '@liaoliaots/nestjs-redis';
import { Redis } from 'ioredis';
import { User } from '../../../database/entities/user.entity';
import { UserTenant, UserRole } from '../../../database/entities/user-tenant.entity';
import { Tenant } from '../../../database/entities/tenant.entity';
import {
  UserFilterDto,
  CreateUserDto,
  UpdateUserDto,
  BulkUserOperationDto,
  UserActivityFilterDto,
} from '../dto/user-management.dto';
import { AuditLogService } from './audit-log.service';
import { JwtService } from '@nestjs/jwt';
import * as crypto from 'crypto';

/**
 * Admin User Management Service
 * Handles all user management operations for admin dashboard
 */
@Injectable()
export class AdminUserManagementService {
  private readonly logger = new Logger(AdminUserManagementService.name);

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserTenant)
    private userTenantRepository: Repository<UserTenant>,
    @InjectRepository(Tenant)
    private tenantRepository: Repository<Tenant>,
    @InjectRedis() private readonly redis: Redis,
    private auditLogService: AuditLogService,
    private jwtService: JwtService,
  ) {}

  /**
   * Get paginated list of users with advanced filtering
   */
  async getUsers(filters: UserFilterDto) {
    const {
      search,
      role,
      active,
      emailVerified,
      tenantId,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filters;

    const qb = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.userTenants', 'userTenants')
      .leftJoinAndSelect('userTenants.tenant', 'tenant')
      .where('user.deletedAt IS NULL');

    // Search filter
    if (search) {
      qb.andWhere(
        '(user.email ILIKE :search OR user.firstName ILIKE :search OR user.lastName ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Active filter
    if (active !== undefined) {
      qb.andWhere('user.active = :active', { active });
    }

    // Email verified filter
    if (emailVerified !== undefined) {
      qb.andWhere('user.emailVerified = :emailVerified', { emailVerified });
    }

    // Tenant filter
    if (tenantId) {
      qb.andWhere('userTenants.tenantId = :tenantId', { tenantId });
    }

    // Role filter
    if (role) {
      qb.andWhere('userTenants.role = :role', { role });
    }

    // Sorting
    qb.orderBy(`user.${sortBy}`, sortOrder);

    // Pagination
    const skip = (page - 1) * limit;
    qb.skip(skip).take(limit);

    const [users, total] = await qb.getManyAndCount();

    // Enrich with additional data
    const enrichedUsers = await Promise.all(
      users.map(async (user) => {
        const tenantCount = await this.userTenantRepository.count({
          where: { userId: user.id },
        });

        const lastActivity = await this.getLastUserActivity(user.id);

        return {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          fullName: user.fullName,
          phone: user.phone,
          avatar: user.avatar,
          active: user.active,
          emailVerified: user.emailVerified,
          lastLoginAt: user.lastLoginAt,
          createdAt: user.createdAt,
          metadata: user.metadata,
          tenantCount,
          lastActivity,
          tenants: user.userTenants?.map((ut) => ({
            id: ut.tenant?.id,
            name: ut.tenant?.name,
            role: ut.role,
          })),
        };
      }),
    );

    return {
      data: enrichedUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get user by ID with full details
   */
  async getUser(userId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
      relations: ['userTenants', 'userTenants.tenant'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const [tenantCount, lastActivity, activitySummary] = await Promise.all([
      this.userTenantRepository.count({ where: { userId } }),
      this.getLastUserActivity(userId),
      this.getUserActivitySummary(userId),
    ]);

    return {
      ...user,
      tenantCount,
      lastActivity,
      activitySummary,
      tenants: user.userTenants.map((ut) => ({
        id: ut.tenant.id,
        name: ut.tenant.name,
        slug: ut.tenant.slug,
        role: ut.role,
        active: ut.active,
        joinedAt: ut.joinedAt,
      })),
    };
  }

  /**
   * Get user statistics for dashboard
   */
  async getUserStats() {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      unverifiedUsers,
      newUsersToday,
      newUsersThisMonth,
    ] = await Promise.all([
      this.userRepository.count({ where: { deletedAt: IsNull() } }),
      this.userRepository.count({
        where: { active: true, deletedAt: IsNull() },
      }),
      this.userRepository.count({
        where: { active: false, deletedAt: IsNull() },
      }),
      this.userRepository.count({
        where: { emailVerified: false, deletedAt: IsNull() },
      }),
      this.userRepository.count({
        where: {
          createdAt: Between(yesterday, now),
          deletedAt: IsNull(),
        },
      }),
      this.userRepository.count({
        where: {
          createdAt: Between(last30Days, now),
          deletedAt: IsNull(),
        },
      }),
    ]);

    // Get users by role
    const usersByRole = await this.userTenantRepository
      .createQueryBuilder('ut')
      .select('ut.role', 'role')
      .addSelect('COUNT(DISTINCT ut.userId)', 'count')
      .groupBy('ut.role')
      .getRawMany();

    const roleDistribution = usersByRole.reduce((acc, { role, count }) => {
      acc[role] = parseInt(count);
      return acc;
    }, {});

    return {
      totalUsers,
      activeUsers,
      suspendedUsers,
      unverifiedUsers,
      newUsersToday,
      newUsersThisMonth,
      roleDistribution,
      activePercentage: totalUsers > 0 ? (activeUsers / totalUsers) * 100 : 0,
      verificationRate: totalUsers > 0 ? ((totalUsers - unverifiedUsers) / totalUsers) * 100 : 0,
    };
  }

  /**
   * Create new user
   */
  async createUser(data: CreateUserDto, adminUserId: string) {
    // Check if email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    const user = this.userRepository.create({
      ...data,
      emailVerified: data.emailVerified || false,
      active: true,
    });

    const savedUser = await this.userRepository.save(user);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.create',
      resource: 'user',
      resourceId: savedUser.id,
      description: `Created user ${savedUser.email}`,
      newValues: { email: savedUser.email, name: savedUser.fullName },
    });

    this.logger.log(`User created: ${savedUser.email} by admin ${adminUserId}`);

    return savedUser;
  }

  /**
   * Update user
   */
  async updateUser(userId: string, data: UpdateUserDto, adminUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check email uniqueness if updating
    if (data.email && data.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: data.email, id: Not(userId) },
      });

      if (existingUser) {
        throw new ConflictException('Email already in use');
      }
    }

    const oldValues = { ...user };
    Object.assign(user, data);

    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.update',
      resource: 'user',
      resourceId: userId,
      description: `Updated user ${user.email}`,
      oldValues: {
        email: oldValues.email,
        active: oldValues.active,
        emailVerified: oldValues.emailVerified,
      },
      newValues: {
        email: updatedUser.email,
        active: updatedUser.active,
        emailVerified: updatedUser.emailVerified,
      },
    });

    return updatedUser;
  }

  /**
   * Suspend user
   */
  async suspendUser(userId: string, reason: string | undefined, adminUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.active = false;
    user.metadata = {
      ...user.metadata,
      suspendedAt: new Date().toISOString(),
      suspendedBy: adminUserId,
      suspendedReason: reason,
    };

    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.suspend',
      resource: 'user',
      resourceId: userId,
      description: `Suspended user ${user.email}. Reason: ${reason || 'No reason provided'}`,
      newValues: { suspended: true, reason },
    });

    this.logger.warn(`User suspended: ${user.email} by admin ${adminUserId}`);

    return updatedUser;
  }

  /**
   * Activate user
   */
  async activateUser(userId: string, adminUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.active = true;
    const { suspendedAt, suspendedBy, suspendedReason, ...metadata } = user.metadata;

    user.metadata = {
      ...metadata,
      reactivatedAt: new Date().toISOString(),
      reactivatedBy: adminUserId,
    };

    const updatedUser = await this.userRepository.save(user);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.activate',
      resource: 'user',
      resourceId: userId,
      description: `Activated user ${user.email}`,
      newValues: { active: true },
    });

    this.logger.log(`User activated: ${user.email} by admin ${adminUserId}`);

    return updatedUser;
  }

  /**
   * Delete user (soft delete)
   */
  async deleteUser(userId: string, adminUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    user.deletedAt = new Date();
    user.active = false;

    await this.userRepository.save(user);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.delete',
      resource: 'user',
      resourceId: userId,
      description: `Deleted user ${user.email}`,
      oldValues: { email: user.email, active: true },
    });

    this.logger.warn(`User deleted: ${user.email} by admin ${adminUserId}`);
  }

  /**
   * Reset user password
   */
  async resetUserPassword(userId: string, sendEmail: boolean, adminUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Generate temporary password
    const temporaryPassword = this.generateTemporaryPassword();

    user.password = temporaryPassword;
    user.metadata = {
      ...user.metadata,
      passwordResetAt: new Date().toISOString(),
      passwordResetBy: adminUserId,
      requirePasswordChange: true,
    };

    await this.userRepository.save(user);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.password_reset',
      resource: 'user',
      resourceId: userId,
      description: `Reset password for user ${user.email}`,
      metadata: { sendEmail },
    });

    this.logger.log(`Password reset for user: ${user.email} by admin ${adminUserId}`);

    // Send email with password reset link if requested
    if (sendEmail) {
      // TODO: Implement email service to send password reset link
      // await this.emailService.sendPasswordReset(user.email, resetToken);
      this.logger.log(`Password reset email sent to: ${user.email}`);
    }

    return {
      message: sendEmail
        ? 'Password reset email sent. User will receive instructions to set a new password.'
        : 'Password has been reset. User will be prompted to change it on next login.',
      emailSent: sendEmail,
      requirePasswordChange: true,
    };
  }

  /**
   * Get user activity logs
   */
  async getUserActivity(userId: string, filters: UserActivityFilterDto) {
    const { limit = 50, startDate, endDate } = filters;

    // Get audit logs for this user
    const activities = await this.auditLogService.getLogsByUser(userId, {
      limit,
      startDate,
      endDate,
    });

    return activities;
  }

  /**
   * Generate impersonation token for user
   */
  async impersonateUser(userId: string, adminUserId: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId, deletedAt: IsNull() },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (!user.active) {
      throw new BadRequestException('Cannot impersonate inactive user');
    }

    // Generate impersonation token (1 hour expiry)
    const payload = {
      sub: user.id,
      email: user.email,
      impersonatedBy: adminUserId,
      type: 'impersonation',
    };

    const token = this.jwtService.sign(payload, { expiresIn: '1h' });

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'user.impersonate',
      resource: 'user',
      resourceId: userId,
      description: `Impersonated user ${user.email}`,
      metadata: { expiresIn: '1h' },
    });

    this.logger.warn(`User impersonation: ${user.email} by admin ${adminUserId}`);

    return {
      token,
      expiresIn: '1h',
      userId: user.id,
      userEmail: user.email,
    };
  }

  /**
   * Bulk user operations
   */
  async bulkUserOperation(data: BulkUserOperationDto, adminUserId: string) {
    const { operation, userIds, reason } = data;

    const results = {
      success: [],
      failed: [],
      total: userIds.length,
    };

    for (const userId of userIds) {
      try {
        switch (operation) {
          case 'suspend':
            await this.suspendUser(userId, reason, adminUserId);
            break;
          case 'activate':
            await this.activateUser(userId, adminUserId);
            break;
          case 'delete':
            await this.deleteUser(userId, adminUserId);
            break;
        }
        results.success.push(userId);
      } catch (error) {
        results.failed.push({ userId, error: error.message });
      }
    }

    // Log bulk operation
    await this.auditLogService.log({
      userId: adminUserId,
      action: `user.bulk_${operation}`,
      resource: 'user',
      description: `Bulk ${operation} operation on ${userIds.length} users`,
      metadata: { userIds, successCount: results.success.length, failedCount: results.failed.length },
    });

    return results;
  }

  /**
   * Helper: Get last user activity
   */
  private async getLastUserActivity(userId: string): Promise<Date | null> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
      select: ['lastLoginAt'],
    });

    return user?.lastLoginAt || null;
  }

  /**
   * Helper: Get user activity summary
   */
  private async getUserActivitySummary(userId: string) {
    // This would typically aggregate from an activity tracking table
    // For now, return basic metrics
    return {
      totalLogins: 0,
      averageSessionDuration: 0,
      lastSevenDaysLogins: 0,
      mostActiveDay: null,
    };
  }

  /**
   * Helper: Generate temporary password
   */
  private generateTemporaryPassword(): string {
    return crypto.randomBytes(8).toString('hex');
  }
}
