import { IsString, IsOptional, IsArray, IsBoolean, IsNumber, IsEnum, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { GA4FunnelStepType } from '../entities/ga4-funnel.entity';
import { GA4DateRangeDto, GA4FilterDto } from './ga4-analytics.dto';

/**
 * Funnel Step DTO
 */
export class FunnelStepDto {
  @IsNumber()
  @Min(0)
  order: number;

  @IsString()
  name: string;

  @IsEnum(GA4FunnelStepType)
  type: GA4FunnelStepType;

  @IsObject()
  condition: {
    pagePattern?: string;
    eventName?: string;
    parameters?: Record<string, any>;
  };

  @IsOptional()
  @IsBoolean()
  required?: boolean;
}

/**
 * Create Funnel DTO
 */
export class CreateFunnelDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FunnelStepDto)
  steps: FunnelStepDto[];

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsBoolean()
  openFunnel?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(365)
  completionWindowDays?: number;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GA4FilterDto)
  filters?: GA4FilterDto[];

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Update Funnel DTO
 */
export class UpdateFunnelDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FunnelStepDto)
  steps?: FunnelStepDto[];

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsBoolean()
  openFunnel?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(365)
  completionWindowDays?: number;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GA4FilterDto)
  filters?: GA4FilterDto[];

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Get Funnel Data DTO
 */
export class GetFunnelDataDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsBoolean()
  includeComparison?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  comparisonDateRange?: GA4DateRangeDto;
}

/**
 * Compare Funnel DTO
 */
export class CompareFunnelDto {
  @IsOptional()
  @IsArray()
  segments?: Array<{
    name: string;
    filters: GA4FilterDto[];
  }>;

  @IsOptional()
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  currentRange?: GA4DateRangeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  previousRange?: GA4DateRangeDto;
}
