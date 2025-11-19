import { IsString, IsOptional, IsBoolean, IsObject, IsEnum, IsArray, IsUUID } from 'class-validator';
import { RoomType } from '../types/websocket.types';

/**
 * Room DTOs
 * Data Transfer Objects for room management
 */

/**
 * Create room DTO
 */
export class CreateRoomDto {
  @IsString()
  name: string;

  @IsEnum(RoomType)
  type: RoomType;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedUsers?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedRoles?: string[];

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Update room DTO
 */
export class UpdateRoomDto {
  @IsUUID()
  roomId: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedUsers?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  allowedRoles?: string[];

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Delete room DTO
 */
export class DeleteRoomDto {
  @IsUUID()
  roomId: string;
}

/**
 * Get room members DTO
 */
export class GetRoomMembersDto {
  @IsUUID()
  roomId: string;
}

/**
 * Invite to room DTO
 */
export class InviteToRoomDto {
  @IsUUID()
  roomId: string;

  @IsArray()
  @IsUUID('4', { each: true })
  userIds: string[];

  @IsOptional()
  @IsString()
  message?: string;
}

/**
 * Remove from room DTO
 */
export class RemoveFromRoomDto {
  @IsUUID()
  roomId: string;

  @IsUUID()
  userId: string;
}

/**
 * Update room permissions DTO
 */
export class UpdateRoomPermissionsDto {
  @IsUUID()
  roomId: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  canJoin?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  canWrite?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  canManage?: string[];

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
