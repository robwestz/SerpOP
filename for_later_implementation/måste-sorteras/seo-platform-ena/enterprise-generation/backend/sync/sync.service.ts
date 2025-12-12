/**
 * @fileoverview Sync Service
 * 
 * Orchestrates data synchronization from multiple sources.
 * Supports full sync, incremental sync, and delta detection.
 */

import { Injectable, Logger, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository } from 'typeorm';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SyncJob, SyncJobStatus, SyncSource } from './entities/sync-job.entity';
import { SyncState } from './entities/sync-state.entity';
import { SyncLog, LogLevel } from './entities/sync-log.entity';
import { IncrementalSyncService } from './services/incremental-sync.service';
import { SyncStateManager } from './services/sync-state-manager.service';
import { 
  CreateSyncJobDto, 
  SyncJobResponseDto, 
  SyncStatusDto,
  SyncConfigDto 
} from './dto/sync.dto';

export interface SyncResult {
  recordsProcessed: number;
  recordsCreated: number;
  recordsUpdated: number;
  recordsDeleted: number;
  errors: string[];
  duration: number;
}

@Injectable()
export class SyncService {
  private readonly logger = new Logger(SyncService.name);

  constructor(
    @InjectRepository(SyncJob)
    private readonly jobRepo: Repository<SyncJob>,
    @InjectRepository(SyncState)
    private readonly stateRepo: Repository<SyncState>,
    @InjectRepository(SyncLog)
    private readonly logRepo: Repository<SyncLog>,
    @InjectQueue('sync-queue')
    private readonly syncQueue: Queue,
    private readonly incrementalSync: IncrementalSyncService,
    private readonly stateManager: SyncStateManager,
  ) {}

  /**
   * Create and queue a new sync job
   */
  async createSyncJob(
    dto: CreateSyncJobDto,
    tenantId: string,
    userId: string,
  ): Promise<SyncJobResponseDto> {
    this.logger.log(`Creating sync job for ${dto.source} (tenant: ${tenantId})`);

    // Check for existing active sync
    const activeSync = await this.jobRepo.findOne({
      where: {
        tenantId,
        source: dto.source,
        status: SyncJobStatus.RUNNING,
      },
    });

    if (activeSync) {
      throw new ConflictException(`Sync for ${dto.source} is already in progress`);
    }

    // Create job record
    const job = this.jobRepo.create({
      tenantId,
      userId,
      source: dto.source,
      syncType: dto.syncType || 'INCREMENTAL',
      config: dto.config || {},
      status: SyncJobStatus.QUEUED,
      priority: dto.priority || 5,
    });
    await this.jobRepo.save(job);

    // Queue the job
    const queueJob = await this.syncQueue.add(
      'sync',
      {
        jobId: job.id,
        tenantId,
        source: dto.source,
        syncType: job.syncType,
        config: job.config,
      },
      {
        priority: job.priority,
        jobId: job.id,
      }
    );

    this.logger.log(`Sync job ${job.id} queued with Bull job ${queueJob.id}`);

    return {
      id: job.id,
      status: job.status,
      source: job.source,
      syncType: job.syncType,
      createdAt: job.createdAt,
      estimatedCompletion: this.estimateCompletion(dto.source),
    };
  }

  /**
   * Execute sync for a specific source
   */
  async executeSync(
    jobId: string,
    tenantId: string,
    source: SyncSource,
    syncType: 'FULL' | 'INCREMENTAL',
    config: SyncConfigDto,
  ): Promise<SyncResult> {
    const startTime = Date.now();
    const job = await this.jobRepo.findOne({ where: { id: jobId } });

    if (!job) {
      throw new NotFoundException(`Sync job ${jobId} not found`);
    }

    // Update status to running
    job.status = SyncJobStatus.RUNNING;
    job.startedAt = new Date();
    await this.jobRepo.save(job);

    await this.log(jobId, LogLevel.INFO, `Starting ${syncType} sync for ${source}`);

    const result: SyncResult = {
      recordsProcessed: 0,
      recordsCreated: 0,
      recordsUpdated: 0,
      recordsDeleted: 0,
      errors: [],
      duration: 0,
    };

    try {
      // Get last sync state for incremental
      const lastState = syncType === 'INCREMENTAL'
        ? await this.stateManager.getLastSyncState(tenantId, source)
        : null;

      // Execute source-specific sync
      switch (source) {
        case SyncSource.GOOGLE_SEARCH_CONSOLE:
          await this.syncGSC(jobId, tenantId, config, lastState, result);
          break;
        case SyncSource.GOOGLE_ANALYTICS:
          await this.syncGA4(jobId, tenantId, config, lastState, result);
          break;
        case SyncSource.AHREFS:
          await this.syncAhrefs(jobId, tenantId, config, lastState, result);
          break;
        case SyncSource.SEMRUSH:
          await this.syncSemrush(jobId, tenantId, config, lastState, result);
          break;
        case SyncSource.MOZ:
          await this.syncMoz(jobId, tenantId, config, lastState, result);
          break;
        default:
          throw new Error(`Unsupported sync source: ${source}`);
      }

      // Update sync state
      await this.stateManager.updateSyncState(tenantId, source, {
        lastSyncAt: new Date(),
        lastCursor: result['lastCursor'],
        recordCount: result.recordsProcessed,
      });

      // Update job status
      job.status = SyncJobStatus.COMPLETED;
      job.completedAt = new Date();
      job.result = result;
      await this.jobRepo.save(job);

      await this.log(jobId, LogLevel.INFO, `Sync completed: ${result.recordsProcessed} records processed`);

    } catch (error) {
      result.errors.push(error.message);
      job.status = SyncJobStatus.FAILED;
      job.error = error.message;
      job.completedAt = new Date();
      await this.jobRepo.save(job);

      await this.log(jobId, LogLevel.ERROR, `Sync failed: ${error.message}`);
      throw error;
    }

    result.duration = Date.now() - startTime;
    return result;
  }

