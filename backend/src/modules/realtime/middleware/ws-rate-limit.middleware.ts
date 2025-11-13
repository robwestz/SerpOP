import { Injectable, Logger } from '@nestjs/common';
import { Socket } from 'socket.io';
import Redis from 'ioredis';
import { AuthenticatedSocket, RateLimitConfig } from '../types/websocket.types';

/**
 * WebSocket Rate Limiting Middleware
 * Implements rate limiting per connection using Redis
 */
@Injectable()
export class WsRateLimitMiddleware {
  private readonly logger = new Logger(WsRateLimitMiddleware.name);
  private readonly redis: Redis;
  private readonly rateLimitConfigs: Map<string, RateLimitConfig>;

  constructor() {
    // Initialize Redis client
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0', 10),
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
    });

    // Configure rate limits for different event types
    this.rateLimitConfigs = new Map([
      ['default', { points: 100, duration: 60 }], // 100 events per minute
      ['message', { points: 30, duration: 60 }], // 30 messages per minute
      ['typing', { points: 60, duration: 60 }], // 60 typing events per minute
      ['cursor', { points: 120, duration: 60 }], // 120 cursor updates per minute
      ['heartbeat', { points: 120, duration: 60 }], // 120 heartbeats per minute
      ['notification', { points: 50, duration: 60 }], // 50 notifications per minute
    ]);

    this.redis.on('connect', () => {
      this.logger.log('Connected to Redis for rate limiting');
    });

    this.redis.on('error', (error) => {
      this.logger.error(`Redis error: ${error.message}`);
    });
  }

  /**
   * Check if event is rate limited
   */
  async checkRateLimit(
    socket: AuthenticatedSocket,
    eventType: string,
  ): Promise<{ allowed: boolean; remaining?: number; resetIn?: number }> {
    const config = this.getRateLimitConfig(eventType);
    const key = this.getRateLimitKey(socket.userId, eventType);

    try {
      // Get current count
      const current = await this.redis.get(key);
      const count = current ? parseInt(current, 10) : 0;

      // Check if limit exceeded
      if (count >= config.points) {
        const ttl = await this.redis.ttl(key);
        this.logger.warn(
          `Rate limit exceeded for user ${socket.userId} on event ${eventType}`,
        );

        return {
          allowed: false,
          remaining: 0,
          resetIn: ttl > 0 ? ttl : config.duration,
        };
      }

      // Increment counter
      const multi = this.redis.multi();
      multi.incr(key);

      // Set expiry if first request in window
      if (count === 0) {
        multi.expire(key, config.duration);
      }

      await multi.exec();

      const remaining = config.points - count - 1;

      return {
        allowed: true,
        remaining,
      };
    } catch (error) {
      this.logger.error(`Rate limit check failed: ${error.message}`);
      // Allow request on error (fail open)
      return { allowed: true };
    }
  }

  /**
   * Get rate limit configuration for event type
   */
  private getRateLimitConfig(eventType: string): RateLimitConfig {
    // Extract base event type (e.g., "user:typing" -> "typing")
    const baseType = eventType.includes(':')
      ? eventType.split(':')[1]
      : eventType;

    return this.rateLimitConfigs.get(baseType) || this.rateLimitConfigs.get('default');
  }

  /**
   * Generate rate limit key for Redis
   */
  private getRateLimitKey(userId: string, eventType: string): string {
    return `ratelimit:ws:${userId}:${eventType}`;
  }

  /**
   * Reset rate limit for user and event
   */
  async resetRateLimit(userId: string, eventType: string): Promise<void> {
    const key = this.getRateLimitKey(userId, eventType);
    await this.redis.del(key);
    this.logger.log(`Rate limit reset for user ${userId} on event ${eventType}`);
  }

  /**
   * Get rate limit status
   */
  async getRateLimitStatus(
    userId: string,
    eventType: string,
  ): Promise<{ count: number; limit: number; remaining: number; resetIn: number }> {
    const config = this.getRateLimitConfig(eventType);
    const key = this.getRateLimitKey(userId, eventType);

    try {
      const current = await this.redis.get(key);
      const count = current ? parseInt(current, 10) : 0;
      const ttl = await this.redis.ttl(key);

      return {
        count,
        limit: config.points,
        remaining: Math.max(0, config.points - count),
        resetIn: ttl > 0 ? ttl : config.duration,
      };
    } catch (error) {
      this.logger.error(`Failed to get rate limit status: ${error.message}`);
      return {
        count: 0,
        limit: config.points,
        remaining: config.points,
        resetIn: config.duration,
      };
    }
  }

  /**
   * Cleanup on module destroy
   */
  async onModuleDestroy() {
    await this.redis.quit();
  }
}
