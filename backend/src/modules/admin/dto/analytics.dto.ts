import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Analytics Filter DTO
 */
export class AnalyticsFilterDto {
  @ApiPropertyOptional({ description: 'Start date for analytics', example: '2024-01-01' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for analytics', example: '2024-12-31' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Time period', enum: ['day', 'week', 'month', 'quarter', 'year'] })
  @IsOptional()
  @IsEnum(['day', 'week', 'month', 'quarter', 'year'])
  period?: 'day' | 'week' | 'month' | 'quarter' | 'year';

  @ApiPropertyOptional({ description: 'Tenant ID for tenant-specific analytics' })
  @IsOptional()
  @IsString()
  tenantId?: string;

  @ApiPropertyOptional({ description: 'Grouping dimension', enum: ['plan', 'region', 'status'] })
  @IsOptional()
  @IsString()
  groupBy?: string;
}

/**
 * Export Analytics DTO
 */
export class ExportAnalyticsDto extends AnalyticsFilterDto {
  @ApiProperty({ description: 'Export type', enum: ['metrics', 'users', 'usage', 'revenue', 'cohorts'] })
  @IsEnum(['metrics', 'users', 'usage', 'revenue', 'cohorts'])
  type: string;

  @ApiProperty({ description: 'Export format', enum: ['csv', 'xlsx', 'json'] })
  @IsEnum(['csv', 'xlsx', 'json'])
  format: 'csv' | 'xlsx' | 'json' = 'csv';
}

/**
 * Platform Metrics Response
 */
export class PlatformMetricsDto {
  @ApiProperty()
  totalUsers: number;

  @ApiProperty()
  activeUsers: number;

  @ApiProperty()
  totalTenants: number;

  @ApiProperty()
  activeTenants: number;

  @ApiProperty()
  totalRevenue: number;

  @ApiProperty()
  mrr: number;

  @ApiProperty()
  arr: number;

  @ApiProperty()
  churnRate: number;

  @ApiProperty()
  averageRevenuePerUser: number;

  @ApiProperty()
  customerLifetimeValue: number;

  @ApiProperty()
  newUsersToday: number;

  @ApiProperty()
  newTenantsToday: number;

  @ApiProperty()
  growthRate: number;

  @ApiProperty()
  timestamp: Date;
}

/**
 * Geographic Distribution DTO
 */
export class GeographicDistributionDto {
  @ApiProperty()
  country: string;

  @ApiProperty()
  countryCode: string;

  @ApiProperty()
  userCount: number;

  @ApiProperty()
  tenantCount: number;

  @ApiProperty()
  revenue: number;

  @ApiProperty()
  percentage: number;
}

/**
 * Cohort Analysis DTO
 */
export class CohortAnalysisDto {
  @ApiProperty()
  cohortMonth: string;

  @ApiProperty()
  cohortSize: number;

  @ApiProperty()
  retention: Record<string, number>;

  @ApiProperty()
  revenue: Record<string, number>;

  @ApiProperty()
  churnRate: number;

  @ApiProperty()
  lifetimeValue: number;
}

/**
 * Funnel Analytics DTO
 */
export class FunnelAnalyticsDto {
  @ApiProperty()
  stage: string;

  @ApiProperty()
  count: number;

  @ApiProperty()
  percentage: number;

  @ApiProperty()
  dropOffRate: number;
}

/**
 * Usage Analytics DTO
 */
export class UsageAnalyticsDto {
  @ApiProperty()
  totalApiCalls: number;

  @ApiProperty()
  totalKeywordTracking: number;

  @ApiProperty()
  totalCompetitorAnalysis: number;

  @ApiProperty()
  totalContentAnalysis: number;

  @ApiProperty()
  averageCallsPerTenant: number;

  @ApiProperty()
  topFeatures: Array<{
    feature: string;
    usage: number;
    percentage: number;
  }>;

  @ApiProperty()
  usageByPlan: Record<string, {
    apiCalls: number;
    features: Record<string, number>;
  }>;
}

/**
 * User Analytics DTO
 */
export class UserAnalyticsDto {
  @ApiProperty()
  totalSignups: number;

  @ApiProperty()
  activatedUsers: number;

  @ApiProperty()
  suspendedUsers: number;

  @ApiProperty()
  deletedUsers: number;

  @ApiProperty()
  averageSessionDuration: number;

  @ApiProperty()
  dailyActiveUsers: number;

  @ApiProperty()
  weeklyActiveUsers: number;

  @ApiProperty()
  monthlyActiveUsers: number;

  @ApiProperty()
  retentionRate: number;

  @ApiProperty()
  signupsBySource: Record<string, number>;

  @ApiProperty()
  usersByRole: Record<string, number>;
}
