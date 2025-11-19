import { IsString, IsOptional, IsEnum, IsArray, IsDate, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ActivityType, ActivitySeverity, ResourceType } from '../entities/activity.entity';

export class CreateActivityDto {
  @IsEnum(ActivityType)
  type: ActivityType;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsEnum(ActivitySeverity)
  severity?: ActivitySeverity;

  @IsOptional()
  @IsEnum(ResourceType)
  resourceType?: ResourceType;

  @IsOptional()
  @IsString()
  resourceId?: string;

  @IsOptional()
  @IsString()
  resourceName?: string;

  @IsOptional()
  metadata?: Record<string, any>;
}

export class ActivityFiltersDto {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(ActivityType, { each: true })
  type?: ActivityType[];

  @IsOptional()
  @IsArray()
  @IsEnum(ActivitySeverity, { each: true })
  severity?: ActivitySeverity[];

  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(ResourceType, { each: true })
  resourceType?: ResourceType[];

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  startDate?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  endDate?: Date;

  @IsOptional()
  @IsNumber()
  @Min(1)
  limit?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;
}
