import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, Like, IsNull, Not } from 'typeorm';
import { InjectRedis } from '@liaoliaots/nestjs-redis';
import { Redis } from 'ioredis';
import { Tenant } from '../../../database/entities/tenant.entity';
import { UserTenant } from '../../../database/entities/user-tenant.entity';
import { User } from '../../../database/entities/user.entity';
import {
  TenantFilterDto,
  CreateTenantDto,
  UpdateTenantDto,
  UpdateTenantPlanDto,
  UpdateTenantLimitsDto,
} from '../dto/tenant-management.dto';
import { AuditLogService } from './audit-log.service';

/**
 * Admin Tenant Management Service
 * Handles all tenant management operations for admin dashboard
 */
@Injectable()
export class AdminTenantManagementService {
  private readonly logger = new Logger(AdminTenantManagementService.name);

  constructor(
    @InjectRepository(Tenant)
    private tenantRepository: Repository<Tenant>,
    @InjectRepository(UserTenant)
    private userTenantRepository: Repository<UserTenant>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRedis() private readonly redis: Redis,
    private auditLogService: AuditLogService,
  ) {}

  /**
   * Get paginated list of tenants with filtering
   */
  async getTenants(filters: TenantFilterDto) {
    const {
      search,
      plan,
      active,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
    } = filters;

    const qb = this.tenantRepository
      .createQueryBuilder('tenant')
      .where('tenant.deletedAt IS NULL');

    // Search filter
    if (search) {
      qb.andWhere('(tenant.name ILIKE :search OR tenant.slug ILIKE :search)', {
        search: `%${search}%`,
      });
    }

    // Plan filter
    if (plan) {
      qb.andWhere('tenant.subscriptionTier = :plan', { plan });
    }

    // Active filter
    if (active !== undefined) {
      qb.andWhere('tenant.active = :active', { active });
    }

    // Sorting
    qb.orderBy(`tenant.${sortBy}`, sortOrder);

    // Pagination
    const skip = (page - 1) * limit;
    qb.skip(skip).take(limit);

    const [tenants, total] = await qb.getManyAndCount();

    // Enrich with additional data
    const enrichedTenants = await Promise.all(
      tenants.map(async (tenant) => {
        const [userCount, projectCount, revenue, usageStats] = await Promise.all([
          this.userTenantRepository.count({ where: { tenantId: tenant.id } }),
          this.getProjectCount(tenant.id),
          this.getTenantRevenue(tenant.id),
          this.getTenantUsageStats(tenant.id),
        ]);

        return {
          id: tenant.id,
          name: tenant.name,
          slug: tenant.slug,
          description: tenant.description,
          active: tenant.active,
          subscriptionTier: tenant.subscriptionTier,
          subscriptionExpiresAt: tenant.subscriptionExpiresAt,
          maxUsers: tenant.maxUsers,
          maxProjects: tenant.maxProjects,
          createdAt: tenant.createdAt,
          userCount,
          projectCount,
          revenue,
          usageStats,
        };
      }),
    );

    return {
      data: enrichedTenants,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get tenant by ID with full details
   */
  async getTenant(tenantId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const [users, userCount, projectCount, revenue, usageStats] = await Promise.all([
      this.getTenantUsers(tenantId),
      this.userTenantRepository.count({ where: { tenantId } }),
      this.getProjectCount(tenantId),
      this.getTenantRevenue(tenantId),
      this.getTenantUsageStats(tenantId),
    ]);

    return {
      ...tenant,
      userCount,
      projectCount,
      revenue,
      usageStats,
      users,
    };
  }

  /**
   * Get tenant statistics for dashboard
   */
  async getTenantStats() {
    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last30Days = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalTenants,
      activeTenants,
      suspendedTenants,
      newTenantsToday,
      newTenantsThisMonth,
    ] = await Promise.all([
      this.tenantRepository.count({ where: { deletedAt: IsNull() } }),
      this.tenantRepository.count({
        where: { active: true, deletedAt: IsNull() },
      }),
      this.tenantRepository.count({
        where: { active: false, deletedAt: IsNull() },
      }),
      this.tenantRepository.count({
        where: {
          createdAt: Between(yesterday, now),
          deletedAt: IsNull(),
        },
      }),
      this.tenantRepository.count({
        where: {
          createdAt: Between(last30Days, now),
          deletedAt: IsNull(),
        },
      }),
    ]);

    // Get tenants by plan
    const tenantsByPlan = await this.tenantRepository
      .createQueryBuilder('tenant')
      .select('tenant.subscriptionTier', 'plan')
      .addSelect('COUNT(*)', 'count')
      .where('tenant.deletedAt IS NULL')
      .groupBy('tenant.subscriptionTier')
      .getRawMany();

    const planDistribution = tenantsByPlan.reduce((acc, { plan, count }) => {
      acc[plan] = parseInt(count);
      return acc;
    }, {});

    return {
      totalTenants,
      activeTenants,
      suspendedTenants,
      newTenantsToday,
      newTenantsThisMonth,
      planDistribution,
      activePercentage: totalTenants > 0 ? (activeTenants / totalTenants) * 100 : 0,
      averageUsersPerTenant: await this.getAverageUsersPerTenant(),
    };
  }

  /**
   * Create new tenant
   */
  async createTenant(data: CreateTenantDto, adminUserId: string) {
    // Check if slug already exists
    const existingTenant = await this.tenantRepository.findOne({
      where: { slug: data.slug },
    });

    if (existingTenant) {
      throw new ConflictException('Tenant with this slug already exists');
    }

    const schemaName = `tenant_${data.slug}`;
    const queryRunner = this.tenantRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create the database schema
      await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${schemaName}"`);
      this.logger.log(`Database schema created: ${schemaName}`);

      // Create tenant record
      const tenant = this.tenantRepository.create({
        ...data,
        active: true,
        databaseSchema: schemaName,
      });

      const savedTenant = await queryRunner.manager.save(tenant);

      // Commit transaction
      await queryRunner.commitTransaction();

      // Log audit event
      await this.auditLogService.log({
        userId: adminUserId,
        action: 'tenant.create',
        resource: 'tenant',
        resourceId: savedTenant.id,
        description: `Created tenant ${savedTenant.name} with schema ${schemaName}`,
        newValues: { name: savedTenant.name, slug: savedTenant.slug, plan: savedTenant.subscriptionTier, schema: schemaName },
      });

      this.logger.log(`Tenant created: ${savedTenant.name} by admin ${adminUserId}`);

      return savedTenant;
    } catch (error) {
      // Rollback on error
      await queryRunner.rollbackTransaction();
      this.logger.error(`Failed to create tenant: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to create tenant: ${error.message}`);
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Update tenant
   */
  async updateTenant(tenantId: string, data: UpdateTenantDto, adminUserId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const oldValues = { ...tenant };
    Object.assign(tenant, data);

    const updatedTenant = await this.tenantRepository.save(tenant);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'tenant.update',
      resource: 'tenant',
      resourceId: tenantId,
      description: `Updated tenant ${tenant.name}`,
      oldValues: {
        name: oldValues.name,
        active: oldValues.active,
      },
      newValues: {
        name: updatedTenant.name,
        active: updatedTenant.active,
      },
    });

    return updatedTenant;
  }

