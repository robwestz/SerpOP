import { IsString, IsNumber, IsOptional, IsBoolean, IsObject, IsEnum, IsArray, IsDateString } from 'class-validator';

/**
 * Analytics DTOs
 * Data Transfer Objects for analytics events
 */

/**
 * Metric type enum
 */
export enum MetricType {
  TRAFFIC = 'traffic',
  RANKING = 'ranking',
  BACKLINKS = 'backlinks',
  CONVERSIONS = 'conversions',
  ENGAGEMENT = 'engagement',
  PERFORMANCE = 'performance',
  REVENUE = 'revenue',
}

/**
 * Time range enum
 */
export enum TimeRange {
  REALTIME = 'realtime',
  HOUR = 'hour',
  DAY = 'day',
  WEEK = 'week',
  MONTH = 'month',
}

/**
 * Subscribe to metric updates DTO
 */
export class SubscribeMetricsDto {
  @IsArray()
  @IsString({ each: true })
  metricIds: string[];

  @IsOptional()
  @IsEnum(TimeRange)
  timeRange?: TimeRange;

  @IsOptional()
  @IsObject()
  filters?: Record<string, any>;
}

/**
 * Metric update DTO
 */
export class MetricUpdateDto {
  @IsString()
  metricId: string;

  @IsString()
  metricName: string;

  @IsEnum(MetricType)
  metricType: MetricType;

  @IsNumber()
  value: number;

  @IsOptional()
  @IsNumber()
  previousValue?: number;

  @IsOptional()
  @IsNumber()
  change?: number;

  @IsOptional()
  @IsNumber()
  changePercentage?: number;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsDateString()
  timestamp?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Ranking change DTO
 */
export class RankingChangeDto {
  @IsString()
  keywordId: string;

  @IsString()
  keyword: string;

  @IsNumber()
  currentPosition: number;

  @IsNumber()
  previousPosition: number;

  @IsNumber()
  change: number;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  searchEngine?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsDateString()
  timestamp?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Traffic spike DTO
 */
export class TrafficSpikeDto {
  @IsString()
  sourceId: string;

  @IsString()
  sourceName: string;

  @IsNumber()
  currentTraffic: number;

  @IsNumber()
  normalTraffic: number;

  @IsNumber()
  spikePercentage: number;

  @IsOptional()
  @IsString()
  url?: string;

  @IsOptional()
  @IsString()
  trafficSource?: string;

  @IsOptional()
  @IsDateString()
  detectedAt?: string;

  @IsOptional()
  @IsObject()
  breakdown?: {
    organic?: number;
    direct?: number;
    referral?: number;
    social?: number;
    paid?: number;
  };

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Goal completion DTO
 */
export class GoalCompletionDto {
  @IsString()
  goalId: string;

  @IsString()
  goalName: string;

  @IsString()
  goalType: string;

  @IsNumber()
  targetValue: number;

  @IsNumber()
  currentValue: number;

  @IsNumber()
  completionPercentage: number;

  @IsBoolean()
  isCompleted: boolean;

  @IsOptional()
  @IsDateString()
  completedAt?: string;

  @IsOptional()
  @IsDateString()
  deadline?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Subscribe to dashboard DTO
 */
export class SubscribeDashboardDto {
  @IsString()
  dashboardId: string;

  @IsOptional()
  @IsArray()
  @IsEnum(MetricType, { each: true })
  metricTypes?: MetricType[];

  @IsOptional()
  @IsEnum(TimeRange)
  timeRange?: TimeRange;

  @IsOptional()
  @IsNumber()
  refreshInterval?: number; // In seconds
}

/**
 * Unsubscribe from metrics DTO
 */
export class UnsubscribeMetricsDto {
  @IsArray()
  @IsString({ each: true })
  metricIds: string[];
}

/**
 * Request metric snapshot DTO
 */
export class RequestMetricSnapshotDto {
  @IsString()
  metricId: string;

  @IsOptional()
  @IsEnum(TimeRange)
  timeRange?: TimeRange;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}

/**
 * Live dashboard data DTO
 */
export class LiveDashboardDataDto {
  @IsString()
  dashboardId: string;

  @IsArray()
  @IsObject({ each: true })
  metrics: MetricUpdateDto[];

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  rankings?: RankingChangeDto[];

  @IsOptional()
  @IsArray()
  @IsObject({ each: true })
  trafficSpikes?: TrafficSpikeDto[];

  @IsOptional()
  @IsDateString()
  timestamp?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
