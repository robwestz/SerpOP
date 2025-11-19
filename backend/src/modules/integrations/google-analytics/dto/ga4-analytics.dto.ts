import { IsString, IsOptional, IsArray, IsNumber, IsObject, IsEnum, IsDateString, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';

/**
 * GA4 Date Range DTO
 */
export class GA4DateRangeDto {
  @IsString()
  startDate: string; // Format: YYYY-MM-DD or 'today', '7daysAgo', etc.

  @IsString()
  endDate: string; // Format: YYYY-MM-DD or 'today', 'yesterday', etc.
}

/**
 * GA4 Filter DTO
 */
export class GA4FilterDto {
  @IsString()
  fieldName: string;

  @IsEnum(['equals', 'contains', 'starts_with', 'ends_with', 'regex', 'greater_than', 'less_than'])
  operator: string;

  @IsOptional()
  value?: any;
}

/**
 * GA4 Dimension Filter DTO
 */
export class GA4DimensionFilterDto {
  @ValidateNested()
  @Type(() => GA4FilterDto)
  filter: GA4FilterDto;

  @IsOptional()
  @IsEnum(['AND', 'OR'])
  andGroup?: string;
}

/**
 * Run Report DTO
 */
export class RunReportDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  comparisonDateRange?: GA4DateRangeDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dimensions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metrics?: string[];

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GA4FilterDto)
  filters?: GA4FilterDto[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100000)
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;

  @IsOptional()
  @IsArray()
  orderBy?: Array<{
    metric?: { metricName: string };
    dimension?: { dimensionName: string };
    desc?: boolean;
  }>;

  @IsOptional()
  @IsBoolean()
  keepEmptyRows?: boolean;
}

/**
 * Get Metrics DTO
 */
export class GetMetricsDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  comparisonDateRange?: GA4DateRangeDto;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metrics?: string[];
}

/**
 * Get Traffic Sources DTO
 */
export class GetTrafficSourcesDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number;
}

/**
 * Get Top Pages DTO
 */
export class GetTopPagesDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GA4FilterDto)
  filters?: GA4FilterDto[];
}

/**
 * Get Demographics DTO
 */
export class GetDemographicsDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;
}

/**
 * Get User Journeys DTO
 */
export class GetUserJourneysDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GA4FilterDto)
  filters?: GA4FilterDto[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10000)
  limit?: number;
}

/**
 * Get Path Analysis DTO
 */
export class GetPathAnalysisDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsNumber()
  @Min(2)
  @Max(10)
  maxPathLength?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  minSessionCount?: number;

  @IsOptional()
  @IsString()
  startPage?: string;

  @IsOptional()
  @IsString()
  endPage?: string;
}

/**
 * Get Sankey Data DTO
 */
export class GetSankeyDataDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsNumber()
  @Min(5)
  @Max(100)
  maxNodes?: number;

  @IsOptional()
  @IsNumber()
  @Min(1)
  minFlowSize?: number;

  @IsOptional()
  @IsString()
  startPage?: string;
}

/**
 * Get Dropoff Analysis DTO
 */
export class GetDropoffAnalysisDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsString()
  pagePath: string;
}

/**
 * Get Events DTO
 */
export class GetEventsDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GA4FilterDto)
  filters?: GA4FilterDto[];
}

/**
 * Mark As Conversion DTO
 */
export class MarkAsConversionDto {
  @IsString()
  eventName: string;

  @IsOptional()
  @IsEnum(['once_per_event', 'once_per_session'])
  countingMethod?: 'once_per_event' | 'once_per_session';
}

/**
 * Track Event DTO
 */
export class TrackEventDto {
  @IsString()
  eventName: string;

  @IsOptional()
  @IsObject()
  parameters?: Record<string, any>;
}

/**
 * Cohort Analysis DTO
 */
export class CohortAnalysisDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsEnum(['daily', 'weekly', 'monthly'])
  cohortType?: 'daily' | 'weekly' | 'monthly';

  @IsOptional()
  @IsString()
  cohortMetric?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(52)
  retentionWeeks?: number;
}

/**
 * Export Report DTO
 */
export class ExportReportDto extends RunReportDto {
  @IsOptional()
  @IsEnum(['csv', 'xlsx', 'json', 'pdf'])
  format?: 'csv' | 'xlsx' | 'json' | 'pdf';
}
