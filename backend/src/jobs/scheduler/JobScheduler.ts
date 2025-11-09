import { CronJob } from 'cron';
import { QueueManager, QueueName, JobPriority } from '../queue/QueueManager';
import { Logger } from '../../utils/logger';

export interface ScheduledJob {
  id: string;
  name: string;
  description: string;
  cronPattern: string;
  queueName: QueueName;
  jobName: string;
  data: any;
  priority: JobPriority;
  enabled: boolean;
  lastRun?: Date;
  nextRun?: Date;
  runCount: number;
  failCount: number;
}

export interface JobDependency {
  jobId: string;
  dependsOn: string[];
  condition?: 'all' | 'any'; // All dependencies must complete, or any one
}

export class JobScheduler {
  private static instance: JobScheduler;
  private queueManager: QueueManager;
  private logger: Logger;
  private scheduledJobs: Map<string, ScheduledJob> = new Map();
  private cronJobs: Map<string, CronJob> = new Map();
  private jobDependencies: Map<string, JobDependency> = new Map();
  private completedJobs: Set<string> = new Set();

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('JobScheduler');
    this.initializeDefaultSchedules();
  }

  public static getInstance(queueManager?: QueueManager): JobScheduler {
    if (!JobScheduler.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      JobScheduler.instance = new JobScheduler(queueManager);
    }
    return JobScheduler.instance;
  }

  private initializeDefaultSchedules(): void {
    // Daily ranking updates at 2 AM
    this.scheduleJob({
      id: 'daily-ranking-update',
      name: 'Daily Ranking Update',
      description: 'Update all tracked keyword rankings',
      cronPattern: '0 2 * * *',
      queueName: QueueName.RANKINGS,
      jobName: 'update-all-rankings',
      data: { scope: 'all' },
      priority: JobPriority.HIGH,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Hourly backlink checks
    this.scheduleJob({
      id: 'hourly-backlink-check',
      name: 'Hourly Backlink Check',
      description: 'Check for new and lost backlinks',
      cronPattern: '0 * * * *',
      queueName: QueueName.BACKLINKS,
      jobName: 'check-backlinks',
      data: { mode: 'incremental' },
      priority: JobPriority.NORMAL,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Daily Google Search Console sync at 3 AM
    this.scheduleJob({
      id: 'daily-gsc-sync',
      name: 'Daily GSC Sync',
      description: 'Sync data from Google Search Console',
      cronPattern: '0 3 * * *',
      queueName: QueueName.SYNC,
      jobName: 'sync-google-search-console',
      data: { dateRange: 'yesterday' },
      priority: JobPriority.HIGH,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Daily Google Analytics sync at 3:30 AM
    this.scheduleJob({
      id: 'daily-ga-sync',
      name: 'Daily GA4 Sync',
      description: 'Sync data from Google Analytics 4',
      cronPattern: '30 3 * * *',
      queueName: QueueName.SYNC,
      jobName: 'sync-google-analytics',
      data: { dateRange: 'yesterday' },
      priority: JobPriority.HIGH,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Weekly reports every Monday at 8 AM
    this.scheduleJob({
      id: 'weekly-reports',
      name: 'Weekly Reports',
      description: 'Generate weekly SEO reports',
      cronPattern: '0 8 * * 1',
      queueName: QueueName.REPORTS,
      jobName: 'generate-weekly-reports',
      data: { type: 'weekly' },
      priority: JobPriority.NORMAL,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Monthly reports on 1st day at 9 AM
    this.scheduleJob({
      id: 'monthly-reports',
      name: 'Monthly Reports',
      description: 'Generate monthly SEO reports',
      cronPattern: '0 9 1 * *',
      queueName: QueueName.REPORTS,
      jobName: 'generate-monthly-reports',
      data: { type: 'monthly' },
      priority: JobPriority.NORMAL,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Database cleanup every day at 4 AM
    this.scheduleJob({
      id: 'daily-db-cleanup',
      name: 'Daily Database Cleanup',
      description: 'Clean up old logs and temporary data',
      cronPattern: '0 4 * * *',
      queueName: QueueName.MAINTENANCE,
      jobName: 'cleanup-database',
      data: { retentionDays: 90 },
      priority: JobPriority.LOW,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Cache warming every 6 hours
    this.scheduleJob({
      id: 'cache-warming',
      name: 'Cache Warming',
      description: 'Pre-populate frequently accessed caches',
      cronPattern: '0 */6 * * *',
      queueName: QueueName.MAINTENANCE,
      jobName: 'warm-caches',
      data: { scope: 'hot-data' },
      priority: JobPriority.LOW,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    // Failed job retry every 30 minutes
    this.scheduleJob({
      id: 'retry-failed-jobs',
      name: 'Retry Failed Jobs',
      description: 'Retry jobs that failed with retryable errors',
      cronPattern: '*/30 * * * *',
      queueName: QueueName.MAINTENANCE,
      jobName: 'retry-failed-jobs',
      data: { maxAge: 3600000 }, // 1 hour
      priority: JobPriority.LOW,
      enabled: true,
      runCount: 0,
      failCount: 0,
    });

    this.logger.info(`Initialized ${this.scheduledJobs.size} scheduled jobs`);
  }

  public scheduleJob(job: ScheduledJob): void {
    if (this.scheduledJobs.has(job.id)) {
      throw new Error(`Job ${job.id} already scheduled`);
    }

    this.scheduledJobs.set(job.id, job);

    if (job.enabled) {
      this.startJob(job.id);
    }

    this.logger.info(`Scheduled job: ${job.name} (${job.cronPattern})`);
  }

  public startJob(jobId: string): void {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    if (this.cronJobs.has(jobId)) {
      this.logger.warn(`Job ${jobId} already running`);
      return;
    }

    const cronJob = new CronJob(
      job.cronPattern,
      async () => {
        await this.executeScheduledJob(jobId);
      },
      null,
      true,
      'UTC'
    );

    this.cronJobs.set(jobId, cronJob);

    // Update next run time
    job.nextRun = cronJob.nextDate().toJSDate();

    this.logger.info(`Started job: ${job.name}`);
  }

  public stopJob(jobId: string): void {
    const cronJob = this.cronJobs.get(jobId);
    if (cronJob) {
      cronJob.stop();
      this.cronJobs.delete(jobId);
      this.logger.info(`Stopped job: ${jobId}`);
    }
  }

  public async executeScheduledJob(jobId: string): Promise<void> {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    // Check dependencies
    if (this.jobDependencies.has(jobId)) {
      const canRun = await this.checkDependencies(jobId);
      if (!canRun) {
        this.logger.info(`Job ${job.name} dependencies not met, skipping`);
        return;
      }
    }

    try {
      this.logger.info(`Executing scheduled job: ${job.name}`);

      await this.queueManager.addJob(
        job.queueName,
        job.jobName,
        {
          ...job.data,
          scheduledJobId: jobId,
          scheduledAt: new Date(),
        },
        { priority: job.priority }
      );

      job.lastRun = new Date();
      job.runCount++;

      // Update next run time
      const cronJob = this.cronJobs.get(jobId);
      if (cronJob) {
        job.nextRun = cronJob.nextDate().toJSDate();
      }

      this.completedJobs.add(jobId);
      this.logger.info(`Successfully executed scheduled job: ${job.name}`);
    } catch (error) {
      job.failCount++;
      this.logger.error(`Failed to execute scheduled job: ${job.name}`, { error });
      throw error;
    }
  }

  public async executeJobNow(jobId: string): Promise<void> {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    this.logger.info(`Manually executing job: ${job.name}`);
    await this.executeScheduledJob(jobId);
  }

  public addDependency(jobId: string, dependsOn: string[], condition: 'all' | 'any' = 'all'): void {
    this.jobDependencies.set(jobId, {
      jobId,
      dependsOn,
      condition,
    });

    this.logger.info(`Added dependencies for job ${jobId}`, { dependsOn, condition });
  }

  private async checkDependencies(jobId: string): Promise<boolean> {
    const dependency = this.jobDependencies.get(jobId);
    if (!dependency) {
      return true;
    }

    const completedDeps = dependency.dependsOn.filter((depId) =>
      this.completedJobs.has(depId)
    );

    if (dependency.condition === 'all') {
      return completedDeps.length === dependency.dependsOn.length;
    } else {
      return completedDeps.length > 0;
    }
  }

  public getScheduledJob(jobId: string): ScheduledJob | undefined {
    return this.scheduledJobs.get(jobId);
  }

  public getAllScheduledJobs(): ScheduledJob[] {
    return Array.from(this.scheduledJobs.values());
  }

  public getActiveJobs(): ScheduledJob[] {
    return Array.from(this.scheduledJobs.values()).filter((job) => job.enabled);
  }

  public enableJob(jobId: string): void {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    job.enabled = true;
    this.startJob(jobId);
    this.logger.info(`Enabled job: ${job.name}`);
  }

  public disableJob(jobId: string): void {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    job.enabled = false;
    this.stopJob(jobId);
    this.logger.info(`Disabled job: ${job.name}`);
  }

  public updateJobSchedule(jobId: string, cronPattern: string): void {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    const wasRunning = this.cronJobs.has(jobId);

    if (wasRunning) {
      this.stopJob(jobId);
    }

    job.cronPattern = cronPattern;

    if (wasRunning && job.enabled) {
      this.startJob(jobId);
    }

    this.logger.info(`Updated schedule for job ${job.name}: ${cronPattern}`);
  }

  public getJobStatistics(jobId: string): {
    name: string;
    enabled: boolean;
    runCount: number;
    failCount: number;
    successRate: number;
    lastRun?: Date;
    nextRun?: Date;
  } {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    const successRate = job.runCount > 0
      ? ((job.runCount - job.failCount) / job.runCount) * 100
      : 0;

    return {
      name: job.name,
      enabled: job.enabled,
      runCount: job.runCount,
      failCount: job.failCount,
      successRate: Math.round(successRate * 100) / 100,
      lastRun: job.lastRun,
      nextRun: job.nextRun,
    };
  }

  public async stopAll(): Promise<void> {
    this.logger.info('Stopping all scheduled jobs...');

    for (const jobId of this.cronJobs.keys()) {
      this.stopJob(jobId);
    }

    this.logger.info('All scheduled jobs stopped');
  }

  public resetJobStatistics(jobId: string): void {
    const job = this.scheduledJobs.get(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }

    job.runCount = 0;
    job.failCount = 0;
    job.lastRun = undefined;

    this.logger.info(`Reset statistics for job: ${job.name}`);
  }
}

export default JobScheduler;
