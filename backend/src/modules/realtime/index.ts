/**
 * Realtime Module Exports
 * Centralized exports for the realtime WebSocket module
 */

// Module
export { RealtimeModule } from './realtime.module';

// Gateways
export { CollaborationGateway } from './gateways/collaboration.gateway';
export { NotificationsGateway } from './gateways/notifications.gateway';
export { AnalyticsGateway } from './gateways/analytics.gateway';

// Services
export { PresenceService } from './services/presence.service';
export { RoomService } from './services/room.service';
export { EventBroadcasterService } from './services/event-broadcaster.service';

// Guards and Middleware
export { WsJwtAuthGuard } from './guards/ws-jwt-auth.guard';
export { WsRateLimitMiddleware } from './middleware/ws-rate-limit.middleware';

// Types
export * from './types/websocket.types';

// DTOs
export * from './dto/collaboration.dto';
export * from './dto/notification.dto';
export * from './dto/analytics.dto';
export * from './dto/room.dto';
export * from './dto/connection.dto';
