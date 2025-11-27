import { IsArray, IsOptional, IsNumber, IsString, Min, Max, ValidateNested } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class ClusteringOptionsDto {
  @ApiPropertyOptional({
    description: 'Number of clusters (if not specified, will be auto-determined)',
    minimum: 2,
    maximum: 50,
  })
  @IsOptional()
  @IsNumber()
  @Min(2)
  @Max(50)
  numClusters?: number;

  @ApiPropertyOptional({
    description: 'Clustering algorithm',
    enum: ['kmeans', 'hierarchical', 'dbscan'],
    default: 'kmeans',
  })
  @IsOptional()
  @IsString()
  algorithm?: 'kmeans' | 'hierarchical' | 'dbscan';

  @ApiPropertyOptional({
    description: 'Similarity threshold (0-1)',
    minimum: 0,
    maximum: 1,
    default: 0.7,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  similarityThreshold?: number;
}

export class ClusterKeywordsDto {
  @ApiProperty({
    description: 'Project ID for the keywords',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsString()
  projectId: string;

  @ApiProperty({
    description: 'List of keywords to cluster',
    example: ['running shoes', 'best running shoes', 'cheap running shoes'],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  keywords: string[];

  @ApiPropertyOptional({
    description: 'Clustering options',
    type: ClusteringOptionsDto,
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => ClusteringOptionsDto)
  options?: ClusteringOptionsDto;
}
