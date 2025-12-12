/**
 * @fileoverview Health Module
 * 
 * Provides health check endpoints for:
 * - Kubernetes liveness/readiness probes
 * - Load balancer health checks
 * - Service dependency monitoring
 */

import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HttpModule } from '@nestjs/axios';
import { HealthController } from './health.controller';
import { DatabaseHealthIndicator } from './indicators/database.health';
import { RedisHealthIndicator } from './indicators/redis.health';
import { BacowrHealthIndicator } from './indicators/bacowr.health';
import { SieXHealthIndicator } from './indicators/siex.health';

@Module({
  imports: [
    TerminusModule,
    HttpModule,
  ],
  controllers: [HealthController],
  providers: [
    DatabaseHealthIndicator,
    RedisHealthIndicator,
    BacowrHealthIndicator,
    SieXHealthIndicator,
  ],
})
export class HealthModule {}
