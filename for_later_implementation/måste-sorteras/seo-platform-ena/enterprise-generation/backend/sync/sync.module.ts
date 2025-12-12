/**
 * @fileoverview Sync Module
 * 
 * BLOCKER FIX: This module was missing and preventing app startup.
 * Handles data synchronization with external sources including:
 * - Google Search Console
 * - Google Analytics 4
 * - Third-party SEO tools (Ahrefs, SEMrush, Moz)
 * 
 * Supports both full and incremental sync strategies.
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { SyncController } from './sync.controller';
import { SyncService } from './sync.service';
import { SyncSchedulerService } from './services/sync-scheduler.service';
import { IncrementalSyncService } from './services/incremental-sync.service';
import { SyncStateManager } from './services/sync-state-manager.service';
import { SyncJob } from './entities/sync-job.entity';
import { SyncState } from './entities/sync-state.entity';
import { SyncLog } from './entities/sync-log.entity';
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([SyncJob, SyncState, SyncLog]),
    BullModule.registerQueue({
      name: 'sync-queue',
      defaultJobOptions: {
        removeOnComplete: 50,
        removeOnFail: 100,
        attempts: 5,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    }),
    ScheduleModule.forRoot(),
    IntegrationsModule,
  ],
  controllers: [SyncController],
  providers: [
    SyncService,
    SyncSchedulerService,
    IncrementalSyncService,
    SyncStateManager,
  ],
  exports: [SyncService, SyncStateManager],
})
export class SyncModule {}
