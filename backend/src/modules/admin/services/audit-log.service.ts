import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like } from 'typeorm';
import { AuditLog } from '../entities/audit-log.entity';
import { AuditLogFilterDto, CreateAuditLogDto } from '../dto/audit-log.dto';
import { Request } from 'express';

/**
 * Audit Log Service
 * Manages audit logging for all admin actions
 */
@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);
  private readonly RETENTION_DAYS = 90; // Keep logs for 90 days

  constructor(
    @InjectRepository(AuditLog)
    private auditLogRepository: Repository<AuditLog>,
  ) {}

  /**
   * Create audit log entry
   */
  async log(data: Partial<CreateAuditLogDto> & {
    userId?: string;
    userEmail?: string;
    tenantId?: string;
    ipAddress?: string;
    userAgent?: string;
    status?: string;
    errorMessage?: string;
  }) {
    try {
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + this.RETENTION_DAYS);

      const auditLog = this.auditLogRepository.create({
        ...data,
        status: data.status || 'success',
        expiresAt,
      });

      await this.auditLogRepository.save(auditLog);

      this.logger.log(
        `Audit log created: ${data.action} on ${data.resource} by user ${data.userId}`,
      );
    } catch (error) {
      // Don't throw errors on audit log failures
      this.logger.error(`Failed to create audit log: ${error.message}`, error.stack);
    }
  }

  /**
   * Create audit log from request context
   */
  async logFromRequest(
    request: Request,
    action: string,
    resource: string,
    resourceId?: string,
    description?: string,
    metadata?: Record<string, any>,
  ) {
    const user = request.user as any;

    await this.log({
      userId: user?.id,
      userEmail: user?.email,
      tenantId: user?.tenantId,
      action,
      resource,
      resourceId,
      description,
      ipAddress: this.getIpAddress(request),
      userAgent: request.get('user-agent'),
      metadata,
    });
  }

  /**
   * Get audit logs with filtering and pagination
   */
  async getAuditLogs(filters: AuditLogFilterDto) {
    const {
      userId,
      tenantId,
      action,
      resource,
      status,
      startDate,
      endDate,
      search,
      page = 1,
      limit = 50,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filters;

    const qb = this.auditLogRepository.createQueryBuilder('audit');

    // User filter
    if (userId) {
      qb.andWhere('audit.userId = :userId', { userId });
    }

    // Tenant filter
    if (tenantId) {
      qb.andWhere('audit.tenantId = :tenantId', { tenantId });
    }

    // Action filter
    if (action) {
      qb.andWhere('audit.action = :action', { action });
    }

    // Resource filter
    if (resource) {
      qb.andWhere('audit.resource = :resource', { resource });
    }

    // Status filter
    if (status) {
      qb.andWhere('audit.status = :status', { status });
    }

    // Date range filter
    if (startDate && endDate) {
      qb.andWhere('audit.createdAt BETWEEN :startDate AND :endDate', {
        startDate: new Date(startDate),
        endDate: new Date(endDate),
      });
    } else if (startDate) {
      qb.andWhere('audit.createdAt >= :startDate', {
        startDate: new Date(startDate),
      });
    } else if (endDate) {
      qb.andWhere('audit.createdAt <= :endDate', {
        endDate: new Date(endDate),
      });
    }

    // Search filter
    if (search) {
      qb.andWhere(
        '(audit.description ILIKE :search OR audit.userEmail ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Sorting
    qb.orderBy(`audit.${sortBy}`, sortOrder);

    // Pagination
    const skip = (page - 1) * limit;
    qb.skip(skip).take(limit);

    const [logs, total] = await qb.getManyAndCount();

    return {
      data: logs,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get audit log by ID
   */
  async getAuditLog(id: string) {
    return this.auditLogRepository.findOne({ where: { id } });
  }

  /**
   * Get audit logs by user
   */
  async getLogsByUser(userId: string, options?: {
    limit?: number;
    startDate?: string;
    endDate?: string;
  }) {
    const qb = this.auditLogRepository
      .createQueryBuilder('audit')
      .where('audit.userId = :userId', { userId })
      .orderBy('audit.createdAt', 'DESC');

    if (options?.startDate) {
      qb.andWhere('audit.createdAt >= :startDate', {
        startDate: new Date(options.startDate),
      });
    }

    if (options?.endDate) {
      qb.andWhere('audit.createdAt <= :endDate', {
        endDate: new Date(options.endDate),
      });
    }

    if (options?.limit) {
      qb.take(options.limit);
    }

    return qb.getMany();
  }

  /**
   * Get audit logs by tenant
   */
  async getLogsByTenant(tenantId: string, limit: number = 100) {
    return this.auditLogRepository.find({
      where: { tenantId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get audit logs by action type
   */
  async getLogsByAction(action: string, limit: number = 100) {
    return this.auditLogRepository.find({
      where: { action },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get audit statistics
   */
  async getAuditStats(filters?: {
    startDate?: Date;
    endDate?: Date;
  }) {
    const qb = this.auditLogRepository.createQueryBuilder('audit');

    if (filters?.startDate && filters?.endDate) {
      qb.where('audit.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    const [
      totalLogs,
      successfulActions,
      failedActions,
      topActions,
      topUsers,
    ] = await Promise.all([
      qb.getCount(),
      qb.clone().where('audit.status = :status', { status: 'success' }).getCount(),
      qb.clone().where('audit.status = :status', { status: 'failure' }).getCount(),
      this.getTopActions(10, filters),
      this.getTopUsers(10, filters),
    ]);

    return {
      totalLogs,
      successfulActions,
      failedActions,
      successRate: totalLogs > 0 ? (successfulActions / totalLogs) * 100 : 0,
      topActions,
      topUsers,
    };
  }

  /**
   * Clean up expired audit logs
   */
  async cleanupExpiredLogs() {
    const result = await this.auditLogRepository
      .createQueryBuilder()
      .delete()
      .where('expiresAt < :now', { now: new Date() })
      .execute();

    this.logger.log(`Cleaned up ${result.affected} expired audit logs`);

    return result.affected;
  }

  /**
   * Helper: Get top actions
   */
  private async getTopActions(
    limit: number,
    filters?: { startDate?: Date; endDate?: Date },
  ) {
    const qb = this.auditLogRepository
      .createQueryBuilder('audit')
      .select('audit.action', 'action')
      .addSelect('COUNT(*)', 'count')
      .groupBy('audit.action')
      .orderBy('count', 'DESC')
      .limit(limit);

    if (filters?.startDate && filters?.endDate) {
      qb.where('audit.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    const results = await qb.getRawMany();

    return results.map((r) => ({
      action: r.action,
      count: parseInt(r.count),
    }));
  }

  /**
   * Helper: Get top users
   */
  private async getTopUsers(
    limit: number,
    filters?: { startDate?: Date; endDate?: Date },
  ) {
    const qb = this.auditLogRepository
      .createQueryBuilder('audit')
      .select('audit.userId', 'userId')
      .addSelect('audit.userEmail', 'userEmail')
      .addSelect('COUNT(*)', 'count')
      .where('audit.userId IS NOT NULL')
      .groupBy('audit.userId, audit.userEmail')
      .orderBy('count', 'DESC')
      .limit(limit);

    if (filters?.startDate && filters?.endDate) {
      qb.andWhere('audit.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    const results = await qb.getRawMany();

    return results.map((r) => ({
      userId: r.userId,
      userEmail: r.userEmail,
      count: parseInt(r.count),
    }));
  }

  /**
   * Helper: Get IP address from request
   */
  private getIpAddress(request: Request): string {
    return (
      (request.headers['x-forwarded-for'] as string)?.split(',')[0] ||
      request.ip ||
      request.socket.remoteAddress ||
      'unknown'
    );
  }
}
