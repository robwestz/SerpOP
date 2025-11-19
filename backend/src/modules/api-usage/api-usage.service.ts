import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

export interface ApiQuota {
  limit: number;
  used: number;
  remaining: number;
  resetAt: Date;
  percentage: number;
}

export interface UsageByEndpoint {
  [endpoint: string]: number;
}

@Injectable()
export class ApiUsageService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  /**
   * Increment API usage for a user
   */
  async incrementUsage(
    userId: string,
    endpoint?: string,
  ): Promise<void> {
    const key = `api:usage:${userId}`;
    const endpointKey = endpoint ? `api:usage:${userId}:${endpoint}` : null;

    // Increment total usage
    let usage = await this.cacheManager.get<number>(key) || 0;
    usage++;
    await this.cacheManager.set(key, usage, 86400000); // 24h TTL

    // Increment endpoint-specific usage
    if (endpointKey) {
      let endpointUsage = await this.cacheManager.get<number>(endpointKey) || 0;
      endpointUsage++;
      await this.cacheManager.set(endpointKey, endpointUsage, 86400000);
    }
  }

  /**
   * Get current API quota for a user
   */
  async getQuota(
    userId: string,
    tier: 'free' | 'pro' | 'business' | 'enterprise' | 'white_label',
  ): Promise<ApiQuota> {
    const limits = this.getTierLimits(tier);
    const used = await this.cacheManager.get<number>(`api:usage:${userId}`) || 0;
    const remaining = Math.max(0, limits.limit - used);
    const percentage = limits.limit > 0 ? (used / limits.limit) * 100 : 0;

    // Reset time is start of next day
    const resetAt = new Date();
    resetAt.setHours(24, 0, 0, 0);

    return {
      limit: limits.limit,
      used,
      remaining,
      resetAt,
      percentage,
    };
  }

  /**
   * Get usage by endpoint
   */
  async getUsageByEndpoint(userId: string): Promise<UsageByEndpoint> {
    // This is a simplified version
    // In production, you'd query all keys matching pattern
    const commonEndpoints = [
      '/keywords',
      '/rankings',
      '/analytics',
      '/export',
      '/integrations',
    ];

    const usage: UsageByEndpoint = {};

    for (const endpoint of commonEndpoints) {
      const key = `api:usage:${userId}:${endpoint}`;
      const count = await this.cacheManager.get<number>(key) || 0;
      if (count > 0) {
        usage[endpoint] = count;
      }
    }

    return usage;
  }

  /**
   * Check if user has exceeded quota
   */
  async hasExceededQuota(
    userId: string,
    tier: 'free' | 'pro' | 'business' | 'enterprise' | 'white_label',
  ): Promise<boolean> {
    const quota = await this.getQuota(userId, tier);
    return quota.remaining <= 0;
  }

  /**
   * Check if user is approaching quota limit
   */
  async isApproachingLimit(
    userId: string,
    tier: 'free' | 'pro' | 'business' | 'enterprise' | 'white_label',
    threshold: number = 80, // percentage
  ): Promise<boolean> {
    const quota = await this.getQuota(userId, tier);
    return quota.percentage >= threshold;
  }

  /**
   * Reset usage for a user
   */
  async resetUsage(userId: string): Promise<void> {
    const key = `api:usage:${userId}`;
    await this.cacheManager.del(key);

    // Also reset endpoint-specific usage
    // In production, you'd delete all keys matching pattern
    const commonEndpoints = [
      '/keywords',
      '/rankings',
      '/analytics',
      '/export',
      '/integrations',
    ];

    for (const endpoint of commonEndpoints) {
      const endpointKey = `api:usage:${userId}:${endpoint}`;
      await this.cacheManager.del(endpointKey);
    }
  }

  /**
   * Get tier limits
   */
  private getTierLimits(tier: string): { limit: number } {
    const limits = {
      free: { limit: 1000 },
      pro: { limit: 50000 },
      business: { limit: 200000 },
      enterprise: { limit: 1000000 },
      white_label: { limit: Number.MAX_SAFE_INTEGER },
    };

    return limits[tier] || limits.free;
  }

  /**
   * Get usage history (last 30 days)
   * This is a placeholder - in production, you'd store daily snapshots
   */
  async getUsageHistory(
    userId: string,
    days: number = 30,
  ): Promise<Array<{ date: string; usage: number }>> {
    // Mock data for now
    const history: Array<{ date: string; usage: number }> = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);

      history.push({
        date: date.toISOString().split('T')[0],
        usage: Math.floor(Math.random() * 1000), // Mock data
      });
    }

    return history;
  }
}
