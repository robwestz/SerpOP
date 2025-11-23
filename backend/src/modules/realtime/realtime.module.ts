import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

// Gateways
import { CollaborationGateway } from './gateways/collaboration.gateway';
import { NotificationsGateway } from './gateways/notifications.gateway';
import { AnalyticsGateway } from './gateways/analytics.gateway';

// Services
import { PresenceService } from './services/presence.service';
import { RoomService } from './services/room.service';
import { EventBroadcasterService } from './services/event-broadcaster.service';

// Guards and Middleware
import { WsJwtAuthGuard } from './guards/ws-jwt-auth.guard';
import { WsRateLimitMiddleware } from './middleware/ws-rate-limit.middleware';

/**
 * Realtime Module
 * Provides WebSocket-based real-time communication features:
 * - Collaboration (presence, typing, cursors, comments, activity)
 * - Notifications (alerts, announcements, read status)
 * - Analytics (metrics, rankings, traffic, goals)
 */
@Module({
  imports: [
    ConfigModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('jwt.secret') || 'your-secret-key',
        signOptions: {
          expiresIn: configService.get<string>('jwt.expiresIn') || '1d',
        },
      }),
    }),
  ],
  providers: [
    // Gateways
    CollaborationGateway,
    NotificationsGateway,
    AnalyticsGateway,

    // Services
    PresenceService,
    RoomService,
    EventBroadcasterService,

    // Guards and Middleware
    WsJwtAuthGuard,
    WsRateLimitMiddleware,
  ],
  exports: [
    // Export services for use in other modules
    PresenceService,
    RoomService,
    EventBroadcasterService,
  ],
})
export class RealtimeModule {}
