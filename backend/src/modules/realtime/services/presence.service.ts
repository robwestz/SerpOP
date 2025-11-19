import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import {
  UserPresence,
  PresenceStatus,
  AuthenticatedSocket,
  ConnectionMetadata,
} from '../types/websocket.types';

/**
 * Presence Service
 * Manages user online/offline status and presence tracking
 */
@Injectable()
export class PresenceService {
  private readonly logger = new Logger(PresenceService.name);
  private readonly redis: Redis;
  private readonly pubRedis: Redis;
  private readonly subRedis: Redis;
  private readonly PRESENCE_TTL = 300; // 5 minutes
  private readonly HEARTBEAT_INTERVAL = 30; // 30 seconds
  private readonly connections: Map<string, ConnectionMetadata>;

  constructor() {
    // Initialize Redis clients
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
    this.connections = new Map();

    this.setupRedisListeners();
  }

  /**
   * Setup Redis event listeners
   */
  private setupRedisListeners() {
    this.redis.on('connect', () => {
      this.logger.log('Presence Service connected to Redis');
    });

    this.redis.on('error', (error) => {
      this.logger.error(`Redis error: ${error.message}`);
    });

    // Subscribe to presence updates
    this.subRedis.subscribe('presence:updates', (err) => {
      if (err) {
        this.logger.error(`Failed to subscribe to presence updates: ${err.message}`);
      } else {
        this.logger.log('Subscribed to presence updates channel');
      }
    });
  }

  /**
   * Register user connection
   */
  async registerConnection(socket: AuthenticatedSocket): Promise<void> {
    const metadata: ConnectionMetadata = {
      socketId: socket.id,
      userId: socket.userId,
      tenantId: socket.tenantId,
      connectedAt: socket.connectedAt || new Date(),
      lastActivity: new Date(),
      rooms: [],
      deviceInfo: {
        userAgent: socket.handshake.headers['user-agent'],
        ip: socket.handshake.address,
      },
    };

    // Store connection metadata
    this.connections.set(socket.id, metadata);

    // Set user as online in Redis
    await this.setPresence(socket.userId, socket.tenantId, PresenceStatus.ONLINE, {
      device: this.getDeviceType(socket.handshake.headers['user-agent']),
      browser: this.getBrowserInfo(socket.handshake.headers['user-agent']),
    });

    // Publish presence update
    await this.publishPresenceUpdate(socket.userId, socket.tenantId, PresenceStatus.ONLINE);

    this.logger.log(`User ${socket.userId} connected (socket: ${socket.id})`);
  }

  /**
   * Unregister user connection
   */
  async unregisterConnection(socket: AuthenticatedSocket): Promise<void> {
    this.connections.delete(socket.id);

    // Check if user has other active connections
    const hasOtherConnections = Array.from(this.connections.values()).some(
      (conn) => conn.userId === socket.userId,
    );

    if (!hasOtherConnections) {
      // Set user as offline
      await this.setPresence(socket.userId, socket.tenantId, PresenceStatus.OFFLINE);
      await this.publishPresenceUpdate(socket.userId, socket.tenantId, PresenceStatus.OFFLINE);
      this.logger.log(`User ${socket.userId} disconnected and set offline`);
    } else {
      this.logger.log(
        `User ${socket.userId} still has active connections, keeping online status`,
      );
    }
  }

  /**
   * Update user presence
   */
  async updatePresence(
    userId: string,
    tenantId: string,
    status: PresenceStatus,
    metadata?: any,
  ): Promise<void> {
    await this.setPresence(userId, tenantId, status, metadata);
    await this.publishPresenceUpdate(userId, tenantId, status, metadata);
    this.logger.log(`User ${userId} presence updated to ${status}`);
  }

  /**
   * Set user presence in Redis
   */
  private async setPresence(
    userId: string,
    tenantId: string,
    status: PresenceStatus,
    metadata?: any,
  ): Promise<void> {
    const presence: UserPresence = {
      userId,
      tenantId,
      status,
      lastSeen: new Date(),
      metadata,
    };

    const key = this.getPresenceKey(userId, tenantId);
    await this.redis.setex(key, this.PRESENCE_TTL, JSON.stringify(presence));
  }

