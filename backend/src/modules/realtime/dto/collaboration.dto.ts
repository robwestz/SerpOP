import { IsString, IsNumber, IsOptional, IsBoolean, IsObject, IsEnum, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PresenceStatus } from '../types/websocket.types';

/**
 * Collaboration DTOs
 * Data Transfer Objects for collaboration events
 */

/**
 * Join room DTO
 */
export class JoinRoomDto {
  @IsString()
  roomId: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Leave room DTO
 */
export class LeaveRoomDto {
  @IsString()
  roomId: string;
}

/**
 * Typing indicator DTO
 */
export class TypingIndicatorDto {
  @IsString()
  roomId: string;

  @IsBoolean()
  isTyping: boolean;

  @IsOptional()
  @IsString()
  element?: string;
}

/**
 * Cursor position DTO
 */
export class CursorPositionDto {
  @IsString()
  roomId: string;

  @IsNumber()
  x: number;

  @IsNumber()
  y: number;

  @IsOptional()
  @IsString()
  element?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Comment DTO
 */
export class CommentDto {
  @IsString()
  roomId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsString()
  parentId?: string;

  @IsOptional()
  @IsString()
  entityId?: string;

  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Update comment DTO
 */
export class UpdateCommentDto {
  @IsString()
  commentId: string;

  @IsString()
  roomId: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Delete comment DTO
 */
export class DeleteCommentDto {
  @IsString()
  commentId: string;

  @IsString()
  roomId: string;
}

/**
 * Activity DTO
 */
export class ActivityDto {
  @IsString()
  roomId: string;

  @IsString()
  action: string;

  @IsString()
  entityType: string;

  @IsString()
  entityId: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}

/**
 * Update presence DTO
 */
export class UpdatePresenceDto {
  @IsEnum(PresenceStatus)
  status: PresenceStatus;

  @IsOptional()
  @IsObject()
  metadata?: {
    device?: string;
    browser?: string;
    location?: string;
    currentPage?: string;
  };
}

/**
 * Broadcast message DTO
 */
export class BroadcastMessageDto {
  @IsString()
  roomId: string;

  @IsString()
  event: string;

  @IsObject()
  data: any;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;
}
