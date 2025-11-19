import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsUrl,
  IsArray,
  IsEnum,
  IsNumber,
  IsBoolean,
  IsObject,
  Min,
  Max,
  IsIn,
} from 'class-validator';
import { WebhookEvent, WebhookAuthMethod } from '../entities/webhook.entity';

/**
 * Create Webhook DTO
 * Validates webhook creation requests
 * ~40 LOC
 */
export class CreateWebhookDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsUrl()
  @IsNotEmpty()
  url: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsEnum(WebhookEvent, { each: true })
  events: WebhookEvent[];

  @IsString()
  @IsOptional()
  projectId?: string;

  @IsString()
  @IsOptional()
  secret?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsObject()
  @IsOptional()
  headers?: Record<string, string>;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(10)
  maxRetries?: number;

  @IsNumber()
  @IsOptional()
  @Min(1000)
  retryDelayMs?: number;

  @IsNumber()
  @IsOptional()
  @Min(1000)
  timeoutMs?: number;

  @IsIn(['linear', 'exponential'])
  @IsOptional()
  retryBackoff?: 'linear' | 'exponential';

  @IsArray()
  @IsOptional()
  retryStatusCodes?: number[];

  @IsEnum(['none', 'basic', 'bearer', 'api_key', 'oauth2'])
  @IsOptional()
  authMethod?: WebhookAuthMethod;

  @IsObject()
  @IsOptional()
  authConfig?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

/**
 * Update Webhook DTO
 * Validates webhook update requests
 * ~45 LOC
 */
export class UpdateWebhookDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsUrl()
  @IsOptional()
  url?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsArray()
  @IsEnum(WebhookEvent, { each: true })
  @IsOptional()
  events?: WebhookEvent[];

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  secret?: string;

  @IsObject()
  @IsOptional()
  headers?: Record<string, string>;

  @IsNumber()
  @IsOptional()
  @Min(1)
  @Max(10)
  maxRetries?: number;

  @IsNumber()
  @IsOptional()
  @Min(1000)
  retryDelayMs?: number;

  @IsNumber()
  @IsOptional()
  @Min(1000)
  timeoutMs?: number;

  @IsIn(['linear', 'exponential'])
  @IsOptional()
  retryBackoff?: 'linear' | 'exponential';

  @IsArray()
  @IsOptional()
  retryStatusCodes?: number[];

  @IsEnum(['none', 'basic', 'bearer', 'api_key', 'oauth2'])
  @IsOptional()
  authMethod?: WebhookAuthMethod;

  @IsObject()
  @IsOptional()
  authConfig?: Record<string, any>;

  @IsObject()
  @IsOptional()
  metadata?: Record<string, any>;
}

/**
 * Trigger Webhook DTO
 * Validates manual webhook trigger requests
 * ~15 LOC
 */
export class TriggerWebhookDto {
  @IsEnum(WebhookEvent)
  event: WebhookEvent;

  @IsObject()
  payload: Record<string, any>;

  @IsString()
  @IsOptional()
  projectId?: string;
}

/**
 * Test Webhook DTO
 * Validates webhook testing requests
 * ~12 LOC
 */
export class TestWebhookDto {
  @IsEnum(WebhookEvent)
  event: WebhookEvent;

  @IsObject()
  @IsOptional()
  testPayload?: Record<string, any>;

  @IsBoolean()
  @IsOptional()
  useRealData?: boolean;
}
