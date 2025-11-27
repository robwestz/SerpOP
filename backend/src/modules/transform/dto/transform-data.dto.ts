import { IsString, IsEnum, IsObject, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Transform Type Enum
 * Defines the type of data transformation to perform
 */
export enum TransformType {
  NORMALIZE = 'normalize',
  AGGREGATE = 'aggregate',
  FILTER = 'filter',
  MAP = 'map',
  ENRICH = 'enrich',
}

/**
 * Transform Data DTO
 * Configuration for data transformation operations
 */
export class TransformDataDto {
  @ApiProperty({
    enum: TransformType,
    description: 'Type of transformation',
    example: TransformType.NORMALIZE,
  })
  @IsEnum(TransformType)
  type: TransformType;

  @ApiProperty({
    description: 'Source data identifier',
    example: 'dataset-123',
  })
  @IsString()
  sourceId: string;

  @ApiProperty({
    description: 'Data to transform',
    example: { records: [{ id: 1, value: 'test' }] },
  })
  @IsObject()
  data: Record<string, any>;

  @ApiProperty({
    description: 'Transformation rules and options',
    required: false,
    example: { fields: ['title', 'description'], format: 'lowercase' },
  })
  @IsObject()
  @IsOptional()
  options?: Record<string, any>;
}
