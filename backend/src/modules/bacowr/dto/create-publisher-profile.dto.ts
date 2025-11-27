import {
  IsString,
  IsOptional,
  IsBoolean,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for creating publisher profiles
 * Helps match content to publisher editorial guidelines
 */
export class CreatePublisherProfileDto {
  @ApiProperty({
    description: 'Domain to analyze',
    example: 'example.com',
  })
  @IsString()
  domain: string;

  @ApiPropertyOptional({
    description: 'Analyze published content',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  analyzeContent?: boolean;

  @ApiPropertyOptional({
    description: 'Analyze backlink patterns',
    default: true,
    example: true,
  })
  @IsOptional()
  @IsBoolean()
  analyzeBacklinks?: boolean;

  @ApiPropertyOptional({
    description: 'Number of articles to analyze',
    default: 5,
    minimum: 1,
    maximum: 20,
    example: 5,
  })
  @IsOptional()
  @IsInt({ message: 'Depth must be an integer' })
  @Min(1, { message: 'Depth must be at least 1' })
  @Max(20, { message: 'Depth must not exceed 20' })
  depth?: number;
}
