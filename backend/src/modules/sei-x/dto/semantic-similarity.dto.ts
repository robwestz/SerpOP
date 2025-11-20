import { IsString, IsArray, IsOptional, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for semantic similarity calculation
 */
export class SemanticSimilarityDto {
  @ApiProperty({
    description: 'First text for comparison',
    example: 'best SEO tools for 2024',
  })
  @IsString()
  text1: string;

  @ApiProperty({
    description: 'Second text for comparison',
    example: 'top SEO software this year',
  })
  @IsString()
  text2: string;

  @ApiPropertyOptional({
    description: 'Language code',
    example: 'en',
    default: 'en',
  })
  @IsOptional()
  @IsString()
  language?: string;
}

/**
 * DTO for batch similarity calculation
 */
export class BatchSimilarityDto {
  @ApiProperty({
    description: 'Query text to compare against',
    example: 'SEO best practices',
  })
  @IsString()
  query: string;

  @ApiProperty({
    description: 'List of texts to compare with query',
    example: ['SEO tips', 'search engine optimization guide', 'link building strategies'],
    isArray: true,
  })
  @IsArray()
  @IsString({ each: true })
  candidates: string[];

  @ApiPropertyOptional({
    description: 'Minimum similarity threshold (0-1)',
    example: 0.5,
    default: 0.0,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  threshold?: number;

  @ApiPropertyOptional({
    description: 'Maximum number of results to return',
    example: 10,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  maxResults?: number;
}

/**
 * Response DTO for similarity results
 */
export class SimilarityResultDto {
  @ApiProperty({
    description: 'Similarity score (0-1)',
    example: 0.87,
  })
  score: number;

  @ApiPropertyOptional({
    description: 'Text that was compared (for batch results)',
    example: 'SEO tips',
  })
  text?: string;

  @ApiPropertyOptional({
    description: 'Additional metadata',
  })
  metadata?: {
    processingTime: number;
    model: string;
  };
}
