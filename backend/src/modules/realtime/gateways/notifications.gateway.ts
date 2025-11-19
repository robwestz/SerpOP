import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
  WsException,
} from '@nestjs/websockets';
import { Logger, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { Server } from 'socket.io';
import { AuthenticatedSocket, NotificationEventType } from '../types/websocket.types';
import { WsJwtAuthGuard } from '../guards/ws-jwt-auth.guard';
import { WsRateLimitMiddleware } from '../middleware/ws-rate-limit.middleware';
import { EventBroadcasterService } from '../services/event-broadcaster.service';
import {
  CreateNotificationDto,
  MarkNotificationReadDto,
  MarkMultipleNotificationsReadDto,
  DeleteNotificationDto,
  AlertDto,
  AnnouncementDto,
  SubscribeNotificationsDto,
} from '../dto/notification.dto';

/**
 * Notifications WebSocket Gateway
 * Handles real-time notification features:
 * - Real-time notification delivery
 * - Notification read status sync
 * - Alert broadcasting
 * - System announcements
 */
@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: process.env.FRONTEND_URL || '*',
    credentials: true,
  },
  transports: ['websocket', 'polling'],
})
@UseGuards(WsJwtAuthGuard)
@UsePipes(new ValidationPipe({ transform: true }))
export class NotificationsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);
  private readonly userSubscriptions: Map<string, SubscribeNotificationsDto>;

  constructor(
    private readonly eventBroadcaster: EventBroadcasterService,
    private readonly rateLimitMiddleware: WsRateLimitMiddleware,
  ) {
    this.userSubscriptions = new Map();
  }

  /**
   * Gateway initialization
   */
  afterInit(server: Server) {
    this.logger.log('Notifications Gateway initialized');
    this.eventBroadcaster.setServer(server);
  }

  /**
   * Handle new client connections
   */
  async handleConnection(client: AuthenticatedSocket) {
    try {
      this.logger.log(`Client connected to notifications: ${client.id} (User: ${client.userId})`);

      // Join user's personal notification room
      const userNotificationRoom = `notifications:${client.userId}`;
      client.join(userNotificationRoom);

      // Join tenant notification room
      const tenantNotificationRoom = `notifications:tenant:${client.tenantId}`;
      client.join(tenantNotificationRoom);

      // Send connection success
      client.emit('connection:success', {
        userId: client.userId,
        tenantId: client.tenantId,
        rooms: [userNotificationRoom, tenantNotificationRoom],
      });
    } catch (error) {
      this.logger.error(`Connection error for client ${client.id}: ${error.message}`);
      client.emit('connection:error', { message: error.message });
      client.disconnect(true);
    }
  }

  /**
   * Handle client disconnections
   */
  async handleDisconnect(client: AuthenticatedSocket) {
    try {
      this.logger.log(`Client disconnected from notifications: ${client.id} (User: ${client.userId})`);
      this.userSubscriptions.delete(client.userId);
    } catch (error) {
      this.logger.error(`Disconnect error for client ${client.id}: ${error.message}`);
    }
  }

  /**
   * Send notification to user
   */
  @SubscribeMessage('notification:send')
  async handleSendNotification(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: CreateNotificationDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(
        client,
        'notification:send',
      );
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const notification = {
        id: `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: payload.title,
        message: payload.message,
        type: payload.type,
        priority: payload.priority || 'medium',
        link: payload.link,
        icon: payload.icon,
        metadata: payload.metadata,
        read: false,
        createdBy: client.userId,
        createdAt: new Date(),
      };

      // Send to specific users or entire tenant
      if (payload.targetUserIds && payload.targetUserIds.length > 0) {
        // Send to specific users
        for (const userId of payload.targetUserIds) {
          await this.eventBroadcaster.broadcastToUser(
            userId,
            NotificationEventType.NOTIFICATION_CREATED,
            notification,
          );
        }
      } else if (payload.targetTenantId) {
        // Send to entire tenant
        await this.eventBroadcaster.broadcastToTenant(
          payload.targetTenantId,
          NotificationEventType.NOTIFICATION_CREATED,
          notification,
        );
      } else {
        // Send to user's tenant
        await this.eventBroadcaster.broadcastToTenant(
          client.tenantId,
          NotificationEventType.NOTIFICATION_CREATED,
          notification,
        );
      }

      return { success: true, notification };
    } catch (error) {
      this.logger.error(`Send notification error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Mark notification as read
   */
  @SubscribeMessage('notification:mark_read')
  async handleMarkNotificationRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: MarkNotificationReadDto,
  ): Promise<any> {
    try {
      const readStatus = {
        notificationId: payload.notificationId,
        userId: client.userId,
        read: payload.read !== undefined ? payload.read : true,
        readAt: new Date(),
      };

      // Broadcast read status to user (for syncing across devices)
      await this.eventBroadcaster.broadcastToUser(
        client.userId,
        NotificationEventType.NOTIFICATION_READ,
        readStatus,
      );

      return { success: true, ...readStatus };
    } catch (error) {
      this.logger.error(`Mark notification read error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Mark multiple notifications as read
   */
  @SubscribeMessage('notification:mark_multiple_read')
  async handleMarkMultipleNotificationsRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: MarkMultipleNotificationsReadDto,
  ): Promise<any> {
    try {
      const readStatus = {
        notificationIds: payload.notificationIds,
        userId: client.userId,
        read: true,
        readAt: new Date(),
      };

      // Broadcast read status to user (for syncing across devices)
      await this.eventBroadcaster.broadcastToUser(
        client.userId,
        NotificationEventType.NOTIFICATION_READ,
        readStatus,
      );

      return { success: true, count: payload.notificationIds.length };
    } catch (error) {
      this.logger.error(`Mark multiple notifications read error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Delete notification
   */
  @SubscribeMessage('notification:delete')
  async handleDeleteNotification(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: DeleteNotificationDto,
  ): Promise<any> {
    try {
      const deleteData = {
        notificationId: payload.notificationId,
        userId: client.userId,
        deletedAt: new Date(),
      };

      // Broadcast deletion to user (for syncing across devices)
      await this.eventBroadcaster.broadcastToUser(
        client.userId,
        NotificationEventType.NOTIFICATION_DELETED,
        deleteData,
      );

      return { success: true };
    } catch (error) {
      this.logger.error(`Delete notification error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Trigger alert
   */
  @SubscribeMessage('alert:trigger')
  async handleTriggerAlert(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: AlertDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(client, 'alert:trigger');
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const alert = {
        id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        alertType: payload.alertType,
        title: payload.title,
        message: payload.message,
        priority: payload.priority,
        data: payload.data,
        entityId: payload.entityId,
        entityType: payload.entityType,
        triggeredBy: client.userId,
        triggeredAt: new Date(),
      };

      // Send to specific users or entire tenant
      if (payload.targetUserIds && payload.targetUserIds.length > 0) {
        for (const userId of payload.targetUserIds) {
          await this.eventBroadcaster.broadcastToUser(
            userId,
            NotificationEventType.ALERT_TRIGGERED,
            alert,
          );
        }
      } else {
        // Send to user's tenant
        await this.eventBroadcaster.broadcastToTenant(
          client.tenantId,
          NotificationEventType.ALERT_TRIGGERED,
          alert,
        );
      }

      return { success: true, alert };
    } catch (error) {
      this.logger.error(`Trigger alert error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Create announcement
   */
  @SubscribeMessage('announcement:create')
  async handleCreateAnnouncement(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: AnnouncementDto,
  ): Promise<any> {
    try {
      // Check rate limit
      const rateLimit = await this.rateLimitMiddleware.checkRateLimit(
        client,
        'announcement:create',
      );
      if (!rateLimit.allowed) {
        throw new WsException('Rate limit exceeded');
      }

      const announcement = {
        id: `announcement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        title: payload.title,
        content: payload.content,
        priority: payload.priority || 'medium',
        category: payload.category,
        metadata: payload.metadata,
        isPinned: payload.isPinned || false,
        expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
        createdBy: client.userId,
        createdAt: new Date(),
      };

      // Broadcast to entire tenant
      await this.eventBroadcaster.broadcastToTenant(
        client.tenantId,
        NotificationEventType.ANNOUNCEMENT_CREATED,
        announcement,
      );

      return { success: true, announcement };
    } catch (error) {
      this.logger.error(`Create announcement error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Subscribe to specific notification types
   */
  @SubscribeMessage('notification:subscribe')
  async handleSubscribeNotifications(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: SubscribeNotificationsDto,
  ): Promise<any> {
    try {
      // Store user's subscription preferences
      this.userSubscriptions.set(client.userId, payload);

      this.logger.log(`User ${client.userId} subscribed to notifications: ${JSON.stringify(payload)}`);

      return { success: true, subscription: payload };
    } catch (error) {
      this.logger.error(`Subscribe notifications error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Unsubscribe from notifications
   */
  @SubscribeMessage('notification:unsubscribe')
  async handleUnsubscribeNotifications(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<any> {
    try {
      this.userSubscriptions.delete(client.userId);

      this.logger.log(`User ${client.userId} unsubscribed from notifications`);

      return { success: true };
    } catch (error) {
      this.logger.error(`Unsubscribe notifications error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Get notification count
   */
  @SubscribeMessage('notification:get_count')
  async handleGetNotificationCount(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { unreadOnly?: boolean },
  ): Promise<any> {
    try {
      // This would typically query a database
      // For now, return a mock count
      const count = {
        total: 0,
        unread: 0,
        byType: {},
      };

      return { success: true, count };
    } catch (error) {
      this.logger.error(`Get notification count error: ${error.message}`);
      throw new WsException(error.message);
    }
  }

  /**
   * Check if user should receive notification based on subscription
   */
  private shouldReceiveNotification(
    userId: string,
    notificationType: string,
    priority: string,
  ): boolean {
    const subscription = this.userSubscriptions.get(userId);

    if (!subscription) {
      return true; // No subscription = receive all
    }

    // Check notification types
    if (subscription.types && subscription.types.length > 0) {
      if (!subscription.types.includes(notificationType as any)) {
        return false;
      }
    }

    // Check minimum priority
    if (subscription.minPriority) {
      const priorityLevels = { low: 0, medium: 1, high: 2, urgent: 3 };
      const minLevel = priorityLevels[subscription.minPriority] || 0;
      const currentLevel = priorityLevels[priority] || 0;

      if (currentLevel < minLevel) {
        return false;
      }
    }

    return true;
  }
}
