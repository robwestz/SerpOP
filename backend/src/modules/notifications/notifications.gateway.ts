import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { Notification } from './entities/notification.entity';

/**
 * WebSocket Gateway for real-time notifications
 *
 * Handles:
 * - Client connections/disconnections
 * - Broadcasting notifications to connected users
 * - Marking notifications as read
 * - Real-time notification delivery
 */
@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true,
  },
  namespace: '/notifications',
})
export class NotificationsGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  // Track connected users: userId -> socketId[]
  private connectedUsers: Map<string, Set<string>> = new Map();

  constructor(private readonly notificationsService: NotificationsService) {}

  /**
   * Handle client connection
   */
  async handleConnection(client: Socket) {
    try {
      // Extract user info from handshake (assumes JWT in auth header or query)
      const userId = this.extractUserId(client);
      const tenantId = this.extractTenantId(client);

      if (!userId || !tenantId) {
        console.log('Client connection rejected: Missing auth');
        client.disconnect();
        return;
      }

      // Store connection
      if (!this.connectedUsers.has(userId)) {
        this.connectedUsers.set(userId, new Set());
      }
      this.connectedUsers.get(userId)!.add(client.id);

      // Join user-specific room
      client.join(`user:${userId}`);
      client.join(`tenant:${tenantId}`);

      console.log(`Client connected: ${client.id} (User: ${userId})`);

      // Send unread count on connection
      const unreadCount = await this.notificationsService.getUnreadCount(
        userId,
        tenantId,
      );

      client.emit('unread-count', { count: unreadCount });

      // Send recent notifications
      const { notifications } = await this.notificationsService.findAll(
        userId,
        tenantId,
        { limit: 10 },
      );

      client.emit('notifications-history', { notifications });
    } catch (error) {
      console.error('Connection error:', error);
      client.disconnect();
    }
  }

  /**
   * Handle client disconnection
   */
  handleDisconnect(client: Socket) {
    const userId = this.extractUserId(client);

    if (userId) {
      const userSockets = this.connectedUsers.get(userId);
      if (userSockets) {
        userSockets.delete(client.id);
        if (userSockets.size === 0) {
          this.connectedUsers.delete(userId);
        }
      }
    }

    console.log(`Client disconnected: ${client.id}`);
  }

  /**
   * Client subscribes to mark notification as read
   */
  @SubscribeMessage('mark-as-read')
  async handleMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { notificationId: string },
  ) {
    try {
      const userId = this.extractUserId(client);
      const tenantId = this.extractTenantId(client);

      if (!userId || !tenantId) {
        return { success: false, error: 'Unauthorized' };
      }

      await this.notificationsService.markAsRead(
        data.notificationId,
        userId,
        tenantId,
      );

      // Send updated unread count
      const unreadCount = await this.notificationsService.getUnreadCount(
        userId,
        tenantId,
      );

      client.emit('unread-count', { count: unreadCount });

      return { success: true };
    } catch (error) {
      console.error('Mark as read error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Client subscribes to mark all notifications as read
   */
  @SubscribeMessage('mark-all-as-read')
  async handleMarkAllAsRead(@ConnectedSocket() client: Socket) {
    try {
      const userId = this.extractUserId(client);
      const tenantId = this.extractTenantId(client);

      if (!userId || !tenantId) {
        return { success: false, error: 'Unauthorized' };
      }

      await this.notificationsService.markAllAsRead(userId, tenantId);

      client.emit('unread-count', { count: 0 });

      return { success: true };
    } catch (error) {
      console.error('Mark all as read error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Client subscribes to delete notification
   */
  @SubscribeMessage('delete-notification')
  async handleDeleteNotification(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { notificationId: string },
  ) {
    try {
      const userId = this.extractUserId(client);
      const tenantId = this.extractTenantId(client);

      if (!userId || !tenantId) {
        return { success: false, error: 'Unauthorized' };
      }

      await this.notificationsService.remove(
        data.notificationId,
        userId,
        tenantId,
      );

      return { success: true };
    } catch (error) {
      console.error('Delete notification error:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Send notification to a specific user
   */
  async sendToUser(userId: string, notification: Notification) {
    this.server.to(`user:${userId}`).emit('notification', notification);
  }

  /**
   * Send notification to all users in a tenant
   */
  async sendToTenant(tenantId: string, notification: Notification) {
    this.server.to(`tenant:${tenantId}`).emit('notification', notification);
  }

  /**
   * Broadcast notification to all connected clients
   */
  async broadcast(notification: Notification) {
    this.server.emit('notification', notification);
  }

  /**
   * Update unread count for a user
   */
  async updateUnreadCount(userId: string, count: number) {
    this.server.to(`user:${userId}`).emit('unread-count', { count });
  }

  /**
   * Extract user ID from socket handshake
   */
  private extractUserId(client: Socket): string | null {
    // Try to get from auth query parameter
    const userId = client.handshake.query.userId as string;
    if (userId) return userId;

    // Try to get from auth header (would need JWT parsing in production)
    // For now, return null if not found
    return null;
  }

  /**
   * Extract tenant ID from socket handshake
   */
  private extractTenantId(client: Socket): string | null {
    // Try to get from auth query parameter
    const tenantId = client.handshake.query.tenantId as string;
    if (tenantId) return tenantId;

    // Try to get from auth header (would need JWT parsing in production)
    return null;
  }

  /**
   * Get connected users count
   */
  getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }

  /**
   * Check if user is connected
   */
  isUserConnected(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }
}
