import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
  IsEnum,
  IsArray,
  IsInt,
  Min,
  Max,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class GSCPerformanceRequestDto {
  @ApiProperty({ description: 'Start date (YYYY-MM-DD)' })
  @IsDateString()
  @IsNotEmpty()
  startDate: string;

  @ApiProperty({ description: 'End date (YYYY-MM-DD)' })
  @IsDateString()
  @IsNotEmpty()
  endDate: string;

  @ApiPropertyOptional({ description: 'Dimensions to group by', isArray: true, enum: ['query', 'page', 'country', 'device', 'searchAppearance', 'date'] })
  @IsArray()
  @IsOptional()
  dimensions?: string[];

  @ApiPropertyOptional({ description: 'Search type', enum: ['web', 'image', 'video', 'news'] })
  @IsEnum(['web', 'image', 'video', 'news'])
  @IsOptional()
  searchType?: string;

  @ApiPropertyOptional({ description: 'Row limit', minimum: 1, maximum: 25000 })
  @IsInt()
  @Min(1)
  @Max(25000)
  @IsOptional()
  rowLimit?: number;

  @ApiPropertyOptional({ description: 'Dimension filters' })
  @IsArray()
  @IsOptional()
  filters?: Array<{
    dimension: string;
    operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'includingRegex' | 'excludingRegex';
    expression: string;
  }>;
}

export class GSCPerformanceComparisonDto {
  @ApiProperty({ description: 'Current period' })
  @IsObject()
  @Type(() => DateRangeDto)
  currentRange: DateRangeDto;

  @ApiProperty({ description: 'Previous period' })
  @IsObject()
  @Type(() => DateRangeDto)
  previousRange: DateRangeDto;

  @ApiPropertyOptional({ description: 'Dimensions to compare', isArray: true })
  @IsArray()
  @IsOptional()
  dimensions?: string[];

  @ApiPropertyOptional({ description: 'Filters' })
  @IsArray()
  @IsOptional()
  filters?: any[];
}

export class DateRangeDto {
  @ApiProperty()
  @IsDateString()
  start: string;

  @ApiProperty()
  @IsDateString()
  end: string;
}

export class GSCIndexStatusRequestDto {
  @ApiPropertyOptional({ description: 'Include detailed breakdown' })
  @IsOptional()
  includeDetails?: boolean;
}

export class GSCRequestIndexingDto {
  @ApiProperty({ description: 'URLs to request indexing for', isArray: true })
  @IsArray()
  @IsNotEmpty()
  urls: string[];
}

export class GSCInspectUrlDto {
  @ApiProperty({ description: 'URL to inspect' })
  @IsString()
  @IsNotEmpty()
  url: string;
}

export class GSCAnalyzeQueryDto {
  @ApiProperty({ description: 'Query to analyze' })
  @IsString()
  @IsNotEmpty()
  query: string;

  @ApiProperty({ description: 'Date range for analysis' })
  @IsObject()
  @Type(() => DateRangeDto)
  dateRange: DateRangeDto;
}

export class GSCRelatedQueriesDto {
  @ApiProperty({ description: 'Base query' })
  @IsString()
  @IsNotEmpty()
  query: string;

  @ApiPropertyOptional({ description: 'Maximum results', default: 20 })
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  limit?: number;
}

export class GSCSitemapDto {
  @ApiProperty({ description: 'Sitemap URL' })
  @IsString()
  @IsNotEmpty()
  sitemapUrl: string;
}

export class GSCTestRobotsTxtDto {
  @ApiProperty({ description: 'URLs to test', isArray: true })
  @IsArray()
  @IsNotEmpty()
  urls: string[];

  @ApiPropertyOptional({ description: 'User agent', default: 'Googlebot' })
  @IsString()
  @IsOptional()
  userAgent?: string;
}

export class GSCExportDto {
  @ApiProperty({ description: 'Performance request parameters' })
  @IsObject()
  @Type(() => GSCPerformanceRequestDto)
  request: GSCPerformanceRequestDto;

  @ApiPropertyOptional({ description: 'Export format', enum: ['csv', 'xlsx', 'json'] })
  @IsEnum(['csv', 'xlsx', 'json'])
  @IsOptional()
  format?: string;
}
