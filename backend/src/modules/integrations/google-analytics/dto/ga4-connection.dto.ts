import { IsString, IsOptional, IsEnum, IsBoolean, IsNumber, IsArray, IsObject, ValidateNested, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { GA4SyncFrequency, GA4ConnectionStatus } from '../entities/ga4-connection.entity';

/**
 * Create GA4 Connection DTO
 */
export class CreateGA4ConnectionDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  propertyId: string;

  @IsOptional()
  @IsString()
  accountId?: string;

  @IsOptional()
  @IsString()
  oauthConnectionId?: string;

  @IsOptional()
  @IsEnum(GA4SyncFrequency)
  syncFrequency?: GA4SyncFrequency;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(365)
  dataRetentionDays?: number;

  @IsOptional()
  @IsBoolean()
  autoSync?: boolean;

  @IsOptional()
  @IsBoolean()
  syncRealtime?: boolean;

  @IsOptional()
  @IsBoolean()
  syncPageViews?: boolean;

  @IsOptional()
  @IsBoolean()
  syncEvents?: boolean;

  @IsOptional()
  @IsBoolean()
  syncConversions?: boolean;

  @IsOptional()
  @IsBoolean()
  syncEcommerce?: boolean;

  @IsOptional()
  @IsObject()
  settings?: {
    enableDebugMode?: boolean;
    sampleRate?: number;
    excludeInternalTraffic?: boolean;
    excludeBotTraffic?: boolean;
    enableEnhancedMeasurement?: boolean;
    crossDomainTracking?: string[];
  };

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Update GA4 Connection DTO
 */
export class UpdateGA4ConnectionDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(GA4SyncFrequency)
  syncFrequency?: GA4SyncFrequency;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(365)
  dataRetentionDays?: number;

  @IsOptional()
  @IsBoolean()
  autoSync?: boolean;

  @IsOptional()
  @IsBoolean()
  syncRealtime?: boolean;

  @IsOptional()
  @IsBoolean()
  syncPageViews?: boolean;

  @IsOptional()
  @IsBoolean()
  syncEvents?: boolean;

  @IsOptional()
  @IsBoolean()
  syncConversions?: boolean;

  @IsOptional()
  @IsBoolean()
  syncEcommerce?: boolean;

  @IsOptional()
  @IsEnum(GA4ConnectionStatus)
  status?: GA4ConnectionStatus;

  @IsOptional()
  @IsObject()
  settings?: {
    enableDebugMode?: boolean;
    sampleRate?: number;
    excludeInternalTraffic?: boolean;
    excludeBotTraffic?: boolean;
    enableEnhancedMeasurement?: boolean;
    crossDomainTracking?: string[];
  };

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * GA4 Property Response DTO
 */
export class GA4PropertyDto {
  id: string;
  name: string;
  displayName: string;
  accountId: string;
  accountName: string;
  websiteUrl?: string;
  timeZone: string;
  currency: string;
  createTime: Date;
  updateTime: Date;
}

/**
 * GA4 Data Stream DTO
 */
export class GA4DataStreamDto {
  id: string;
  name: string;
  type: 'WEB' | 'IOS' | 'ANDROID';
  measurementId: string;
  webStreamData?: {
    defaultUri: string;
  };
  active: boolean;
  createTime: Date;
  updateTime: Date;
}

/**
 * Sync Properties DTO
 */
export class SyncPropertiesDto {
  @IsOptional()
  @IsBoolean()
  syncDataStreams?: boolean;

  @IsOptional()
  @IsBoolean()
  syncConversionEvents?: boolean;

  @IsOptional()
  @IsBoolean()
  syncCustomDimensions?: boolean;

  @IsOptional()
  @IsBoolean()
  syncCustomMetrics?: boolean;
}

/**
 * Test Connection Response DTO
 */
export class TestConnectionResponseDto {
  healthy: boolean;
  message?: string;
  details?: {
    propertyAccessible: boolean;
    dataStreamsFound: number;
    lastDataTimestamp?: Date;
    apiQuotaRemaining?: number;
  };
}
