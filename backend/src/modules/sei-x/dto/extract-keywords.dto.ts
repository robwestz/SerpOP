import { IsString, IsOptional, IsArray, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for semantic keyword extraction request
 */
export class ExtractKeywordsDto {
  @ApiProperty({
    description: 'Text content to analyze for semantic keyword extraction',
    example: 'SEO is the process of improving your website to increase visibility in search engines.',
  })
  @IsString()
  text: string;

  @ApiPropertyOptional({
    description: 'Domain-specific transformer to use (e.g., seo, marketing, technical)',
    example: 'seo',
  })
  @IsOptional()
  @IsString()
  transformer?: string;

  @ApiPropertyOptional({
    description: 'Language code for content (ISO 639-1)',
    example: 'en',
    default: 'en',
  })
  @IsOptional()
  @IsString()
  language?: string;

  @ApiPropertyOptional({
    description: 'Minimum confidence score (0-1)',
    example: 0.5,
    default: 0.5,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  minConfidence?: number;

  @ApiPropertyOptional({
    description: 'Maximum number of keywords to return',
    example: 20,
    default: 20,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  maxKeywords?: number;
}

/**
 * DTO for hybrid multi-domain analysis
 */
export class HybridAnalysisDto {
  @ApiProperty({
    description: 'Text content to analyze',
    example: 'Our SEO strategy focuses on increasing organic traffic through content marketing.',
  })
  @IsString()
  text: string;

  @ApiProperty({
    description: 'List of transformers to apply',
    example: ['seo', 'marketing', 'content'],
    isArray: true,
  })
  @IsArray()
  @IsString({ each: true })
  transformers: string[];

  @ApiPropertyOptional({
    description: 'Language code for content',
    example: 'en',
    default: 'en',
  })
  @IsOptional()
  @IsString()
  language?: string;
}

/**
 * Response DTO for semantic extraction
 */
export class SemanticExtractionResultDto {
  @ApiProperty({
    description: 'Extracted keywords with metadata',
    example: [
      {
        keyword: 'SEO',
        confidence: 0.95,
        category: 'technical',
        entities: ['search engine optimization'],
      },
    ],
  })
  keywords: Array<{
    keyword: string;
    confidence: number;
    category?: string;
    entities?: string[];
    sentiment?: number;
  }>;

  @ApiProperty({
    description: 'Semantic relationships between keywords',
    example: [
      { source: 'SEO', target: 'rankings', type: 'related_to', weight: 0.8 },
    ],
  })
  relationships?: Array<{
    source: string;
    target: string;
    type: string;
    weight: number;
  }>;

  @ApiPropertyOptional({
    description: 'Processing metadata',
  })
  metadata?: {
    processingTime: number;
    transformer?: string;
    language: string;
    tokensProcessed: number;
  };
}
