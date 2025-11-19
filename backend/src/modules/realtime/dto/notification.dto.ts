import { IsString, IsOptional, IsBoolean, IsObject, IsEnum, IsArray, IsUUID } from 'class-validator';

/**
 * Notification DTOs
 * Data Transfer Objects for notification events
 */

/**
 * Notification type enum
 */
export enum NotificationType {
  INFO = 'info',
  SUCCESS = 'success',
  WARNING = 'warning',
  ERROR = 'error',
  ALERT = 'alert',
  ANNOUNCEMENT = 'announcement',
}

/**
 * Notification priority
 */
export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

/**
 * Create notification DTO
 */
export class CreateNotificationDto {
  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsEnum(NotificationType)
  type: NotificationType;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @IsOptional()
  @IsString()
  link?: string;

  @IsOptional()
  @IsString()
  icon?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetUserIds?: string[];

  @IsOptional()
  @IsString()
  targetTenantId?: string;
}

/**
 * Mark notification as read DTO
 */
export class MarkNotificationReadDto {
  @IsUUID()
  notificationId: string;

  @IsOptional()
  @IsBoolean()
  read?: boolean;
}

/**
 * Mark multiple notifications as read DTO
 */
export class MarkMultipleNotificationsReadDto {
  @IsArray()
  @IsUUID('4', { each: true })
  notificationIds: string[];
}

/**
 * Delete notification DTO
 */
export class DeleteNotificationDto {
  @IsUUID()
  notificationId: string;
}

/**
 * Alert DTO
 */
export class AlertDto {
  @IsString()
  alertType: string;

  @IsString()
  title: string;

  @IsString()
  message: string;

  @IsEnum(NotificationPriority)
  priority: NotificationPriority;

  @IsOptional()
  @IsObject()
  data?: Record<string, any>;

  @IsOptional()
  @IsString()
  entityId?: string;

  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  targetUserIds?: string[];
}

/**
 * Announcement DTO
 */
export class AnnouncementDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, any>;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;

  @IsOptional()
  @IsString()
  expiresAt?: string;
}

/**
 * Subscribe to notifications DTO
 */
export class SubscribeNotificationsDto {
  @IsOptional()
  @IsArray()
  @IsEnum(NotificationType, { each: true })
  types?: NotificationType[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  categories?: string[];

  @IsOptional()
  @IsEnum(NotificationPriority)
  minPriority?: NotificationPriority;
}
