import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { GA4RealtimeService } from '../services/ga4-realtime.service';

/**
 * GA4 WebSocket Gateway
 * Handles real-time data streaming via WebSocket
 *
 * Features:
 * - Real-time data broadcasting
 * - Client subscription management
 * - Event broadcasting
 * - Heartbeat & reconnection logic
 * - Per-connection data streaming
 */
@WebSocketGateway({
  namespace: 'ga4',
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class GA4WebSocketGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(GA4WebSocketGateway.name);

  // Track active subscriptions
  private subscriptions = new Map<
    string,
    {
      connectionId: string;
      tenantId: string;
      interval: number;
      lastUpdate: Date;
    }
  >();

  constructor(private ga4RealtimeService: GA4RealtimeService) {}

  /**
   * Gateway initialization
   */
  afterInit(server: Server) {
    this.logger.log('GA4 WebSocket Gateway initialized');
  }

  /**
   * Handle new client connection
   */
  handleConnection(@ConnectedSocket() client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);

    // Send welcome message
    client.emit('connected', {
      message: 'Connected to GA4 real-time data stream',
      clientId: client.id,
      timestamp: new Date(),
    });
  }

  /**
   * Handle client disconnection
   */
  handleDisconnect(@ConnectedSocket() client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);

    // Clean up subscriptions
    this.subscriptions.delete(client.id);
  }

  /**
   * Subscribe to real-time data for a connection
   */
  @SubscribeMessage('subscribe')
  handleSubscribe(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      connectionId: string;
      tenantId: string;
      interval?: number;
    },
  ) {
    this.logger.log(
      `Client ${client.id} subscribing to connection: ${data.connectionId}`,
    );

    // Validate payload
    if (!data.connectionId || !data.tenantId) {
      client.emit('error', {
        message: 'Invalid subscription data',
        timestamp: new Date(),
      });
      return;
    }

    // Store subscription
    this.subscriptions.set(client.id, {
      connectionId: data.connectionId,
      tenantId: data.tenantId,
      interval: data.interval || 30000, // Default 30 seconds
      lastUpdate: new Date(),
    });

    // Join room for this connection
    client.join(`connection:${data.connectionId}`);

    // Send confirmation
    client.emit('subscribed', {
      connectionId: data.connectionId,
      interval: data.interval || 30000,
      timestamp: new Date(),
    });

    // Send initial data
    this.sendRealtimeUpdate(client.id).catch(error => {
      this.logger.error(`Failed to send initial data: ${error.message}`);
    });
  }

  /**
   * Unsubscribe from real-time data
   */
  @SubscribeMessage('unsubscribe')
  handleUnsubscribe(@ConnectedSocket() client: Socket) {
    this.logger.log(`Client ${client.id} unsubscribing`);

    const subscription = this.subscriptions.get(client.id);
    if (subscription) {
      // Leave room
      client.leave(`connection:${subscription.connectionId}`);

      // Remove subscription
      this.subscriptions.delete(client.id);

      // Send confirmation
      client.emit('unsubscribed', {
        timestamp: new Date(),
      });
    }
  }

  /**
   * Get current real-time data on demand
   */
  @SubscribeMessage('get_realtime')
  async handleGetRealtime(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      connectionId: string;
      tenantId: string;
    },
  ) {
    this.logger.log(`Client ${client.id} requesting real-time data`);

    try {
      const realtimeData = await this.ga4RealtimeService.getRealtimeDashboard(
        data.connectionId,
        data.tenantId,
      );

      client.emit('realtime_data', {
        data: realtimeData,
        timestamp: new Date(),
      });
    } catch (error) {
      this.logger.error(`Failed to get real-time data: ${error.message}`);
      client.emit('error', {
        message: error.message || 'Failed to fetch real-time data',
        timestamp: new Date(),
      });
    }
  }

  /**
   * Heartbeat to keep connection alive
   */
  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    client.emit('pong', {
      timestamp: new Date(),
    });
  }

  /**
   * Broadcast real-time updates to all subscribed clients
   * Runs every 30 seconds
   */
  @Interval(30000)
  async broadcastRealtimeUpdates() {
    if (this.subscriptions.size === 0) {
      return;
    }

    this.logger.debug(`Broadcasting updates to ${this.subscriptions.size} clients`);

    for (const [clientId, subscription] of this.subscriptions.entries()) {
      try {
        await this.sendRealtimeUpdate(clientId);
      } catch (error) {
        this.logger.error(
          `Failed to send update to client ${clientId}: ${error.message}`,
        );
      }
    }
  }

  /**
   * Send real-time update to a specific client
   */
  private async sendRealtimeUpdate(clientId: string): Promise<void> {
    const subscription = this.subscriptions.get(clientId);
    if (!subscription) {
      return;
    }

    const { connectionId, tenantId } = subscription;

    try {
      // Fetch real-time data
      const realtimeData = await this.ga4RealtimeService.getRealtimeDashboard(
        connectionId,
        tenantId,
      );

      // Send to client
      this.server.to(clientId).emit('realtime_update', {
        connectionId,
        data: realtimeData,
        timestamp: new Date(),
      });

      // Update last update time
      subscription.lastUpdate = new Date();
    } catch (error) {
      this.logger.error(
        `Failed to fetch real-time data for connection ${connectionId}: ${error.message}`,
      );

      // Send error to client
      this.server.to(clientId).emit('error', {
        message: 'Failed to fetch real-time data',
        connectionId,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Broadcast event to all clients subscribed to a connection
   */
  broadcastToConnection(connectionId: string, event: string, data: any): void {
    this.logger.debug(`Broadcasting ${event} to connection: ${connectionId}`);

    this.server.to(`connection:${connectionId}`).emit(event, {
      connectionId,
      data,
      timestamp: new Date(),
    });
  }

  /**
   * Broadcast conversion event
   */
  broadcastConversion(connectionId: string, conversion: any): void {
    this.broadcastToConnection(connectionId, 'conversion', conversion);
  }

  /**
   * Broadcast traffic spike alert
   */
  broadcastTrafficSpike(connectionId: string, spike: any): void {
    this.broadcastToConnection(connectionId, 'traffic_spike', spike);
  }

  /**
   * Broadcast custom event
   */
  broadcastCustomEvent(connectionId: string, eventName: string, eventData: any): void {
    this.broadcastToConnection(connectionId, 'custom_event', {
      eventName,
      eventData,
    });
  }

  /**
   * Get active subscriptions count
   */
  getActiveSubscriptionsCount(): number {
    return this.subscriptions.size;
  }

  /**
   * Get subscriptions for a specific connection
   */
  getConnectionSubscriptions(connectionId: string): number {
    let count = 0;
    for (const subscription of this.subscriptions.values()) {
      if (subscription.connectionId === connectionId) {
        count++;
      }
    }
    return count;
  }

  /**
   * Cleanup stale subscriptions
   * Removes subscriptions that haven't been updated in 5 minutes
   */
  @Interval(300000) // Every 5 minutes
  cleanupStaleSubscriptions(): void {
    const now = new Date();
    const staleThreshold = 5 * 60 * 1000; // 5 minutes
    let cleanedCount = 0;

    for (const [clientId, subscription] of this.subscriptions.entries()) {
      const timeSinceUpdate = now.getTime() - subscription.lastUpdate.getTime();

      if (timeSinceUpdate > staleThreshold) {
        this.subscriptions.delete(clientId);
        cleanedCount++;
        this.logger.debug(`Removed stale subscription for client: ${clientId}`);
      }
    }

    if (cleanedCount > 0) {
      this.logger.log(`Cleaned up ${cleanedCount} stale subscriptions`);
    }
  }
}
