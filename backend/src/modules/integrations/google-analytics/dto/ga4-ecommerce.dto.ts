import { IsOptional, IsNumber, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { GA4DateRangeDto } from './ga4-analytics.dto';

/**
 * Get E-commerce Metrics DTO
 */
export class GetEcommerceMetricsDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  comparisonDateRange?: GA4DateRangeDto;
}

/**
 * Get Top Products DTO
 */
export class GetTopProductsDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number;

  @IsOptional()
  @IsEnum(['revenue', 'quantity', 'views'])
  orderBy?: 'revenue' | 'quantity' | 'views';
}

/**
 * Get Transactions DTO
 */
export class GetTransactionsDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(10000)
  limit?: number;

  @IsOptional()
  @IsBoolean()
  includeItems?: boolean;
}

/**
 * Get Product Performance DTO
 */
export class GetProductPerformanceDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsString()
  productId?: string;

  @IsOptional()
  @IsString()
  productCategory?: string;
}

/**
 * Get Shopping Behavior DTO
 */
export class GetShoppingBehaviorDto {
  @ValidateNested()
  @Type(() => GA4DateRangeDto)
  dateRange: GA4DateRangeDto;

  @IsOptional()
  @IsBoolean()
  includeCartAbandonment?: boolean;
}
