import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsDate, IsEnum, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { SubscriptionPlan } from '../entities/subscription.entity';

/**
 * Period for analytics
 */
export enum AnalyticsPeriod {
  LAST_7_DAYS = 'last_7_days',
  LAST_30_DAYS = 'last_30_days',
  LAST_90_DAYS = 'last_90_days',
  LAST_6_MONTHS = 'last_6_months',
  LAST_12_MONTHS = 'last_12_months',
  CUSTOM = 'custom',
}

/**
 * DTO for getting subscription metrics
 */
export class GetSubscriptionMetricsDto {
  @ApiProperty({
    enum: AnalyticsPeriod,
    example: AnalyticsPeriod.LAST_30_DAYS,
    description: 'Time period for metrics',
    required: false,
  })
  @IsOptional()
  @IsEnum(AnalyticsPeriod)
  period?: AnalyticsPeriod;

  @ApiProperty({
    example: '2024-01-01',
    description: 'Custom start date',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({
    example: '2024-01-31',
    description: 'Custom end date',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;
}

/**
 * Response DTO for subscription metrics
 */
export class SubscriptionMetricsResponseDto {
  @ApiProperty({ example: 29900.00, description: 'Monthly Recurring Revenue' })
  mrr: number;

  @ApiProperty({ example: 358800.00, description: 'Annual Recurring Revenue' })
  arr: number;

  @ApiProperty({ example: 125, description: 'Total active subscriptions' })
  activeSubscriptions: number;

  @ApiProperty({ example: 15, description: 'New subscriptions in period' })
  newSubscriptions: number;

  @ApiProperty({ example: 8, description: 'Cancelled subscriptions in period' })
  cancelledSubscriptions: number;

  @ApiProperty({ example: 6.4, description: 'Churn rate percentage' })
  churnRate: number;

  @ApiProperty({ example: 12.0, description: 'Growth rate percentage' })
  growthRate: number;

  @ApiProperty({ example: 239.20, description: 'Average revenue per user' })
  arpu: number;

  @ApiProperty({ example: 2850.50, description: 'Customer lifetime value' })
  ltv: number;

  @ApiProperty({ example: 8.5, description: 'Average subscription duration in months' })
  averageSubscriptionDuration: number;

  @ApiProperty({
    example: {
      free: 45,
      pro: 50,
      business: 25,
      enterprise: 4,
      white_label: 1,
    },
  })
  subscriptionsByPlan: Record<string, number>;

  @ApiProperty({
    example: {
      monthly: 85,
      yearly: 40,
    },
  })
  subscriptionsByBillingCycle: Record<string, number>;

  @ApiProperty({
    example: [
      { date: '2024-01-01', value: 28500 },
      { date: '2024-01-15', value: 29200 },
      { date: '2024-01-31', value: 29900 },
    ],
  })
  mrrTrend: Array<{ date: string; value: number }>;

  @ApiProperty({
    example: {
      upgrades: 12,
      downgrades: 5,
      netChange: 7,
      expansionMrr: 3500,
      contractionMrr: 1200,
    },
  })
  planChanges: {
    upgrades: number;
    downgrades: number;
    netChange: number;
    expansionMrr: number;
    contractionMrr: number;
  };
}

/**
 * DTO for cohort analysis
 */
export class GetCohortAnalysisDto {
  @ApiProperty({
    example: '2024-01-01',
    description: 'Cohort start date',
  })
  @Type(() => Date)
  @IsDate()
  cohortStart: Date;

  @ApiProperty({
    example: 12,
    description: 'Number of periods to analyze',
    default: 12,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  periods?: number;

  @ApiProperty({
    example: 'month',
    description: 'Period granularity',
    enum: ['day', 'week', 'month'],
    default: 'month',
  })
  @IsOptional()
  @IsEnum(['day', 'week', 'month'])
  periodGranularity?: 'day' | 'week' | 'month';
}

/**
 * Response DTO for cohort analysis
 */
export class CohortAnalysisResponseDto {
  @ApiProperty({ example: '2024-01' })
  cohortName: string;

  @ApiProperty({ example: '2024-01-01' })
  cohortStart: Date;

  @ApiProperty({ example: 45 })
  cohortSize: number;

  @ApiProperty({
    example: [
      { period: 0, retainedUsers: 45, retentionRate: 100 },
      { period: 1, retainedUsers: 42, retentionRate: 93.3 },
      { period: 2, retainedUsers: 40, retentionRate: 88.9 },
    ],
  })
  retentionByPeriod: Array<{
    period: number;
    retainedUsers: number;
    retentionRate: number;
    revenue: number;
  }>;

  @ApiProperty({ example: 85.5 })
  averageRetentionRate: number;

  @ApiProperty({ example: 2850.50 })
  cohortLtv: number;

  @ApiProperty({ example: 63.33 })
  cohortArpu: number;

  @ApiProperty({ example: 9.5 })
  averageLifetimeMonths: number;
}

/**
 * DTO for retention analysis
 */
export class GetRetentionAnalysisDto {
  @ApiProperty({
    enum: AnalyticsPeriod,
    example: AnalyticsPeriod.LAST_12_MONTHS,
    description: 'Analysis period',
    default: AnalyticsPeriod.LAST_12_MONTHS,
  })
  @IsOptional()
  @IsEnum(AnalyticsPeriod)
  period?: AnalyticsPeriod;

  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.PRO,
    description: 'Filter by plan',
    required: false,
  })
  @IsOptional()
  @IsEnum(SubscriptionPlan)
  plan?: SubscriptionPlan;
}

/**
 * Response DTO for retention analysis
 */
export class RetentionAnalysisResponseDto {
  @ApiProperty({ example: 88.5 })
  overallRetentionRate: number;

  @ApiProperty({ example: 11.5 })
  overallChurnRate: number;

  @ApiProperty({
    example: {
      free: 65.0,
      pro: 85.5,
      business: 92.3,
      enterprise: 97.8,
      white_label: 100.0,
    },
  })
  retentionByPlan: Record<string, number>;

  @ApiProperty({
    example: {
      monthly: 82.5,
      yearly: 95.8,
    },
  })
  retentionByBillingCycle: Record<string, number>;

  @ApiProperty({
    example: [
      { month: '2024-01', retentionRate: 85.0, churnRate: 15.0 },
      { month: '2024-02', retentionRate: 88.5, churnRate: 11.5 },
    ],
  })
  retentionTrend: Array<{
    month: string;
    retentionRate: number;
    churnRate: number;
    activeUsers: number;
  }>;

  @ApiProperty({
    example: {
      month_1: 95.0,
      month_3: 88.0,
      month_6: 82.0,
      month_12: 75.0,
    },
  })
  retentionByTenure: Record<string, number>;

  @ApiProperty({
    example: [
      { reason: 'Too expensive', count: 15, percentage: 37.5 },
      { reason: 'Switching to competitor', count: 10, percentage: 25.0 },
      { reason: 'No longer needed', count: 8, percentage: 20.0 },
    ],
  })
  cancellationReasons: Array<{
    reason: string;
    count: number;
    percentage: number;
  }>;

  @ApiProperty({
    example: {
      recommendation: 'Focus on improving month 3-6 retention',
      insights: [
        'Enterprise customers have the highest retention',
        'Yearly billing shows 13% better retention than monthly',
      ],
    },
  })
  insights: {
    recommendation: string;
    insights: string[];
    riskFactors: string[];
  };
}

/**
 * DTO for LTV calculation
 */
export class GetLtvCalculationDto {
  @ApiProperty({
    enum: SubscriptionPlan,
    example: SubscriptionPlan.PRO,
    description: 'Plan to calculate LTV for',
    required: false,
  })
  @IsOptional()
  @IsEnum(SubscriptionPlan)
  plan?: SubscriptionPlan;

  @ApiProperty({
    example: 12,
    description: 'Number of months to analyze',
    default: 12,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  analysisMonths?: number;
}

/**
 * Response DTO for LTV calculation
 */
export class LtvCalculationResponseDto {
  @ApiProperty({ example: 2850.50 })
  overallLtv: number;

  @ApiProperty({ example: 239.20 })
  overallArpu: number;

  @ApiProperty({
    example: {
      free: 0,
      pro: 1680.00,
      business: 5370.00,
      enterprise: 17982.00,
      white_label: 35982.00,
    },
  })
  ltvByPlan: Record<string, number>;

  @ApiProperty({
    example: {
      free: 0,
      pro: 99.00,
      business: 299.00,
      enterprise: 999.00,
      white_label: 1999.00,
    },
  })
  arpuByPlan: Record<string, number>;

  @ApiProperty({ example: 8.5 })
  averageLifetimeMonths: number;

  @ApiProperty({ example: 11.5 })
  churnRate: number;

  @ApiProperty({ example: 150.00 })
  averageCustomerAcquisitionCost: number;

  @ApiProperty({ example: 19.0 })
  ltvToCacRatio: number;

  @ApiProperty({ example: 6.5 })
  paybackPeriodMonths: number;

  @ApiProperty({
    example: {
      calculations: {
        ltv: 'ARPU * Average Lifetime Months',
        averageLifetime: '1 / Churn Rate',
        ltvCacRatio: 'LTV / CAC',
      },
      assumptions: {
        churnRate: 0.115,
        discountRate: 0.0,
      },
    },
  })
  methodology: {
    calculations: Record<string, string>;
    assumptions: Record<string, number>;
    notes: string[];
  };
}
