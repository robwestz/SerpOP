import { IsOptional, IsDate, IsString, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

/**
 * Get Cost Breakdown Request DTO
 */
export class GetCostBreakdownRequestDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @ApiPropertyOptional({ enum: ['category', 'subcategory', 'feature'], default: 'category' })
  @IsOptional()
  @IsString()
  groupBy?: 'category' | 'subcategory' | 'feature';
}

/**
 * Cost Breakdown Item DTO
 */
export class CostBreakdownItemDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  category: string;

  @ApiPropertyOptional()
  subcategory?: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  percentage: number;

  @ApiProperty()
  description: string;

  @ApiPropertyOptional()
  unit?: string;

  @ApiPropertyOptional()
  quantity?: number;

  @ApiPropertyOptional()
  unitPrice?: number;
}

/**
 * Cost Breakdown DTO
 */
export class CostBreakdownDto {
  @ApiProperty()
  period: {
    start: Date;
    end: Date;
  };

  @ApiProperty()
  totalAmount: number;

  @ApiProperty()
  currency: string;

  @ApiProperty({ type: [CostBreakdownItemDto] })
  items: CostBreakdownItemDto[];

  @ApiProperty()
  breakdown: {
    subscriptionCosts: number;
    usageBasedCosts: number;
    additionalFeatures: number;
    taxes: number;
    credits: number;
  };
}

/**
 * Monthly Cost Data DTO
 */
export class MonthlyCostDataDto {
  @ApiProperty()
  month: string;

  @ApiProperty()
  year: number;

  @ApiProperty()
  totalCost: number;

  @ApiProperty()
  subscriptionCost: number;

  @ApiProperty()
  usageCost: number;

  @ApiProperty()
  additionalCosts: number;

  @ApiProperty()
  date: Date;
}

/**
 * Cost Projection DTO
 */
export class CostProjectionDto {
  @ApiProperty()
  currentMonthEstimate: number;

  @ApiProperty()
  nextMonthProjection: number;

  @ApiProperty()
  quarterProjection: number;

  @ApiProperty()
  yearProjection: number;

  @ApiProperty()
  confidence: number;

  @ApiProperty({ type: [String] })
  factors: string[];
}

/**
 * Cost Optimization Tip DTO
 */
export class CostOptimizationTipDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  category: string;

  @ApiProperty()
  title: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  potentialSavings: number;

  @ApiProperty({ enum: ['low', 'medium', 'high'] })
  implementationEffort: 'low' | 'medium' | 'high';

  @ApiProperty({ enum: ['low', 'medium', 'high'] })
  priority: 'low' | 'medium' | 'high';

  @ApiPropertyOptional()
  actionUrl?: string;
}

/**
 * Get Cost Breakdown Response DTO
 */
export class GetCostBreakdownResponseDto {
  @ApiProperty({ type: CostBreakdownDto })
  breakdown: CostBreakdownDto;

  @ApiProperty({ type: [MonthlyCostDataDto] })
  monthlyData: MonthlyCostDataDto[];

  @ApiProperty({ type: CostProjectionDto })
  projection: CostProjectionDto;

  @ApiProperty({ type: [CostOptimizationTipDto] })
  optimizationTips: CostOptimizationTipDto[];
}

/**
 * Monthly Cost Summary Response DTO
 */
export class MonthlyCostSummaryResponseDto {
  @ApiProperty()
  month: string;

  @ApiProperty()
  year: number;

  @ApiProperty()
  totalCost: number;

  @ApiProperty()
  breakdown: Record<string, number>;
}

/**
 * Cost Projections Response DTO
 */
export class CostProjectionsResponseDto {
  @ApiProperty()
  currentMonth: number;

  @ApiProperty()
  nextMonth: number;

  @ApiProperty()
  quarter: number;

  @ApiProperty()
  year: number;
}

/**
 * Cost Comparison Request DTO
 */
export class CostComparisonRequestDto {
  @ApiProperty()
  @Type(() => Date)
  @IsDate()
  period1Start: Date;

  @ApiProperty()
  @Type(() => Date)
  @IsDate()
  period1End: Date;

  @ApiProperty()
  @Type(() => Date)
  @IsDate()
  period2Start: Date;

  @ApiProperty()
  @Type(() => Date)
  @IsDate()
  period2End: Date;
}
