import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsNumber, IsDate, IsString, IsBoolean, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { UsageFeatureType, UsagePeriodType } from '../entities/usage-tracking.entity';

/**
 * DTO for tracking usage increment
 */
export class TrackUsageDto {
  @ApiProperty({
    enum: UsageFeatureType,
    example: UsageFeatureType.API_CALLS,
    description: 'Feature type to track',
  })
  @IsEnum(UsageFeatureType)
  featureType: UsageFeatureType;

  @ApiProperty({
    example: 1,
    description: 'Amount to increment (default 1)',
    default: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  increment?: number;

  @ApiProperty({
    example: { endpoint: '/api/keywords', method: 'GET' },
    description: 'Additional metadata',
    required: false,
  })
  @IsOptional()
  metadata?: Record<string, any>;
}

/**
 * DTO for getting usage by feature
 */
export class GetUsageByFeatureDto {
  @ApiProperty({
    enum: UsageFeatureType,
    example: UsageFeatureType.KEYWORDS,
    description: 'Feature type',
  })
  @IsEnum(UsageFeatureType)
  featureType: UsageFeatureType;

  @ApiProperty({
    enum: UsagePeriodType,
    example: UsagePeriodType.MONTHLY,
    description: 'Period type',
    required: false,
  })
  @IsOptional()
  @IsEnum(UsagePeriodType)
  periodType?: UsagePeriodType;

  @ApiProperty({
    example: '2024-01-01',
    description: 'Period start date',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  periodStart?: Date;
}

/**
 * DTO for usage report request
 */
export class GetUsageReportDto {
  @ApiProperty({
    example: '2024-01-01',
    description: 'Report start date',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiProperty({
    example: '2024-01-31',
    description: 'Report end date',
    required: false,
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiProperty({
    enum: UsagePeriodType,
    example: UsagePeriodType.MONTHLY,
    description: 'Aggregation period',
    default: UsagePeriodType.MONTHLY,
  })
  @IsOptional()
  @IsEnum(UsagePeriodType)
  periodType?: UsagePeriodType;

  @ApiProperty({
    example: [UsageFeatureType.API_CALLS, UsageFeatureType.KEYWORDS],
    description: 'Specific features to include',
    required: false,
  })
  @IsOptional()
  features?: UsageFeatureType[];

  @ApiProperty({
    example: true,
    description: 'Include predictions',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  includePredictions?: boolean;
}

/**
 * Response DTO for usage by feature
 */
export class UsageByFeatureResponseDto {
  @ApiProperty({ example: UsageFeatureType.KEYWORDS })
  featureType: UsageFeatureType;

  @ApiProperty({ example: 350 })
  currentUsage: number;

  @ApiProperty({ example: 500 })
  usageLimit: number;

  @ApiProperty({ example: 150 })
  remaining: number;

  @ApiProperty({ example: 70.0 })
  usagePercentage: number;

  @ApiProperty({ example: false })
  isUnlimited: boolean;

  @ApiProperty({ example: false })
  isOverLimit: boolean;

  @ApiProperty({ example: '2024-02-01T00:00:00Z' })
  periodStart: Date;

  @ApiProperty({ example: '2024-02-29T23:59:59Z' })
  periodEnd: Date;

  @ApiProperty({ example: 15 })
  daysRemaining: number;

  @ApiProperty({ example: 450 })
  predictedEndOfPeriodUsage: number;

  @ApiProperty({ example: 25.5 })
  averageDailyUsage: number;

  @ApiProperty({ example: 380 })
  peakUsage: number;

  @ApiProperty({ example: '2024-02-15T14:30:00Z' })
  peakUsageTimestamp: Date;
}

/**
 * Response DTO for usage report
 */
export class UsageReportResponseDto {
  @ApiProperty({ example: '2024-01-01T00:00:00Z' })
  reportStart: Date;

  @ApiProperty({ example: '2024-01-31T23:59:59Z' })
  reportEnd: Date;

  @ApiProperty({ example: UsagePeriodType.MONTHLY })
  periodType: UsagePeriodType;

  @ApiProperty({ type: [UsageByFeatureResponseDto] })
  features: UsageByFeatureResponseDto[];

  @ApiProperty({
    example: {
      totalApiCalls: 45000,
      totalKeywords: 350,
      totalProjects: 8,
      mostUsedFeature: UsageFeatureType.API_CALLS,
      leastUsedFeature: UsageFeatureType.CUSTOM_REPORTS,
    },
  })
  summary: {
    totalApiCalls: number;
    totalKeywords: number;
    totalProjects: number;
    mostUsedFeature: UsageFeatureType;
    leastUsedFeature: UsageFeatureType;
    averageUsagePercentage: number;
    featuresNearingLimit: number;
    featuresOverLimit: number;
  };

  @ApiProperty({
    example: {
      recommendations: [
        'Consider upgrading to Business plan for increased API limits',
        'Keywords usage is optimal for your current plan',
      ],
    },
  })
  insights: {
    recommendations: string[];
    warnings: string[];
    trends: {
      featureType: UsageFeatureType;
      trend: 'increasing' | 'decreasing' | 'stable';
      changePercentage: number;
    }[];
  };
}

/**
 * DTO for usage prediction
 */
export class GetUsagePredictionDto {
  @ApiProperty({
    enum: UsageFeatureType,
    example: UsageFeatureType.API_CALLS,
    description: 'Feature to predict',
  })
  @IsEnum(UsageFeatureType)
  featureType: UsageFeatureType;

  @ApiProperty({
    example: 30,
    description: 'Number of days to predict ahead',
    default: 30,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  daysAhead?: number;

  @ApiProperty({
    example: 'linear',
    description: 'Prediction algorithm',
    enum: ['linear', 'exponential', 'moving_average'],
    default: 'linear',
  })
  @IsOptional()
  @IsString()
  algorithm?: 'linear' | 'exponential' | 'moving_average';
}

/**
 * Response DTO for usage prediction
 */
export class UsagePredictionResponseDto {
  @ApiProperty({ example: UsageFeatureType.API_CALLS })
  featureType: UsageFeatureType;

  @ApiProperty({ example: 45000 })
  currentUsage: number;

  @ApiProperty({ example: 50000 })
  usageLimit: number;

  @ApiProperty({ example: 58000 })
  predictedUsage: number;

  @ApiProperty({ example: 116.0 })
  predictedUsagePercentage: number;

  @ApiProperty({ example: true })
  willExceedLimit: boolean;

  @ApiProperty({ example: '2024-02-24' })
  estimatedLimitReachDate: Date | null;

  @ApiProperty({ example: 5 })
  daysUntilLimitReached: number | null;

  @ApiProperty({ example: 1850 })
  averageDailyUsage: number;

  @ApiProperty({ example: 'linear' })
  algorithm: string;

  @ApiProperty({ example: 0.85 })
  confidenceScore: number;

  @ApiProperty({
    example: [
      { date: '2024-02-20', predicted: 50000 },
      { date: '2024-02-25', predicted: 55000 },
      { date: '2024-03-01', predicted: 58000 },
    ],
  })
  predictionTimeline: Array<{
    date: string;
    predicted: number;
  }>;

  @ApiProperty({
    example: {
      recommendation: 'Upgrade to Business plan to avoid overage',
      alternativePlan: SubscriptionPlan.BUSINESS,
      potentialSavings: 150.00,
    },
  })
  recommendation: {
    recommendation: string;
    alternativePlan?: string;
    potentialSavings?: number;
  };
}

/**
 * DTO for checking quota
 */
export class CheckQuotaDto {
  @ApiProperty({
    enum: UsageFeatureType,
    example: UsageFeatureType.KEYWORDS,
    description: 'Feature to check',
  })
  @IsEnum(UsageFeatureType)
  featureType: UsageFeatureType;

  @ApiProperty({
    example: 1,
    description: 'Amount to check (default 1)',
    default: 1,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  amount?: number;
}

/**
 * Response DTO for quota check
 */
export class QuotaCheckResponseDto {
  @ApiProperty({ example: true })
  allowed: boolean;

  @ApiProperty({ example: UsageFeatureType.KEYWORDS })
  featureType: UsageFeatureType;

  @ApiProperty({ example: 350 })
  currentUsage: number;

  @ApiProperty({ example: 500 })
  usageLimit: number;

  @ApiProperty({ example: 150 })
  remaining: number;

  @ApiProperty({ example: 1 })
  requestedAmount: number;

  @ApiProperty({ example: 'Quota available' })
  message: string;

  @ApiProperty({ example: null })
  upgradeRequired: string | null;
}

import { SubscriptionPlan } from '../entities/subscription.entity';
