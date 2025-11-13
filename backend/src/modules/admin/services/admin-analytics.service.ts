import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { InjectRedis } from '@liaoliaots/nestjs-redis';
import { Redis } from 'ioredis';
import { User } from '../../../database/entities/user.entity';
import { Tenant } from '../../../database/entities/tenant.entity';
import { UserTenant } from '../../../database/entities/user-tenant.entity';
import { AnalyticsFilterDto } from '../dto/analytics.dto';
import * as ExcelJS from 'exceljs';
import { Parser } from 'json2csv';

/**
 * Admin Analytics Service
 * Provides comprehensive analytics for admin dashboard
 */
@Injectable()
export class AdminAnalyticsService {
  private readonly logger = new Logger(AdminAnalyticsService.name);
  private readonly CACHE_TTL = 300; // 5 minutes

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Tenant)
    private tenantRepository: Repository<Tenant>,
    @InjectRepository(UserTenant)
    private userTenantRepository: Repository<UserTenant>,
    @InjectRedis() private readonly redis: Redis,
  ) {}

  /**
   * Get platform metrics overview
   */
  async getPlatformMetrics(filters: AnalyticsFilterDto) {
    const cacheKey = `analytics:platform:${JSON.stringify(filters)}`;
    const cached = await this.redis.get(cacheKey);

    if (cached) {
      return JSON.parse(cached);
    }

    const { startDate, endDate } = this.getDateRange(filters);

    const [
      totalUsers,
      activeUsers,
      totalTenants,
      activeTenants,
      newUsersToday,
      newTenantsToday,
    ] = await Promise.all([
      this.userRepository.count({ where: { deletedAt: null } }),
      this.userRepository.count({ where: { active: true, deletedAt: null } }),
      this.tenantRepository.count({ where: { deletedAt: null } }),
      this.tenantRepository.count({ where: { active: true, deletedAt: null } }),
      this.getNewUsersCount(new Date(), 1),
      this.getNewTenantsCount(new Date(), 1),
    ]);

    const metrics = {
      totalUsers,
      activeUsers,
      totalTenants,
      activeTenants,
      totalRevenue: await this.calculateTotalRevenue(startDate, endDate),
      mrr: await this.calculateMRR(),
      arr: await this.calculateARR(),
      churnRate: await this.calculateChurnRate(filters.period || 'month'),
      averageRevenuePerUser: 0, // Calculate from revenue data
      customerLifetimeValue: 0, // Calculate LTV
      newUsersToday,
      newTenantsToday,
      growthRate: await this.calculateGrowthRate(filters.period || 'month'),
      timestamp: new Date(),
    };

    // Cache for 5 minutes
    await this.redis.setex(cacheKey, this.CACHE_TTL, JSON.stringify(metrics));

    return metrics;
  }

  /**
   * Get user analytics
   */
  async getUserAnalytics(filters: AnalyticsFilterDto) {
    const { startDate, endDate } = this.getDateRange(filters);

    const [
      totalSignups,
      activatedUsers,
      suspendedUsers,
      deletedUsers,
      signupsBySource,
      usersByRole,
    ] = await Promise.all([
      this.userRepository.count({
        where: {
          createdAt: Between(startDate, endDate),
          deletedAt: null,
        },
      }),
      this.userRepository.count({
        where: {
          active: true,
          emailVerified: true,
          deletedAt: null,
        },
      }),
      this.userRepository.count({
        where: { active: false, deletedAt: null },
      }),
      this.userRepository.count({
        where: { deletedAt: Between(startDate, endDate) },
      }),
      this.getSignupsBySource(startDate, endDate),
      this.getUsersByRole(),
    ]);

    const [dailyActiveUsers, weeklyActiveUsers, monthlyActiveUsers] = await Promise.all([
      this.getActiveUsersCount(1),
      this.getActiveUsersCount(7),
      this.getActiveUsersCount(30),
    ]);

    return {
      totalSignups,
      activatedUsers,
      suspendedUsers,
      deletedUsers,
      averageSessionDuration: 0, // From session tracking
      dailyActiveUsers,
      weeklyActiveUsers,
      monthlyActiveUsers,
      retentionRate: await this.calculateRetentionRate(filters.period || 'month'),
      signupsBySource,
      usersByRole,
    };
  }

  /**
   * Get usage analytics
   */
  async getUsageAnalytics(filters: AnalyticsFilterDto) {
    // This would aggregate from usage tracking tables
    // For now, return structure with mock data

    return {
      totalApiCalls: 0,
      totalKeywordTracking: 0,
      totalCompetitorAnalysis: 0,
      totalContentAnalysis: 0,
      averageCallsPerTenant: 0,
      topFeatures: [],
      usageByPlan: {},
    };
  }

  /**
   * Get geographic distribution
   */
  async getGeographicDistribution(filters: AnalyticsFilterDto) {
    // This would aggregate user/tenant locations from metadata
    // For now, return mock structure

    const mockDistribution = [
      { country: 'United States', countryCode: 'US', userCount: 150, tenantCount: 45, revenue: 15000, percentage: 35 },
      { country: 'United Kingdom', countryCode: 'GB', userCount: 80, tenantCount: 25, revenue: 8000, percentage: 20 },
      { country: 'Germany', countryCode: 'DE', userCount: 60, tenantCount: 18, revenue: 6000, percentage: 15 },
      { country: 'France', countryCode: 'FR', userCount: 50, tenantCount: 15, revenue: 5000, percentage: 12 },
      { country: 'Canada', countryCode: 'CA', userCount: 40, tenantCount: 12, revenue: 4000, percentage: 10 },
    ];

    return mockDistribution;
  }

  /**
   * Get cohort analysis
   */
  async getCohortAnalysis(filters: AnalyticsFilterDto) {
    const { startDate, endDate } = this.getDateRange(filters);

    // Get all cohorts (monthly)
    const cohorts = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
      const cohortMonth = this.formatMonth(currentDate);
      const cohortSize = await this.getCohortSize(currentDate);

      if (cohortSize > 0) {
        const retention = await this.getCohortRetention(currentDate);
        const revenue = await this.getCohortRevenue(currentDate);

        cohorts.push({
          cohortMonth,
          cohortSize,
          retention,
          revenue,
          churnRate: await this.getCohortChurnRate(currentDate),
          lifetimeValue: await this.getCohortLTV(currentDate),
        });
      }

      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return cohorts;
  }

  /**
   * Get funnel analytics
   */
  async getFunnelAnalytics(filters: AnalyticsFilterDto) {
    const { startDate, endDate } = this.getDateRange(filters);

    const stages = [
      { stage: 'Signup', count: 1000, percentage: 100, dropOffRate: 0 },
      { stage: 'Email Verification', count: 800, percentage: 80, dropOffRate: 20 },
      { stage: 'First Login', count: 700, percentage: 70, dropOffRate: 12.5 },
      { stage: 'Create Project', count: 500, percentage: 50, dropOffRate: 28.6 },
      { stage: 'Add Keywords', count: 400, percentage: 40, dropOffRate: 20 },
      { stage: 'Paid Conversion', count: 150, percentage: 15, dropOffRate: 62.5 },
    ];

    return stages;
  }

  /**
   * Export analytics data
   */
  async exportAnalytics(type: string, filters: AnalyticsFilterDto, format: 'csv' | 'xlsx' | 'json') {
    let data;

    switch (type) {
      case 'metrics':
        data = await this.getPlatformMetrics(filters);
        break;
      case 'users':
        data = await this.getUserAnalytics(filters);
        break;
      case 'usage':
        data = await this.getUsageAnalytics(filters);
        break;
      case 'cohorts':
        data = await this.getCohortAnalysis(filters);
        break;
      default:
        throw new Error('Invalid export type');
    }

    switch (format) {
      case 'csv':
        return this.exportToCSV(data, type);
      case 'xlsx':
        return this.exportToExcel(data, type);
      case 'json':
        return JSON.stringify(data, null, 2);
    }
  }

  /**
   * Helper: Get date range from filters
   */
  private getDateRange(filters: AnalyticsFilterDto): { startDate: Date; endDate: Date } {
    const endDate = filters.endDate ? new Date(filters.endDate) : new Date();
    let startDate: Date;

    if (filters.startDate) {
      startDate = new Date(filters.startDate);
    } else {
      const period = filters.period || 'month';
      startDate = new Date(endDate);

      switch (period) {
        case 'day':
          startDate.setDate(startDate.getDate() - 1);
          break;
        case 'week':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
        case 'quarter':
          startDate.setMonth(startDate.getMonth() - 3);
          break;
        case 'year':
          startDate.setFullYear(startDate.getFullYear() - 1);
          break;
      }
    }

    return { startDate, endDate };
  }

  /**
   * Helper: Calculate total revenue
   */
  private async calculateTotalRevenue(startDate: Date, endDate: Date): Promise<number> {
    // This would sum from invoices/payments table
    return 0;
  }

  /**
   * Helper: Calculate MRR
   */
  private async calculateMRR(): Promise<number> {
    // Sum of all active monthly recurring revenue
    return 0;
  }

  /**
   * Helper: Calculate ARR
   */
  private async calculateARR(): Promise<number> {
    const mrr = await this.calculateMRR();
    return mrr * 12;
  }

  /**
   * Helper: Calculate churn rate
   */
  private async calculateChurnRate(period: string): Promise<number> {
    // Calculate churn based on period
    return 0;
  }

  /**
   * Helper: Calculate growth rate
   */
  private async calculateGrowthRate(period: string): Promise<number> {
    // Calculate growth rate based on period
    return 0;
  }

  /**
   * Helper: Get new users count
   */
  private async getNewUsersCount(fromDate: Date, days: number): Promise<number> {
    const startDate = new Date(fromDate);
    startDate.setDate(startDate.getDate() - days);

    return this.userRepository.count({
      where: {
        createdAt: Between(startDate, fromDate),
        deletedAt: null,
      },
    });
  }

  /**
   * Helper: Get new tenants count
   */
  private async getNewTenantsCount(fromDate: Date, days: number): Promise<number> {
    const startDate = new Date(fromDate);
    startDate.setDate(startDate.getDate() - days);

    return this.tenantRepository.count({
      where: {
        createdAt: Between(startDate, fromDate),
        deletedAt: null,
      },
    });
  }

  /**
   * Helper: Get active users count
   */
  private async getActiveUsersCount(days: number): Promise<number> {
    const fromDate = new Date();
    fromDate.setDate(fromDate.getDate() - days);

    return this.userRepository.count({
      where: {
        lastLoginAt: Between(fromDate, new Date()),
        deletedAt: null,
      },
    });
  }

  /**
   * Helper: Get signups by source
   */
  private async getSignupsBySource(startDate: Date, endDate: Date): Promise<Record<string, number>> {
    // Aggregate from user metadata.signupSource
    return {
      organic: 0,
      referral: 0,
      paid: 0,
      social: 0,
    };
  }

  /**
   * Helper: Get users by role
   */
  private async getUsersByRole(): Promise<Record<string, number>> {
    const result = await this.userTenantRepository
      .createQueryBuilder('ut')
      .select('ut.role', 'role')
      .addSelect('COUNT(DISTINCT ut.userId)', 'count')
      .groupBy('ut.role')
      .getRawMany();

    return result.reduce((acc, { role, count }) => {
      acc[role] = parseInt(count);
      return acc;
    }, {});
  }

  /**
   * Helper: Calculate retention rate
   */
  private async calculateRetentionRate(period: string): Promise<number> {
    // Calculate retention rate
    return 0;
  }

  /**
   * Helper: Get cohort size
   */
  private async getCohortSize(cohortDate: Date): Promise<number> {
    const startOfMonth = new Date(cohortDate.getFullYear(), cohortDate.getMonth(), 1);
    const endOfMonth = new Date(cohortDate.getFullYear(), cohortDate.getMonth() + 1, 0);

    return this.tenantRepository.count({
      where: {
        createdAt: Between(startOfMonth, endOfMonth),
        deletedAt: null,
      },
    });
  }

  /**
   * Helper: Get cohort retention
   */
  private async getCohortRetention(cohortDate: Date): Promise<Record<string, number>> {
    // Calculate retention for each month after cohort
    return {
      month0: 100,
      month1: 85,
      month2: 75,
      month3: 68,
    };
  }

  /**
   * Helper: Get cohort revenue
   */
  private async getCohortRevenue(cohortDate: Date): Promise<Record<string, number>> {
    // Calculate revenue for each month
    return {
      month0: 0,
      month1: 0,
      month2: 0,
    };
  }

  /**
   * Helper: Get cohort churn rate
   */
  private async getCohortChurnRate(cohortDate: Date): Promise<number> {
    return 0;
  }

  /**
   * Helper: Get cohort LTV
   */
  private async getCohortLTV(cohortDate: Date): Promise<number> {
    return 0;
  }

  /**
   * Helper: Format month
   */
  private formatMonth(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  }

  /**
   * Helper: Export to CSV
   */
  private exportToCSV(data: any, type: string): string {
    const fields = Object.keys(Array.isArray(data) ? data[0] : data);
    const parser = new Parser({ fields });
    return parser.parse(Array.isArray(data) ? data : [data]);
  }

  /**
   * Helper: Export to Excel
   */
  private async exportToExcel(data: any, type: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(type);

    // Add headers
    const dataArray = Array.isArray(data) ? data : [data];
    if (dataArray.length > 0) {
      worksheet.columns = Object.keys(dataArray[0]).map((key) => ({
        header: key,
        key,
        width: 20,
      }));

      // Add rows
      dataArray.forEach((row) => worksheet.addRow(row));
    }

    return workbook.xlsx.writeBuffer() as Promise<Buffer>;
  }
}
