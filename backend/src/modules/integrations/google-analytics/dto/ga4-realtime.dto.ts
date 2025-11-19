import { IsOptional, IsArray, IsString, IsNumber, Min, Max } from 'class-validator';

/**
 * Get Realtime Data DTO
 */
export class GetRealtimeDataDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  dimensions?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  metrics?: string[];

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number;
}

/**
 * Subscribe to Realtime DTO
 */
export class SubscribeToRealtimeDto {
  @IsString()
  connectionId: string;

  @IsOptional()
  @IsNumber()
  @Min(1000)
  @Max(60000)
  refreshInterval?: number; // milliseconds
}

/**
 * Realtime Event DTO
 */
export class RealtimeEventDto {
  event: 'update' | 'error' | 'connected' | 'disconnected';
  data?: any;
  timestamp: Date;
}