  /**
   * Google Search Console sync
   */
  private async syncGSC(
    jobId: string,
    tenantId: string,
    config: SyncConfigDto,
    lastState: SyncState | null,
    result: SyncResult,
  ): Promise<void> {
    await this.log(jobId, LogLevel.INFO, 'Starting GSC sync');

    // Determine date range
    const endDate = new Date();
    const startDate = lastState?.lastSyncAt || new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

    // GSC API has a 3-day delay
    endDate.setDate(endDate.getDate() - 3);

    // Sync performance data
    await this.log(jobId, LogLevel.INFO, `Fetching GSC data from ${startDate.toISOString()} to ${endDate.toISOString()}`);

    // TODO: Implement actual GSC API calls via IntegrationsModule
    // For now, this is the structure that will be used:
    /*
    const gscClient = this.integrationsModule.getGSCClient(tenantId);
    const data = await gscClient.searchAnalytics.query({
      siteUrl: config.siteUrl,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      dimensions: ['query', 'page', 'date'],
      rowLimit: 25000,
    });
    
    for (const row of data.rows) {
      // Upsert keyword/ranking data
      result.recordsProcessed++;
    }
    */

    // Placeholder for demonstration
    result.recordsProcessed = 100;
    result.recordsCreated = 50;
    result.recordsUpdated = 50;
  }

  /**
   * Google Analytics 4 sync
   */
  private async syncGA4(
    jobId: string,
    tenantId: string,
    config: SyncConfigDto,
    lastState: SyncState | null,
    result: SyncResult,
  ): Promise<void> {
    await this.log(jobId, LogLevel.INFO, 'Starting GA4 sync');

    // TODO: Implement GA4 Data API integration
    result.recordsProcessed = 75;
    result.recordsCreated = 30;
    result.recordsUpdated = 45;
  }

  /**
   * Ahrefs sync
   */
  private async syncAhrefs(
    jobId: string,
    tenantId: string,
    config: SyncConfigDto,
    lastState: SyncState | null,
    result: SyncResult,
  ): Promise<void> {
    await this.log(jobId, LogLevel.INFO, 'Starting Ahrefs sync');

    // TODO: Implement Ahrefs API integration
    result.recordsProcessed = 200;
    result.recordsCreated = 100;
    result.recordsUpdated = 100;
  }

  /**
   * SEMrush sync
   */
  private async syncSemrush(
    jobId: string,
    tenantId: string,
    config: SyncConfigDto,
    lastState: SyncState | null,
    result: SyncResult,
  ): Promise<void> {
    await this.log(jobId, LogLevel.INFO, 'Starting SEMrush sync');

    // TODO: Implement SEMrush API integration
    result.recordsProcessed = 150;
    result.recordsCreated = 80;
    result.recordsUpdated = 70;
  }

  /**
   * Moz sync
   */
  private async syncMoz(
    jobId: string,
    tenantId: string,
    config: SyncConfigDto,
    lastState: SyncState | null,
    result: SyncResult,
  ): Promise<void> {
    await this.log(jobId, LogLevel.INFO, 'Starting Moz sync');

    // TODO: Implement Moz API integration
    result.recordsProcessed = 50;
    result.recordsCreated = 25;
    result.recordsUpdated = 25;
  }

