import { IsString, IsOptional, IsObject } from 'class-validator';

/**
 * Connection DTOs
 * Data Transfer Objects for WebSocket connections
 */

/**
 * Connect DTO
 */
export class ConnectDto {
  @IsString()
  token: string;

  @IsOptional()
  @IsObject()
  metadata?: {
    userAgent?: string;
    platform?: string;
    device?: string;
    version?: string;
  };
}

/**
 * Heartbeat DTO
 */
export class HeartbeatDto {
  @IsOptional()
  @IsString()
  timestamp?: string;
}

/**
 * Disconnect DTO
 */
export class DisconnectDto {
  @IsOptional()
  @IsString()
  reason?: string;
}
