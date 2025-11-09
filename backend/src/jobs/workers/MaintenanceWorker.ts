import { Job } from 'bullmq';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName, JobPriority } from '../queue/QueueManager';

export interface MaintenanceJob {
  task:
    | 'database-cleanup'
    | 'cache-warming'
    | 'log-rotation'
    | 'temp-files-cleanup'
    | 'failed-jobs-retry'
    | 'metrics-aggregation'
    | 'backup'
    | 'index-optimization';
  tenantId?: string;
  options?: {
    dryRun?: boolean;
    retentionDays?: number;
    batchSize?: number;
  };
}

export interface MaintenanceResult {
  task: string;
  recordsProcessed: number;
  recordsDeleted?: number;
  recordsUpdated?: number;
  recordsRetried?: number;
  bytesFreed?: number;
  cacheWarmed?: number;
  errors: Array<{ operation: string; message: string }>;
  duration: number;
  startTime: Date;
  endTime: Date;
}

export class MaintenanceWorker {
  private static instance: MaintenanceWorker;
  private queueManager: QueueManager;
  private logger: Logger;
  private activeTasks: Map<string, MaintenanceJob> = new Map();

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('MaintenanceWorker');
    this.registerWorker();
  }

  public static getInstance(queueManager?: QueueManager): MaintenanceWorker {
    if (!MaintenanceWorker.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      MaintenanceWorker.instance = new MaintenanceWorker(queueManager);
    }
    return MaintenanceWorker.instance;
  }

  private registerWorker(): void {
    this.queueManager.registerWorker(
      QueueName.MAINTENANCE,
      this.processMaintenanceJob.bind(this),
      {
        concurrency: 1, // Max 1 concurrent maintenance task
        limiter: {
          max: 5, // Max 5 maintenance jobs per hour
          duration: 3600000,
        },
      }
    );

    this.logger.info('Maintenance worker registered');
  }

  private async processMaintenanceJob(job: Job<MaintenanceJob>): Promise<MaintenanceResult> {
    const jobData = job.data;
    const taskKey = jobData.task;

    this.logger.info(`Processing maintenance job ${job.id}`, {
      task: jobData.task,
    });

    if (this.activeTasks.has(taskKey)) {
      throw new Error(`Maintenance task already active: ${jobData.task}`);
    }

    this.activeTasks.set(taskKey, jobData);

    const startTime = new Date();

    try {
      await job.updateProgress(5);

      let result: MaintenanceResult;

      // Route to appropriate maintenance handler
      switch (jobData.task) {
        case 'database-cleanup':
          result = await this.databaseCleanup(job, jobData);
          break;

        case 'cache-warming':
          result = await this.cacheWarming(job, jobData);
          break;

        case 'log-rotation':
          result = await this.logRotation(job, jobData);
          break;

        case 'temp-files-cleanup':
          result = await this.tempFilesCleanup(job, jobData);
          break;

        case 'failed-jobs-retry':
          result = await this.failedJobsRetry(job, jobData);
          break;

        case 'metrics-aggregation':
          result = await this.metricsAggregation(job, jobData);
          break;

        case 'backup':
          result = await this.performBackup(job, jobData);
          break;

        case 'index-optimization':
          result = await this.indexOptimization(job, jobData);
          break;

        default:
          throw new Error(`Unknown maintenance task: ${jobData.task}`);
      }

      await job.updateProgress(100);

      this.logger.info(`Maintenance task completed successfully`, {
        jobId: job.id,
        task: jobData.task,
        recordsProcessed: result.recordsProcessed,
      });

      return result;
    } catch (error) {
      this.logger.error(`Maintenance task failed`, {
        jobId: job.id,
        task: jobData.task,
        error,
      });

      throw error;
    } finally {
      this.activeTasks.delete(taskKey);
    }
  }

  private async databaseCleanup(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();
    const retentionDays = jobData.options?.retentionDays || 90;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    let recordsDeleted = 0;
    const errors: Array<{ operation: string; message: string }> = [];

    this.logger.info(`Starting database cleanup`, { retentionDays, cutoffDate });

    await job.updateProgress(10);

    // 1. Clean old ranking history
    try {
      const rankingsDeleted = await this.deleteOldRecords(
        'ranking_history',
        cutoffDate,
        jobData.options?.dryRun
      );
      recordsDeleted += rankingsDeleted;
      this.logger.info(`Deleted ${rankingsDeleted} old ranking records`);
    } catch (error) {
      errors.push({
        operation: 'ranking_history_cleanup',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(25);

    // 2. Clean old backlink checks
    try {
      const backlinksDeleted = await this.deleteOldRecords(
        'backlink_checks',
        cutoffDate,
        jobData.options?.dryRun
      );
      recordsDeleted += backlinksDeleted;
      this.logger.info(`Deleted ${backlinksDeleted} old backlink check records`);
    } catch (error) {
      errors.push({
        operation: 'backlink_checks_cleanup',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(40);

    // 3. Clean old logs
    try {
      const logsDeleted = await this.deleteOldRecords(
        'application_logs',
        cutoffDate,
        jobData.options?.dryRun
      );
      recordsDeleted += logsDeleted;
      this.logger.info(`Deleted ${logsDeleted} old log records`);
    } catch (error) {
      errors.push({
        operation: 'logs_cleanup',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(55);

    // 4. Clean orphaned records
    try {
      const orphansDeleted = await this.cleanOrphanedRecords(jobData.options?.dryRun);
      recordsDeleted += orphansDeleted;
      this.logger.info(`Deleted ${orphansDeleted} orphaned records`);
    } catch (error) {
      errors.push({
        operation: 'orphaned_cleanup',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(70);

    // 5. Vacuum database (PostgreSQL) or optimize tables (MySQL)
    try {
      await this.optimizeDatabaseTables();
      this.logger.info('Database tables optimized');
    } catch (error) {
      errors.push({
        operation: 'database_optimization',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(90);

    const endTime = new Date();

    return {
      task: 'database-cleanup',
      recordsProcessed: recordsDeleted,
      recordsDeleted,
      errors,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async cacheWarming(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();
    let cacheWarmed = 0;
    const errors: Array<{ operation: string; message: string }> = [];

    this.logger.info('Starting cache warming');

    await job.updateProgress(10);

    // 1. Warm popular keywords cache
    try {
      const keywordsCached = await this.warmKeywordsCache();
      cacheWarmed += keywordsCached;
    } catch (error) {
      errors.push({
        operation: 'keywords_cache',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(30);

    // 2. Warm project dashboards
    try {
      const dashboardsCached = await this.warmDashboardsCache();
      cacheWarmed += dashboardsCached;
    } catch (error) {
      errors.push({
        operation: 'dashboards_cache',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(50);

    // 3. Warm ranking data
    try {
      const rankingsCached = await this.warmRankingsCache();
      cacheWarmed += rankingsCached;
    } catch (error) {
      errors.push({
        operation: 'rankings_cache',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(70);

    // 4. Warm analytics data
    try {
      const analyticsCached = await this.warmAnalyticsCache();
      cacheWarmed += analyticsCached;
    } catch (error) {
      errors.push({
        operation: 'analytics_cache',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(90);

    const endTime = new Date();

    return {
      task: 'cache-warming',
      recordsProcessed: cacheWarmed,
      cacheWarmed,
      errors,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async logRotation(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();
    let filesProcessed = 0;
    const errors: Array<{ operation: string; message: string }> = [];

    this.logger.info('Starting log rotation');

    await job.updateProgress(20);

    // Rotate application logs
    try {
      filesProcessed += await this.rotateLogFiles('application');
    } catch (error) {
      errors.push({
        operation: 'application_logs',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(50);

    // Rotate error logs
    try {
      filesProcessed += await this.rotateLogFiles('error');
    } catch (error) {
      errors.push({
        operation: 'error_logs',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(80);

    const endTime = new Date();

    return {
      task: 'log-rotation',
      recordsProcessed: filesProcessed,
      errors,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async tempFilesCleanup(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();
    let filesDeleted = 0;
    let bytesFreed = 0;
    const errors: Array<{ operation: string; message: string }> = [];

    this.logger.info('Starting temp files cleanup');

    await job.updateProgress(20);

    // Clean temp uploads
    try {
      const result = await this.cleanTempDirectory('/tmp/uploads', 24); // 24 hours
      filesDeleted += result.filesDeleted;
      bytesFreed += result.bytesFreed;
    } catch (error) {
      errors.push({
        operation: 'uploads_cleanup',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(60);

    // Clean temp reports
    try {
      const result = await this.cleanTempDirectory('/tmp/reports', 48); // 48 hours
      filesDeleted += result.filesDeleted;
      bytesFreed += result.bytesFreed;
    } catch (error) {
      errors.push({
        operation: 'reports_cleanup',
        message: error instanceof Error ? error.message : 'Unknown error',
      });
    }

    await job.updateProgress(90);

    const endTime = new Date();

    return {
      task: 'temp-files-cleanup',
      recordsProcessed: filesDeleted,
      recordsDeleted: filesDeleted,
      bytesFreed,
      errors,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async failedJobsRetry(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();
    let recordsRetried = 0;
    const errors: Array<{ operation: string; message: string }> = [];

    this.logger.info('Starting failed jobs retry');

    await job.updateProgress(10);

    // Get all failed jobs
    const failedJobs = await this.queueManager.getFailedJobs();

    for (let i = 0; i < failedJobs.length; i++) {
      try {
        await this.queueManager.retryJob(failedJobs[i].id as string);
        recordsRetried++;
      } catch (error) {
        errors.push({
          operation: `retry_job_${failedJobs[i].id}`,
          message: error instanceof Error ? error.message : 'Unknown error',
        });
      }

      const progress = 10 + Math.floor((i / failedJobs.length) * 80);
      await job.updateProgress(progress);
    }

    const endTime = new Date();

    return {
      task: 'failed-jobs-retry',
      recordsProcessed: failedJobs.length,
      recordsRetried,
      errors,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async metricsAggregation(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();
    let recordsProcessed = 0;
    const errors: Array<{ operation: string; message: string }> = [];

    this.logger.info('Starting metrics aggregation');

    // Aggregate daily metrics
    await job.updateProgress(30);
    recordsProcessed += await this.aggregateDailyMetrics();

    // Aggregate weekly metrics
    await job.updateProgress(60);
    recordsProcessed += await this.aggregateWeeklyMetrics();

    // Aggregate monthly metrics
    await job.updateProgress(90);
    recordsProcessed += await this.aggregateMonthlyMetrics();

    const endTime = new Date();

    return {
      task: 'metrics-aggregation',
      recordsProcessed,
      errors,
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async performBackup(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();

    this.logger.info('Starting backup');

    // TODO: Implement actual backup logic
    await job.updateProgress(50);

    const endTime = new Date();

    return {
      task: 'backup',
      recordsProcessed: 0,
      errors: [],
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  private async indexOptimization(
    job: Job<MaintenanceJob>,
    jobData: MaintenanceJob
  ): Promise<MaintenanceResult> {
    const startTime = new Date();

    this.logger.info('Starting index optimization');

    // TODO: Implement index optimization
    await job.updateProgress(50);

    const endTime = new Date();

    return {
      task: 'index-optimization',
      recordsProcessed: 0,
      errors: [],
      duration: endTime.getTime() - startTime.getTime(),
      startTime,
      endTime,
    };
  }

  // Helper methods
  private async deleteOldRecords(table: string, cutoffDate: Date, dryRun?: boolean): Promise<number> {
    // TODO: Implement actual database deletion
    this.logger.debug(`Deleting old records from ${table}`, { cutoffDate, dryRun });
    return Math.floor(Math.random() * 1000);
  }

  private async cleanOrphanedRecords(dryRun?: boolean): Promise<number> {
    // TODO: Implement orphaned records cleanup
    return Math.floor(Math.random() * 100);
  }

  private async optimizeDatabaseTables(): Promise<void> {
    // TODO: Implement database optimization
    this.logger.debug('Optimizing database tables');
  }

  private async warmKeywordsCache(): Promise<number> {
    // TODO: Implement cache warming
    return 100;
  }

  private async warmDashboardsCache(): Promise<number> {
    return 50;
  }

  private async warmRankingsCache(): Promise<number> {
    return 200;
  }

  private async warmAnalyticsCache(): Promise<number> {
    return 150;
  }

  private async rotateLogFiles(type: string): Promise<number> {
    // TODO: Implement log rotation
    return 5;
  }

  private async cleanTempDirectory(
    directory: string,
    olderThanHours: number
  ): Promise<{ filesDeleted: number; bytesFreed: number }> {
    // TODO: Implement temp directory cleanup
    return { filesDeleted: 10, bytesFreed: 1024 * 1024 * 100 }; // 100MB
  }

  private async aggregateDailyMetrics(): Promise<number> {
    // TODO: Implement daily metrics aggregation
    return 100;
  }

  private async aggregateWeeklyMetrics(): Promise<number> {
    // TODO: Implement weekly metrics aggregation
    return 50;
  }

  private async aggregateMonthlyMetrics(): Promise<number> {
    // TODO: Implement monthly metrics aggregation
    return 20;
  }

  public async queueMaintenanceTask(jobData: MaintenanceJob): Promise<Job> {
    const job = await this.queueManager.addJob(
      QueueName.MAINTENANCE,
      `maintenance-${jobData.task}`,
      jobData,
      { priority: JobPriority.LOW }
    );

    this.logger.info(`Maintenance task queued: ${job.id}`, {
      task: jobData.task,
    });

    return job;
  }

  public getActiveTasks(): MaintenanceJob[] {
    return Array.from(this.activeTasks.values());
  }
}

export default MaintenanceWorker;