  /**
   * Get sync job status
   */
  async getJobStatus(jobId: string, tenantId: string): Promise<SyncStatusDto> {
    const job = await this.jobRepo.findOne({
      where: { id: jobId, tenantId },
    });

    if (!job) {
      throw new NotFoundException(`Sync job ${jobId} not found`);
    }

    const logs = await this.logRepo.find({
      where: { jobId },
      order: { createdAt: 'DESC' },
      take: 10,
    });

    return {
      id: job.id,
      status: job.status,
      source: job.source,
      syncType: job.syncType,
      progress: this.calculateProgress(job),
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      result: job.result,
      error: job.error,
      recentLogs: logs.map(l => ({
        level: l.level,
        message: l.message,
        timestamp: l.createdAt,
      })),
    };
  }

  /**
   * Get sync history for tenant
   */
  async getSyncHistory(
    tenantId: string,
    options: {
      source?: SyncSource;
      limit?: number;
      offset?: number;
    },
  ): Promise<{ items: SyncJob[]; total: number }> {
    const qb = this.jobRepo
      .createQueryBuilder('job')
      .where('job.tenantId = :tenantId', { tenantId })
      .orderBy('job.createdAt', 'DESC');

    if (options.source) {
      qb.andWhere('job.source = :source', { source: options.source });
    }

    const [items, total] = await qb
      .skip(options.offset || 0)
      .take(options.limit || 20)
      .getManyAndCount();

    return { items, total };
  }

  /**
   * Cancel a running sync job
   */
  async cancelJob(jobId: string, tenantId: string): Promise<void> {
    const job = await this.jobRepo.findOne({
      where: { id: jobId, tenantId },
    });

    if (!job) {
      throw new NotFoundException(`Sync job ${jobId} not found`);
    }

    if (job.status !== SyncJobStatus.RUNNING && job.status !== SyncJobStatus.QUEUED) {
      throw new ConflictException('Can only cancel running or queued jobs');
    }

    // Remove from queue
    await this.syncQueue.remove(jobId);

    // Update status
    job.status = SyncJobStatus.CANCELLED;
    job.completedAt = new Date();
    await this.jobRepo.save(job);

    await this.log(jobId, LogLevel.WARN, 'Sync job cancelled by user');
  }

  /**
   * Scheduled sync for all active integrations
   */
  @Cron(CronExpression.EVERY_HOUR)
  async scheduledSync(): Promise<void> {
    this.logger.log('Running scheduled sync check');

    // Get all tenants with active integrations that need sync
    const statesNeedingSync = await this.stateRepo
      .createQueryBuilder('state')
      .where('state.isActive = true')
      .andWhere('state.lastSyncAt < :threshold', {
        threshold: new Date(Date.now() - 60 * 60 * 1000), // 1 hour ago
      })
      .getMany();

    for (const state of statesNeedingSync) {
      try {
        await this.createSyncJob(
          {
            source: state.source,
            syncType: 'INCREMENTAL',
            priority: 10, // Low priority for scheduled syncs
          },
          state.tenantId,
          'system',
        );
      } catch (error) {
        this.logger.error(`Failed to schedule sync for tenant ${state.tenantId}: ${error.message}`);
      }
    }
  }

  /**
   * Log sync activity
   */
  private async log(jobId: string, level: LogLevel, message: string): Promise<void> {
    const log = this.logRepo.create({
      jobId,
      level,
      message,
    });
    await this.logRepo.save(log);

    if (level === LogLevel.ERROR) {
      this.logger.error(`[${jobId}] ${message}`);
    } else {
      this.logger.log(`[${jobId}] ${message}`);
    }
  }

  /**
   * Estimate completion time based on source
   */
  private estimateCompletion(source: SyncSource): Date {
    const estimatedMinutes: Record<SyncSource, number> = {
      [SyncSource.GOOGLE_SEARCH_CONSOLE]: 5,
      [SyncSource.GOOGLE_ANALYTICS]: 3,
      [SyncSource.AHREFS]: 10,
      [SyncSource.SEMRUSH]: 8,
      [SyncSource.MOZ]: 5,
    };

    const minutes = estimatedMinutes[source] || 5;
    return new Date(Date.now() + minutes * 60 * 1000);
  }

  /**
   * Calculate sync progress
   */
  private calculateProgress(job: SyncJob): number {
    if (job.status === SyncJobStatus.COMPLETED) return 100;
    if (job.status === SyncJobStatus.FAILED) return 0;
    if (job.status === SyncJobStatus.QUEUED) return 0;
    
    // For running jobs, estimate based on elapsed time
    if (job.startedAt) {
      const elapsed = Date.now() - job.startedAt.getTime();
      const estimated = this.estimateCompletion(job.source).getTime() - job.createdAt.getTime();
      return Math.min(95, Math.round((elapsed / estimated) * 100));
    }

    return 0;
  }
}
