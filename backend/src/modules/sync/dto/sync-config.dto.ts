import { IsString, IsEnum, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/**
 * Sync Type Enum
 * Defines the type of synchronization to perform
 */
export enum SyncType {
  FULL = 'full',
  INCREMENTAL = 'incremental',
}

/**
 * Sync Configuration DTO
 * Configuration for data synchronization operations
 */
export class SyncConfigDto {
  @ApiProperty({
    enum: SyncType,
    description: 'Type of sync operation',
    example: SyncType.INCREMENTAL,
  })
  @IsEnum(SyncType)
  type: SyncType;

  @ApiProperty({
    description: 'Source to sync from',
    example: 'google-search-console',
  })
  @IsString()
  source: string;

  @ApiProperty({
    description: 'Additional sync options',
    required: false,
    example: { dateRange: '30days', metrics: ['clicks', 'impressions'] },
  })
  @IsObject()
  @IsOptional()
  options?: Record<string, any>;
}
