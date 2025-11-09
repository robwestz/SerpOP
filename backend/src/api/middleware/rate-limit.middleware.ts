import { Injectable, NestMiddleware, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private store: RateLimitStore = {};
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(
    windowMs: number = 60000, // 1 minute
    maxRequests: number = 100,
  ) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;

    // Clean up expired entries every minute
    setInterval(() => this.cleanup(), 60000);
  }

  async use(req: Request, res: Response, next: NextFunction) {
    const key = this.generateKey(req);
    const now = Date.now();

    // Get or create rate limit entry
    let entry = this.store[key];

    if (!entry || now > entry.resetTime) {
      // Create new entry or reset expired one
      entry = {
        count: 0,
        resetTime: now + this.windowMs,
      };
      this.store[key] = entry;
    }

    // Increment counter
    entry.count++;

    // Set rate limit headers
    const remaining = Math.max(0, this.maxRequests - entry.count);
    const resetTime = Math.ceil(entry.resetTime / 1000);

    res.setHeader('X-RateLimit-Limit', this.maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', remaining.toString());
    res.setHeader('X-RateLimit-Reset', resetTime.toString());

    // Check if rate limit exceeded
    if (entry.count > this.maxRequests) {
      const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
      res.setHeader('Retry-After', retryAfter.toString());

      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          message: 'Too many requests, please try again later',
          retryAfter,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    next();
  }

  private generateKey(req: Request): string {
    // Use user ID if authenticated, otherwise IP address
    const user = (req as any).user;
    const identifier = user?.userId || req.ip || 'anonymous';
    const path = req.path;

    return `ratelimit:${identifier}:${path}`;
  }

  private cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    for (const key in this.store) {
      if (this.store[key].resetTime < now) {
        keysToDelete.push(key);
      }
    }

    keysToDelete.forEach(key => delete this.store[key]);
  }
}

// Factory function for different rate limits
export function createRateLimitMiddleware(
  windowMs: number,
  maxRequests: number,
): typeof RateLimitMiddleware {
  return class extends RateLimitMiddleware {
    constructor() {
      super(windowMs, maxRequests);
    }
  };
}

// Predefined rate limits
export const StrictRateLimit = createRateLimitMiddleware(60000, 10); // 10 req/min
export const ModerateRateLimit = createRateLimitMiddleware(60000, 60); // 60 req/min
export const LenientRateLimit = createRateLimitMiddleware(60000, 100); // 100 req/min
