/**
 * @fileoverview API Rate Limiter
 * 
 * Per-tenant rate limiting:
 * - Configurable limits per plan
 * - Multiple rate limit windows
 * - Sliding window algorithm
 * - Redis-backed for clustering
 */

import {
  Injectable,
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import Redis from 'ioredis';
import { InjectRedis } from '@nestjs-modules/ioredis';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface RateLimitConfig {
  points: number;           // Number of requests
  duration: number;         // Per seconds
  blockDuration?: number;   // Block duration after limit exceeded (seconds)
  keyPrefix?: string;       // Redis key prefix
}

export interface PlanLimits {
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
  pipelineRunsPerDay: number;
  contentGenerationsPerDay: number;
  apiCallsPerDay: number;
  burstLimit: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number;
}

// Plan-based limits
const PLAN_LIMITS: Record<string, PlanLimits> = {
  free: {
    requestsPerMinute: 20,
    requestsPerHour: 100,
    requestsPerDay: 500,
    pipelineRunsPerDay: 5,
    contentGenerationsPerDay: 10,
    apiCallsPerDay: 100,
    burstLimit: 5,
  },
  starter: {
    requestsPerMinute: 60,
    requestsPerHour: 500,
    requestsPerDay: 2000,
    pipelineRunsPerDay: 20,
    contentGenerationsPerDay: 50,
    apiCallsPerDay: 500,
    burstLimit: 15,
  },
  professional: {
    requestsPerMinute: 120,
    requestsPerHour: 2000,
    requestsPerDay: 10000,
    pipelineRunsPerDay: 100,
    contentGenerationsPerDay: 200,
    apiCallsPerDay: 2000,
    burstLimit: 30,
  },
  enterprise: {
    requestsPerMinute: 300,
    requestsPerHour: 10000,
    requestsPerDay: 50000,
    pipelineRunsPerDay: 500,
    contentGenerationsPerDay: 1000,
    apiCallsPerDay: 10000,
    burstLimit: 100,
  },
};

// ═══════════════════════════════════════════════════════════════════════════
// RATE LIMITER SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class RateLimiterService {
  private readonly logger = new Logger(RateLimiterService.name);

  constructor(
    @InjectRedis()
    private readonly redis: Redis,
  ) {}

  /**
   * Check rate limit using sliding window
   */
  async checkLimit(
    key: string,
    config: RateLimitConfig,
  ): Promise<RateLimitResult> {
    const now = Date.now();
    const windowStart = now - config.duration * 1000;
    const redisKey = `ratelimit:${config.keyPrefix || 'default'}:${key}`;

    // Use Redis transaction
    const multi = this.redis.multi();

    // Remove old entries
    multi.zremrangebyscore(redisKey, 0, windowStart);

    // Count current entries
    multi.zcard(redisKey);

    // Add new entry (only if not blocked)
    multi.zadd(redisKey, now, `${now}-${Math.random()}`);

    // Set expiry
    multi.expire(redisKey, config.duration + 1);

    const results = await multi.exec();
    const currentCount = (results?.[1]?.[1] as number) || 0;

    const allowed = currentCount < config.points;
    const remaining = Math.max(0, config.points - currentCount - 1);
    const resetAt = new Date(now + config.duration * 1000);

    if (!allowed) {
      // Remove the entry we just added
      await this.redis.zremrangebyscore(redisKey, now, now);

      // Set block if configured
      if (config.blockDuration) {
        await this.redis.setex(
          `${redisKey}:blocked`,
          config.blockDuration,
          '1',
        );
      }

      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter: config.blockDuration || Math.ceil(config.duration / 2),
      };
    }

    return {
      allowed: true,
      remaining,
      resetAt,
    };
  }

  /**
   * Check if tenant is blocked
   */
  async isBlocked(key: string, keyPrefix: string = 'default'): Promise<boolean> {
    const blocked = await this.redis.get(`ratelimit:${keyPrefix}:${key}:blocked`);
    return blocked === '1';
  }

  /**
   * Get limits for a plan
   */
  getLimitsForPlan(plan: string): PlanLimits {
    return PLAN_LIMITS[plan] || PLAN_LIMITS.free;
  }

  /**
   * Check all rate limits for a tenant
   */
  async checkTenantLimits(
    tenantId: string,
    plan: string,
    limitType: 'api' | 'pipeline' | 'content' = 'api',
  ): Promise<RateLimitResult> {
    const limits = this.getLimitsForPlan(plan);

    // Check if blocked first
    if (await this.isBlocked(tenantId, 'tenant')) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(Date.now() + 60000),
        retryAfter: 60,
      };
    }

    // Check burst limit (per second)
    const burstResult = await this.checkLimit(tenantId, {
      points: limits.burstLimit,
      duration: 1,
      keyPrefix: 'burst',
    });

    if (!burstResult.allowed) {
      return burstResult;
    }

    // Check per-minute limit
    const minuteResult = await this.checkLimit(tenantId, {
      points: limits.requestsPerMinute,
      duration: 60,
      keyPrefix: 'minute',
    });

    if (!minuteResult.allowed) {
      return minuteResult;
    }

    // Check per-hour limit
    const hourResult = await this.checkLimit(tenantId, {
      points: limits.requestsPerHour,
      duration: 3600,
      keyPrefix: 'hour',
    });

    if (!hourResult.allowed) {
      return hourResult;
    }

    // Check daily limits based on type
    let dailyLimit: number;
    let keyPrefix: string;

    switch (limitType) {
      case 'pipeline':
        dailyLimit = limits.pipelineRunsPerDay;
        keyPrefix = 'pipeline_day';
        break;
      case 'content':
        dailyLimit = limits.contentGenerationsPerDay;
        keyPrefix = 'content_day';
        break;
      default:
        dailyLimit = limits.requestsPerDay;
        keyPrefix = 'api_day';
    }

    const dailyResult = await this.checkLimit(tenantId, {
      points: dailyLimit,
      duration: 86400, // 24 hours
      keyPrefix,
      blockDuration: 3600, // Block for 1 hour if daily limit exceeded
    });

    return dailyResult;
  }

  /**
   * Get usage statistics
   */
  async getUsageStats(tenantId: string): Promise<{
    minute: { used: number; limit: number };
    hour: { used: number; limit: number };
    day: { used: number; limit: number };
  }> {
    const now = Date.now();

    const [minuteCount, hourCount, dayCount] = await Promise.all([
      this.redis.zcount(`ratelimit:minute:${tenantId}`, now - 60000, now),
      this.redis.zcount(`ratelimit:hour:${tenantId}`, now - 3600000, now),
      this.redis.zcount(`ratelimit:api_day:${tenantId}`, now - 86400000, now),
    ]);

    // Would get actual limits from tenant's plan
    const limits = this.getLimitsForPlan('professional');

    return {
      minute: { used: minuteCount, limit: limits.requestsPerMinute },
      hour: { used: hourCount, limit: limits.requestsPerHour },
      day: { used: dayCount, limit: limits.requestsPerDay },
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// RATE LIMIT GUARD
// ═══════════════════════════════════════════════════════════════════════════

export const RATE_LIMIT_KEY = 'rateLimit';

export interface RateLimitOptions {
  limitType?: 'api' | 'pipeline' | 'content';
  skipIf?: (context: ExecutionContext) => boolean;
}

export const RateLimit = (options?: RateLimitOptions) =>
  Reflector.createDecorator<RateLimitOptions>();

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly logger = new Logger(RateLimitGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimiter: RateLimiterService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.get<RateLimitOptions>(
      RATE_LIMIT_KEY,
      context.getHandler(),
    );

    // Skip if no rate limit decorator or skipIf returns true
    if (options?.skipIf?.(context)) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const tenantId = request.user?.tenantId;
    const plan = request.user?.plan || 'free';

    if (!tenantId) {
      // No tenant context, use IP-based limiting
      const ip = request.ip || request.connection.remoteAddress;
      const result = await this.rateLimiter.checkLimit(ip, {
        points: 60,
        duration: 60,
        keyPrefix: 'anonymous',
      });

      this.setRateLimitHeaders(request.res, result, 60);

      if (!result.allowed) {
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: 'Rate limit exceeded',
            retryAfter: result.retryAfter,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      return true;
    }

    // Check tenant limits
    const result = await this.rateLimiter.checkTenantLimits(
      tenantId,
      plan,
      options?.limitType || 'api',
    );

    // Set rate limit headers
    const limits = this.rateLimiter.getLimitsForPlan(plan);
    this.setRateLimitHeaders(request.res, result, limits.requestsPerMinute);

    if (!result.allowed) {
      this.logger.warn(
        `Rate limit exceeded for tenant ${tenantId} (plan: ${plan})`,
      );

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: result.retryAfter,
          resetAt: result.resetAt.toISOString(),
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private setRateLimitHeaders(
    response: any,
    result: RateLimitResult,
    limit: number,
  ) {
    if (response) {
      response.setHeader('X-RateLimit-Limit', limit);
      response.setHeader('X-RateLimit-Remaining', result.remaining);
      response.setHeader('X-RateLimit-Reset', result.resetAt.toISOString());
      
      if (result.retryAfter) {
        response.setHeader('Retry-After', result.retryAfter);
      }
    }
  }
}