  /**
   * Update tenant plan
   */
  async updateTenantPlan(tenantId: string, data: UpdateTenantPlanDto, adminUserId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const oldPlan = tenant.subscriptionTier;
    tenant.subscriptionTier = data.plan;

    // Apply custom limits if provided
    if (data.customLimits) {
      if (data.customLimits.maxUsers) tenant.maxUsers = data.customLimits.maxUsers;
      if (data.customLimits.maxProjects) tenant.maxProjects = data.customLimits.maxProjects;

      tenant.metadata = {
        ...tenant.metadata,
        customLimits: data.customLimits,
      };
    }

    const updatedTenant = await this.tenantRepository.save(tenant);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'tenant.plan_update',
      resource: 'tenant',
      resourceId: tenantId,
      description: `Updated plan for tenant ${tenant.name} from ${oldPlan} to ${data.plan}`,
      oldValues: { plan: oldPlan },
      newValues: { plan: data.plan, customLimits: data.customLimits },
    });

    this.logger.log(`Tenant plan updated: ${tenant.name} from ${oldPlan} to ${data.plan}`);

    return updatedTenant;
  }

  /**
   * Update tenant limits
   */
  async updateTenantLimits(tenantId: string, limits: UpdateTenantLimitsDto, adminUserId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const oldLimits = {
      maxUsers: tenant.maxUsers,
      maxProjects: tenant.maxProjects,
    };

    if (limits.maxUsers) tenant.maxUsers = limits.maxUsers;
    if (limits.maxProjects) tenant.maxProjects = limits.maxProjects;

    tenant.metadata = {
      ...tenant.metadata,
      customLimits: {
        ...tenant.metadata.customLimits,
        ...limits,
      },
    };

    const updatedTenant = await this.tenantRepository.save(tenant);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      action: 'tenant.limits_update',
      resource: 'tenant',
      resourceId: tenantId,
      description: `Updated limits for tenant ${tenant.name}`,
      oldValues: oldLimits,
      newValues: limits,
    });

    return updatedTenant;
  }

  /**
   * Suspend tenant
   */
  async suspendTenant(tenantId: string, reason: string | undefined, adminUserId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    tenant.active = false;
    tenant.metadata = {
      ...tenant.metadata,
      suspendedAt: new Date().toISOString(),
      suspendedBy: adminUserId,
      suspendedReason: reason,
    };

    const updatedTenant = await this.tenantRepository.save(tenant);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      tenantId,
      action: 'tenant.suspend',
      resource: 'tenant',
      resourceId: tenantId,
      description: `Suspended tenant ${tenant.name}. Reason: ${reason || 'No reason provided'}`,
      newValues: { suspended: true, reason },
    });

    this.logger.warn(`Tenant suspended: ${tenant.name} by admin ${adminUserId}`);

    return updatedTenant;
  }

  /**
   * Activate tenant
   */
  async activateTenant(tenantId: string, adminUserId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    tenant.active = true;
    const { suspendedAt, suspendedBy, suspendedReason, ...metadata } = tenant.metadata;

    tenant.metadata = {
      ...metadata,
      reactivatedAt: new Date().toISOString(),
      reactivatedBy: adminUserId,
    };

    const updatedTenant = await this.tenantRepository.save(tenant);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      tenantId,
      action: 'tenant.activate',
      resource: 'tenant',
      resourceId: tenantId,
      description: `Activated tenant ${tenant.name}`,
      newValues: { active: true },
    });

    this.logger.log(`Tenant activated: ${tenant.name} by admin ${adminUserId}`);

    return updatedTenant;
  }

  /**
   * Delete tenant (soft delete)
   */
  async deleteTenant(tenantId: string, adminUserId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    tenant.deletedAt = new Date();
    tenant.active = false;

    await this.tenantRepository.save(tenant);

    // Log audit event
    await this.auditLogService.log({
      userId: adminUserId,
      tenantId,
      action: 'tenant.delete',
      resource: 'tenant',
      resourceId: tenantId,
      description: `Deleted tenant ${tenant.name}`,
      oldValues: { name: tenant.name, active: true },
    });

    this.logger.warn(`Tenant deleted: ${tenant.name} by admin ${adminUserId}`);
  }

  /**
   * Get tenant usage statistics
   */
  async getTenantUsage(tenantId: string) {
    const tenant = await this.tenantRepository.findOne({
      where: { id: tenantId, deletedAt: IsNull() },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    const [userCount, projectCount, usageStats] = await Promise.all([
      this.userTenantRepository.count({ where: { tenantId } }),
      this.getProjectCount(tenantId),
      this.getTenantUsageStats(tenantId),
    ]);

    return {
      tenantId,
      tenantName: tenant.name,
      plan: tenant.subscriptionTier,
      limits: {
        maxUsers: tenant.maxUsers,
        maxProjects: tenant.maxProjects,
      },
      current: {
        users: userCount,
        projects: projectCount,
      },
      usage: usageStats,
      utilizationRate: {
        users: tenant.maxUsers > 0 ? (userCount / tenant.maxUsers) * 100 : 0,
        projects: tenant.maxProjects > 0 ? (projectCount / tenant.maxProjects) * 100 : 0,
      },
    };
  }

  /**
   * Helper: Get tenant users
   */
  private async getTenantUsers(tenantId: string) {
    const userTenants = await this.userTenantRepository.find({
      where: { tenantId },
      relations: ['user'],
    });

    return userTenants.map((ut) => ({
      id: ut.user.id,
      email: ut.user.email,
      firstName: ut.user.firstName,
      lastName: ut.user.lastName,
      role: ut.role,
      active: ut.active,
      joinedAt: ut.joinedAt,
    }));
  }

  /**
   * Helper: Get project count
   */
  private async getProjectCount(tenantId: string): Promise<number> {
    // This would query the projects table
    // For now, return mock data
    return 0;
  }

  /**
   * Helper: Get tenant revenue
   */
  private async getTenantRevenue(tenantId: string): Promise<number> {
    // This would query invoices/payments table
    // For now, return mock data
    return 0;
  }

  /**
   * Helper: Get tenant usage stats
   */
  private async getTenantUsageStats(tenantId: string) {
    // This would aggregate usage data from various sources
    return {
      apiCalls: 0,
      keywords: 0,
      competitors: 0,
      contentAnalyses: 0,
      lastActivity: null,
    };
  }

  /**
   * Helper: Get average users per tenant
   */
  private async getAverageUsersPerTenant(): Promise<number> {
    const result = await this.userTenantRepository
      .createQueryBuilder('ut')
      .select('COUNT(DISTINCT ut.userId) / COUNT(DISTINCT ut.tenantId)', 'average')
      .getRawOne();

    return parseFloat(result?.average || '0');
  }
}
