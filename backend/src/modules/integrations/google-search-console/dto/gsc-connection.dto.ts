import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsUUID,
  IsObject,
  ValidateNested,
  IsUrl,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateGSCConnectionDto {
  @ApiProperty({ description: 'Connection name' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiProperty({ description: 'GSC site URL' })
  @IsString()
  @IsNotEmpty()
  siteUrl: string;

  @ApiPropertyOptional({ description: 'OAuth connection ID' })
  @IsUUID()
  @IsOptional()
  oauthConnectionId?: string;

  @ApiPropertyOptional({ description: 'Enable auto sync', default: false })
  @IsBoolean()
  @IsOptional()
  autoSync?: boolean;

  @ApiPropertyOptional({ description: 'Sync frequency', enum: ['hourly', 'daily', 'weekly', 'manual'] })
  @IsEnum(['hourly', 'daily', 'weekly', 'manual'])
  @IsOptional()
  syncFrequency?: string;

  @ApiPropertyOptional({ description: 'Connection configuration' })
  @IsObject()
  @IsOptional()
  config?: {
    dimensions?: string[];
    searchType?: string;
    rowLimit?: number;
    dataRetentionDays?: number;
  };
}

export class UpdateGSCConnectionDto extends PartialType(CreateGSCConnectionDto) {
  @ApiPropertyOptional({ description: 'Connection status', enum: ['active', 'inactive', 'error', 'pending'] })
  @IsEnum(['active', 'inactive', 'error', 'pending'])
  @IsOptional()
  status?: string;
}

export class TestGSCConnectionDto {
  @ApiPropertyOptional({ description: 'Connection ID' })
  @IsUUID()
  @IsOptional()
  connectionId?: string;
}

export class TriggerSyncDto {
  @ApiPropertyOptional({ description: 'Sync start date' })
  @IsString()
  @IsOptional()
  startDate?: string;

  @ApiPropertyOptional({ description: 'Sync end date' })
  @IsString()
  @IsOptional()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Sync type', enum: ['manual', 'scheduled', 'backfill', 'initial'] })
  @IsEnum(['manual', 'scheduled', 'backfill', 'initial'])
  @IsOptional()
  type?: string;

  @ApiPropertyOptional({ description: 'Additional dimensions to fetch' })
  @IsOptional()
  dimensions?: string[];
}

export class GSCConnectionResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  tenantId: string;

  @ApiProperty()
  userId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  siteUrl: string;

  @ApiProperty()
  status: string;

  @ApiProperty()
  autoSync: boolean;

  @ApiProperty()
  syncFrequency: string;

  @ApiProperty({ required: false })
  lastSyncAt?: Date;

  @ApiProperty({ required: false })
  lastSuccessfulSyncAt?: Date;

  @ApiProperty({ required: false })
  lastTestedAt?: Date;

  @ApiProperty({ required: false })
  lastError?: string;

  @ApiProperty()
  totalSyncs: number;

  @ApiProperty()
  failedSyncs: number;

  @ApiProperty()
  config: any;

  @ApiProperty()
  metadata: any;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class TestConnectionResponseDto {
  @ApiProperty()
  healthy: boolean;

  @ApiProperty({ required: false })
  message?: string;

  @ApiProperty({ required: false })
  details?: {
    siteUrl: string;
    accessible: boolean;
    permissionLevel?: string;
    verifiedUrls?: string[];
    lastChecked: Date;
  };

  @ApiProperty({ required: false })
  error?: string;
}
