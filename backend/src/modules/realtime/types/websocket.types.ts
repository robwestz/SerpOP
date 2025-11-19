import { Socket } from 'socket.io';

/**
 * WebSocket Types and Interfaces
 * Defines all types used across the realtime module
 */

/**
 * Extended Socket with authentication data
 */
export interface AuthenticatedSocket extends Socket {
  userId: string;
  tenantId: string;
  email: string;
  roles: string[];
  sessionId: string;
  connectedAt: Date;
}

/**
 * User presence status
 */
export enum PresenceStatus {
  ONLINE = 'online',
  AWAY = 'away',
  BUSY = 'busy',
  OFFLINE = 'offline',
}

/**
 * User presence information
 */
export interface UserPresence {
  userId: string;
  tenantId: string;
  status: PresenceStatus;
  lastSeen: Date;
  metadata?: {
    device?: string;
    browser?: string;
    location?: string;
    currentPage?: string;
  };
}

/**
 * Room types
 */
export enum RoomType {
  PROJECT = 'project',
  TEAM = 'team',
  TENANT = 'tenant',
  PRIVATE = 'private',
  PUBLIC = 'public',
}

/**
 * Room information
 */
export interface Room {
  id: string;
  name: string;
  type: RoomType;
  tenantId: string;
  createdBy: string;
  createdAt: Date;
  metadata?: Record<string, any>;
  permissions?: RoomPermissions;
}

/**
 * Room permissions
 */
export interface RoomPermissions {
  canJoin: string[]; // User IDs or role names
  canWrite: string[];
  canManage: string[];
  isPublic: boolean;
}

/**
 * User cursor position
 */
export interface CursorPosition {
  userId: string;
  x: number;
  y: number;
  element?: string;
  timestamp: Date;
}

/**
 * Typing indicator
 */
export interface TypingIndicator {
  userId: string;
  roomId: string;
  isTyping: boolean;
  timestamp: Date;
}

/**
 * WebSocket event payload
 */
export interface WebSocketEvent<T = any> {
  event: string;
  data: T;
  timestamp: Date;
  userId?: string;
  roomId?: string;
  metadata?: Record<string, any>;
}

/**
 * Connection metadata
 */
export interface ConnectionMetadata {
  socketId: string;
  userId: string;
  tenantId: string;
  connectedAt: Date;
  lastActivity: Date;
  rooms: string[];
  deviceInfo?: {
    userAgent?: string;
    ip?: string;
    platform?: string;
  };
}

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  points: number; // Number of events
  duration: number; // Time window in seconds
  blockDuration?: number; // Block duration in seconds
}

/**
 * Event acknowledgment
 */
export interface EventAck {
  success: boolean;
  eventId?: string;
  error?: string;
  timestamp: Date;
}

/**
 * Broadcast options
 */
export interface BroadcastOptions {
  roomId?: string;
  userId?: string;
  excludeUserId?: string;
  tenantId?: string;
  includeHistory?: boolean;
  ttl?: number; // Time to live in seconds
}

/**
 * Event filter
 */
export interface EventFilter {
  eventTypes?: string[];
  userId?: string;
  roomId?: string;
  tenantId?: string;
  startDate?: Date;
  endDate?: Date;
}

/**
 * Collaboration event types
 */
export enum CollaborationEventType {
  USER_JOINED = 'user:joined',
  USER_LEFT = 'user:left',
  USER_TYPING = 'user:typing',
  USER_CURSOR_MOVED = 'user:cursor_moved',
  COMMENT_CREATED = 'comment:created',
  COMMENT_UPDATED = 'comment:updated',
  COMMENT_DELETED = 'comment:deleted',
  ACTIVITY_CREATED = 'activity:created',
}

/**
 * Notification event types
 */
export enum NotificationEventType {
  NOTIFICATION_CREATED = 'notification:created',
  NOTIFICATION_READ = 'notification:read',
  NOTIFICATION_DELETED = 'notification:deleted',
  ALERT_TRIGGERED = 'alert:triggered',
  ANNOUNCEMENT_CREATED = 'announcement:created',
}

/**
 * Analytics event types
 */
export enum AnalyticsEventType {
  METRIC_UPDATED = 'metric:updated',
  RANKING_CHANGED = 'ranking:changed',
  TRAFFIC_SPIKE = 'traffic:spike',
  GOAL_COMPLETED = 'goal:completed',
}

/**
 * System event types
 */
export enum SystemEventType {
  PRESENCE_UPDATE = 'presence:update',
  ROOM_CREATED = 'room:created',
  ROOM_JOINED = 'room:joined',
  ROOM_LEFT = 'room:left',
  CONNECTION_ERROR = 'connection:error',
  HEARTBEAT = 'heartbeat',
}

/**
 * All event types union
 */
export type EventType =
  | CollaborationEventType
  | NotificationEventType
  | AnalyticsEventType
  | SystemEventType;
