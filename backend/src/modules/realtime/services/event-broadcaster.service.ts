import { Injectable, Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import Redis from 'ioredis';
import {
  WebSocketEvent,
  BroadcastOptions,
  EventFilter,
  AuthenticatedSocket,
} from '../types/websocket.types';

/**
 * Event Broadcaster Service
 * Handles broadcasting events to rooms, users, and tenants
 */
@Injectable()
export class EventBroadcasterService {
  private readonly logger = new Logger(EventBroadcasterService.name);
  private readonly redis: Redis;
  private readonly pubRedis: Redis;
  private readonly subRedis: Redis;
  private server: Server | null = null;
  private readonly EVENT_HISTORY_TTL = 3600; // 1 hour
  private readonly MAX_HISTORY_SIZE = 100;

  constructor() {
    const redisConfig = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0', 10),
      retryStrategy: (times) => Math.min(times * 50, 2000),
    };

    this.redis = new Redis(redisConfig);
    this.pubRedis = new Redis(redisConfig);
    this.subRedis = new Redis(redisConfig);

    this.setupRedisListeners();
  }

  /**
   * Setup Redis event listeners
   */
  private setupRedisListeners() {
    this.redis.on('connect', () => {
      this.logger.log('Event Broadcaster connected to Redis');
    });

    this.redis.on('error', (error) => {
      this.logger.error(`Redis error: ${error.message}`);
    });

    // Subscribe to broadcast channel
    this.subRedis.subscribe('broadcast:events', (err) => {
      if (err) {
        this.logger.error(`Failed to subscribe to broadcast events: ${err.message}`);
      } else {
        this.logger.log('Subscribed to broadcast events channel');
      }
    });

    // Handle incoming broadcast messages
    this.subRedis.on('message', (channel, message) => {
      if (channel === 'broadcast:events') {
        this.handleBroadcastMessage(JSON.parse(message));
      }
    });
  }

  /**
   * Set Socket.IO server instance
   */
  setServer(server: Server) {
    this.server = server;
    this.logger.log('Socket.IO server instance set');
  }

  /**
   * Broadcast event to room
   */
  async broadcastToRoom<T = any>(
    roomId: string,
    event: string,
    data: T,
    options?: BroadcastOptions,
  ): Promise<void> {
    if (!this.server) {
      this.logger.error('Socket.IO server not initialized');
      return;
    }

    const wsEvent: WebSocketEvent<T> = {
      event,
      data,
      timestamp: new Date(),
      roomId,
      metadata: options?.metadata,
    };

    // Store in event history if requested
    if (options?.includeHistory) {
      await this.saveToHistory(roomId, wsEvent, options.ttl);
    }

    // Emit to room
    if (options?.excludeUserId) {
      this.server.to(roomId).except(options.excludeUserId).emit(event, wsEvent);
    } else {
      this.server.to(roomId).emit(event, wsEvent);
    }

    // Publish to Redis for other instances
    await this.publishBroadcastEvent({
      type: 'room',
      roomId,
      event,
      data: wsEvent,
      excludeUserId: options?.excludeUserId,
    });

    this.logger.debug(`Broadcast to room ${roomId}: ${event}`);
  }

  /**
   * Broadcast event to specific user
   */
  async broadcastToUser<T = any>(
    userId: string,
    event: string,
    data: T,
    options?: BroadcastOptions,
  ): Promise<void> {
    if (!this.server) {
      this.logger.error('Socket.IO server not initialized');
      return;
    }

    const wsEvent: WebSocketEvent<T> = {
      event,
      data,
      timestamp: new Date(),
      userId,
      metadata: options?.metadata,
    };

    // Find user sockets
    const userSockets = await this.getUserSockets(userId);

    // Emit to each user socket
    userSockets.forEach((socket) => {
      socket.emit(event, wsEvent);
    });

    // Publish to Redis for other instances
    await this.publishBroadcastEvent({
      type: 'user',
      userId,
      event,
      data: wsEvent,
    });

    this.logger.debug(`Broadcast to user ${userId}: ${event}`);
  }

  /**
   * Broadcast event to tenant
   */
  async broadcastToTenant<T = any>(
    tenantId: string,
    event: string,
    data: T,
    options?: BroadcastOptions,
  ): Promise<void> {
    if (!this.server) {
      this.logger.error('Socket.IO server not initialized');
      return;
    }

    const wsEvent: WebSocketEvent<T> = {
      event,
      data,
      timestamp: new Date(),
      metadata: { ...options?.metadata, tenantId },
    };

    // Get all tenant sockets
    const tenantSockets = await this.getTenantSockets(tenantId);

    // Emit to each tenant socket
    tenantSockets.forEach((socket) => {
      if (options?.excludeUserId && socket.userId === options.excludeUserId) {
        return;
      }
      socket.emit(event, wsEvent);
    });

    // Publish to Redis for other instances
    await this.publishBroadcastEvent({
      type: 'tenant',
      tenantId,
      event,
      data: wsEvent,
      excludeUserId: options?.excludeUserId,
    });

    this.logger.debug(`Broadcast to tenant ${tenantId}: ${event}`);
  }

  /**
   * Broadcast event globally
   */
  async broadcastGlobally<T = any>(
    event: string,
    data: T,
    options?: BroadcastOptions,
  ): Promise<void> {
    if (!this.server) {
      this.logger.error('Socket.IO server not initialized');
      return;
    }

    const wsEvent: WebSocketEvent<T> = {
      event,
      data,
      timestamp: new Date(),
      metadata: options?.metadata,
    };

    // Emit to all connected clients
    if (options?.excludeUserId) {
      const userSockets = await this.getUserSockets(options.excludeUserId);
      const excludeSocketIds = userSockets.map((s) => s.id);
      this.server.except(excludeSocketIds).emit(event, wsEvent);
    } else {
      this.server.emit(event, wsEvent);
    }

    // Publish to Redis for other instances
    await this.publishBroadcastEvent({
      type: 'global',
      event,
      data: wsEvent,
      excludeUserId: options?.excludeUserId,
    });

    this.logger.debug(`Global broadcast: ${event}`);
  }

  /**
   * Get event history for room
   */
  async getEventHistory(
    roomId: string,
    filter?: EventFilter,
  ): Promise<WebSocketEvent[]> {
    const key = this.getHistoryKey(roomId);
    const events = await this.redis.lrange(key, 0, this.MAX_HISTORY_SIZE - 1);

    let parsedEvents = events.map((e) => JSON.parse(e) as WebSocketEvent);

    // Apply filters
    if (filter) {
      parsedEvents = this.filterEvents(parsedEvents, filter);
    }

    return parsedEvents;
  }

  /**
   * Clear event history for room
   */
  async clearEventHistory(roomId: string): Promise<void> {
    const key = this.getHistoryKey(roomId);
    await this.redis.del(key);
    this.logger.log(`Event history cleared for room ${roomId}`);
  }

  /**
   * Save event to history
   */
  private async saveToHistory(
    roomId: string,
    event: WebSocketEvent,
    ttl?: number,
  ): Promise<void> {
    const key = this.getHistoryKey(roomId);

    // Add to list (prepend for newest first)
    await this.redis.lpush(key, JSON.stringify(event));

    // Trim to max size
    await this.redis.ltrim(key, 0, this.MAX_HISTORY_SIZE - 1);

    // Set expiry
    await this.redis.expire(key, ttl || this.EVENT_HISTORY_TTL);
  }

  /**
   * Get user sockets
   */
  private async getUserSockets(userId: string): Promise<AuthenticatedSocket[]> {
    if (!this.server) {
      return [];
    }

    const sockets = await this.server.fetchSockets();
    return sockets.filter(
      (socket) => (socket as any).userId === userId,
    ) as AuthenticatedSocket[];
  }

  /**
   * Get tenant sockets
   */
  private async getTenantSockets(tenantId: string): Promise<AuthenticatedSocket[]> {
    if (!this.server) {
      return [];
    }

    const sockets = await this.server.fetchSockets();
    return sockets.filter(
      (socket) => (socket as any).tenantId === tenantId,
    ) as AuthenticatedSocket[];
  }

  /**
   * Publish broadcast event to Redis
   */
  private async publishBroadcastEvent(message: any): Promise<void> {
    await this.pubRedis.publish('broadcast:events', JSON.stringify(message));
  }

  /**
   * Handle broadcast message from Redis
   */
  private handleBroadcastMessage(message: any): void {
    if (!this.server) {
      return;
    }

    const { type, event, data, roomId, userId, tenantId, excludeUserId } = message;

    switch (type) {
      case 'room':
        if (excludeUserId) {
          this.server.to(roomId).except(excludeUserId).emit(event, data);
        } else {
          this.server.to(roomId).emit(event, data);
        }
        break;

      case 'user':
        this.getUserSockets(userId).then((sockets) => {
          sockets.forEach((socket) => socket.emit(event, data));
        });
        break;

      case 'tenant':
        this.getTenantSockets(tenantId).then((sockets) => {
          sockets.forEach((socket) => {
            if (excludeUserId && socket.userId === excludeUserId) {
              return;
            }
            socket.emit(event, data);
          });
        });
        break;

      case 'global':
        if (excludeUserId) {
          this.getUserSockets(excludeUserId).then((userSockets) => {
            const excludeSocketIds = userSockets.map((s) => s.id);
            this.server.except(excludeSocketIds).emit(event, data);
          });
        } else {
          this.server.emit(event, data);
        }
        break;
    }
  }

  /**
   * Filter events based on criteria
   */
  private filterEvents(events: WebSocketEvent[], filter: EventFilter): WebSocketEvent[] {
    return events.filter((event) => {
      if (filter.eventTypes && !filter.eventTypes.includes(event.event)) {
        return false;
      }

      if (filter.userId && event.userId !== filter.userId) {
        return false;
      }

      if (filter.roomId && event.roomId !== filter.roomId) {
        return false;
      }

      if (filter.startDate && event.timestamp < filter.startDate) {
        return false;
      }

      if (filter.endDate && event.timestamp > filter.endDate) {
        return false;
      }

      return true;
    });
  }

  /**
   * Get history key for Redis
   */
  private getHistoryKey(roomId: string): string {
    return `event:history:${roomId}`;
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy() {
    await this.redis.quit();
    await this.pubRedis.quit();
    await this.subRedis.quit();
  }
}