  /**
   * Get user presence
   */
  async getPresence(userId: string, tenantId: string): Promise<UserPresence | null> {
    const key = this.getPresenceKey(userId, tenantId);
    const data = await this.redis.get(key);

    if (!data) {
      return null;
    }

    return JSON.parse(data);
  }

  /**
   * Get multiple users' presence
   */
  async getMultiplePresence(
    userIds: string[],
    tenantId: string,
  ): Promise<Map<string, UserPresence>> {
    const presenceMap = new Map<string, UserPresence>();

    const pipeline = this.redis.pipeline();
    userIds.forEach((userId) => {
      const key = this.getPresenceKey(userId, tenantId);
      pipeline.get(key);
    });

    const results = await pipeline.exec();

    if (results) {
      results.forEach((result, index) => {
        if (result && result[1]) {
          const presence = JSON.parse(result[1] as string);
          presenceMap.set(userIds[index], presence);
        }
      });
    }

    return presenceMap;
  }

  /**
   * Get all online users for tenant
   */
  async getOnlineUsers(tenantId: string): Promise<UserPresence[]> {
    const pattern = this.getPresenceKey('*', tenantId);
    const keys = await this.redis.keys(pattern);

    if (keys.length === 0) {
      return [];
    }

    const pipeline = this.redis.pipeline();
    keys.forEach((key) => pipeline.get(key));
    const results = await pipeline.exec();

    const onlineUsers: UserPresence[] = [];
    if (results) {
      results.forEach((result) => {
        if (result && result[1]) {
          const presence = JSON.parse(result[1] as string);
          if (presence.status === PresenceStatus.ONLINE) {
            onlineUsers.push(presence);
          }
        }
      });
    }

    return onlineUsers;
  }

  /**
   * Update heartbeat for socket
   */
  async updateHeartbeat(socket: AuthenticatedSocket): Promise<void> {
    const metadata = this.connections.get(socket.id);
    if (metadata) {
      metadata.lastActivity = new Date();
      this.connections.set(socket.id, metadata);

      // Refresh presence TTL
      const key = this.getPresenceKey(socket.userId, socket.tenantId);
      await this.redis.expire(key, this.PRESENCE_TTL);
    }
  }

  /**
   * Publish presence update to Redis pub/sub
   */
  private async publishPresenceUpdate(
    userId: string,
    tenantId: string,
    status: PresenceStatus,
    metadata?: any,
  ): Promise<void> {
    const update = {
      userId,
      tenantId,
      status,
      timestamp: new Date(),
      metadata,
    };

    await this.pubRedis.publish('presence:updates', JSON.stringify(update));
  }

  /**
   * Get presence key for Redis
   */
  private getPresenceKey(userId: string, tenantId: string): string {
    return `presence:${tenantId}:${userId}`;
  }

  /**
   * Get device type from user agent
   */
  private getDeviceType(userAgent?: string): string {
    if (!userAgent) return 'unknown';
    if (/mobile/i.test(userAgent)) return 'mobile';
    if (/tablet/i.test(userAgent)) return 'tablet';
    return 'desktop';
  }

  /**
   * Get browser info from user agent
   */
  private getBrowserInfo(userAgent?: string): string {
    if (!userAgent) return 'unknown';
    if (/chrome/i.test(userAgent)) return 'chrome';
    if (/firefox/i.test(userAgent)) return 'firefox';
    if (/safari/i.test(userAgent)) return 'safari';
    if (/edge/i.test(userAgent)) return 'edge';
    return 'unknown';
  }

  /**
   * Get connection metadata
   */
  getConnection(socketId: string): ConnectionMetadata | undefined {
    return this.connections.get(socketId);
  }

  /**
   * Get all connections for user
   */
  getUserConnections(userId: string): ConnectionMetadata[] {
    return Array.from(this.connections.values()).filter(
      (conn) => conn.userId === userId,
    );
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
