/**
 * @fileoverview Health Controller
 * 
 * Provides health check endpoints for container orchestration
 * and monitoring systems.
 */

import { Controller, Get } from '@nestjs/common';
import {
  HealthCheck,
  HealthCheckService,
  TypeOrmHealthIndicator,
  MemoryHealthIndicator,
  DiskHealthIndicator,
} from '@nestjs/terminus';
import { Public } from '../common/decorators/public.decorator';
import { DatabaseHealthIndicator } from './indicators/database.health';
import { RedisHealthIndicator } from './indicators/redis.health';
import { BacowrHealthIndicator } from './indicators/bacowr.health';
import { SieXHealthIndicator } from './indicators/siex.health';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
    private readonly memory: MemoryHealthIndicator,
    private readonly disk: DiskHealthIndicator,
    private readonly dbCustom: DatabaseHealthIndicator,
    private readonly redis: RedisHealthIndicator,
    private readonly bacowr: BacowrHealthIndicator,
    private readonly siex: SieXHealthIndicator,
  ) {}

  /**
   * Liveness probe - Is the service alive?
   * Used by Kubernetes to determine if pod should be restarted
   */
  @Get('live')
  @Public()
  @HealthCheck()
  checkLive() {
    return this.health.check([
      // Only basic checks - is the process running
      () => this.memory.checkHeap('memory_heap', 500 * 1024 * 1024), // 500MB
    ]);
  }

  /**
   * Readiness probe - Is the service ready to accept traffic?
   * Used by Kubernetes to determine if pod should receive traffic
   */
  @Get('ready')
  @Public()
  @HealthCheck()
  checkReady() {
    return this.health.check([
      // Check database connection
      () => this.db.pingCheck('database'),
      // Check Redis connection
      () => this.redis.isHealthy('redis'),
      // Memory check
      () => this.memory.checkHeap('memory_heap', 500 * 1024 * 1024),
    ]);
  }

  /**
   * Full health check - All services and dependencies
   * Used for monitoring dashboards and alerting
   */
  @Get()
  @Public()
  @HealthCheck()
  check() {
    return this.health.check([
      // Database
      () => this.db.pingCheck('database'),
      () => this.dbCustom.isHealthy('database_custom'),
      
      // Redis
      () => this.redis.isHealthy('redis'),
      
      // AI Services
      () => this.bacowr.isHealthy('bacowr'),
      () => this.siex.isHealthy('siex'),
      
      // Memory
      () => this.memory.checkHeap('memory_heap', 500 * 1024 * 1024),
      () => this.memory.checkRSS('memory_rss', 1000 * 1024 * 1024), // 1GB
      
      // Disk (if applicable)
      () => this.disk.checkStorage('storage', {
        path: '/',
        thresholdPercent: 0.9, // 90%
      }),
    ]);
  }

  /**
   * Detailed status for debugging
   */
  @Get('status')
  @Public()
  async getStatus() {
    const health = await this.health.check([
      () => this.db.pingCheck('database'),
      () => this.redis.isHealthy('redis'),
      () => this.bacowr.isHealthy('bacowr'),
      () => this.siex.isHealthy('siex'),
    ]);

    return {
      ...health,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: {
        used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      },
      version: process.env.npm_package_version || '1.0.0',
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development',
    };
  }
}
