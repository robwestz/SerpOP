import {
  IsString,
  IsOptional,
  IsInt,
  IsBoolean,
  Min,
  Max,
  IsEnum,
  IsUrl,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * Content type enum
 */
export enum ContentType {
  ARTICLE = 'article',
  BLOG_POST = 'blog_post',
  GUEST_POST = 'guest_post',
}

/**
 * Content tone enum
 */
export enum ContentTone {
  PROFESSIONAL = 'professional',
  CASUAL = 'casual',
  TECHNICAL = 'technical',
}

/**
 * DTO for generating AI-powered content
 * This is our KILLER FEATURE!
 */
export class GenerateContentDto {
  @ApiProperty({
    description: 'URL to create backlink content for',
    example: 'https://example.com/seo-guide',
  })
  @IsUrl({}, { message: 'Target URL must be a valid URL' })
  @IsString()
  targetUrl: string;

  @ApiProperty({
    description: 'Primary keyword to target',
    example: 'seo best practices',
  })
  @IsString()
  targetKeyword: string;

  @ApiPropertyOptional({
    description: 'Publisher profile ID (optional, will auto-match if not provided)',
    example: 'pub_1234567890',
  })
  @IsOptional()
  @IsString()
  publisherProfileId?: string;

  @ApiPropertyOptional({
    enum: ContentType,
    description: 'Type of content to generate',
    default: ContentType.ARTICLE,
    example: ContentType.ARTICLE,
  })
  @IsOptional()
  @IsEnum(ContentType, {
    message: 'Content type must be one of: article, blog_post, guest_post',
  })
  contentType?: ContentType;

  @ApiPropertyOptional({
    description: 'Target word count',
    default: 800,
    minimum: 300,
    maximum: 3000,
    example: 800,
  })
  @IsOptional()
  @IsInt({ message: 'Word count must be an integer' })
  @Min(300, { message: 'Word count must be at least 300' })
  @Max(3000, { message: 'Word count must not exceed 3000' })
  wordCount?: number;

  @ApiPropertyOptional({
    enum: ContentTone,
    description: 'Writing tone',
    default: ContentTone.PROFESSIONAL,
    example: ContentTone.PROFESSIONAL,
  })
  @IsOptional()
  @IsEnum(ContentTone, {
    message: 'Tone must be one of: professional, casual, technical',
  })
  tone?: ContentTone;

  @ApiPropertyOptional({
    description: 'Include real-world examples',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  includeExamples?: boolean;

  @ApiPropertyOptional({
    description: 'Optimize for SERP intent',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  serpOptimization?: boolean;
}
