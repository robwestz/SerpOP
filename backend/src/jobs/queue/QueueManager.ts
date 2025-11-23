import { Queue, Worker, Job, QueueEvents } from 'bullmq';
import Redis from 'ioredis';
import { Logger } from '../../utils/logger';

export enum QueueName {
  EMAIL = 'email',
  SYNC = 'sync',
  REPORTS = 'reports',
  RANKINGS = 'rankings',
  BACKLINKS = 'backlinks',
  CRAWLER = 'crawler',
  MAINTENANCE = 'maintenance',
  NOTIFICATIONS = 'notifications',
}

export enum JobPriority {
  CRITICAL = 1,
  HIGH = 2,
  NORMAL = 3,
  LOW = 4,
  VERY_LOW = 5,
}

export interface JobData {
  [key: string]: any;
}

export interface JobOptions {
  priority?: JobPriority;
  delay?: number;
  attempts?: number;
  backoff?: {
    type: 'exponential' | 'fixed';
    delay: number;
  };
  removeOnComplete?: boolean | number;
  removeOnFail?: boolean | number;
  timeout?: number;
  repeat?: {
    pattern?: string; // Cron pattern
    every?: number; // Milliseconds
    limit?: number;
  };
}

export interface QueueConfig {
  redis: {
    host: string;
    port: number;
    password?: string;
    db?: number;
  };
  defaultJobOptions: JobOptions;
  limiter?: {
    max: number; // Max jobs per duration
    duration: number; // Duration in milliseconds
  };
}

export class QueueManager {
  private static instance: QueueManager;
  private queues: Map<QueueName, Queue> = new Map();
  private workers: Map<QueueName, Worker> = new Map();
  private queueEvents: Map<QueueName, QueueEvents> = new Map();
  private connection: Redis;
  private logger: Logger;
  private config: QueueConfig;

  private constructor(config: QueueConfig) {
    this.config = config;
    this.logger = new Logger('QueueManager');
    this.connection = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db || 0,
      maxRetriesPerRequest: null,
    });

    this.initializeQueues();
  }

  public static getInstance(config?: QueueConfig): QueueManager {
    if (!QueueManager.instance) {
      if (!config) {
        throw new Error('QueueManager config required on first initialization');
      }
      QueueManager.instance = new QueueManager(config);
    }
    return QueueManager.instance;
  }

  private initializeQueues(): void {
    Object.values(QueueName).forEach((queueName) => {
      this.createQueue(queueName as QueueName);
    });

    this.logger.info(`Initialized ${this.queues.size} queues`);
  }

  private createQueue(name: QueueName): Queue {
    const queue = new Queue(name, {
      connection: this.connection,
      defaultJobOptions: {
        attempts: this.config.defaultJobOptions.attempts || 3,
        backoff: this.config.defaultJobOptions.backoff || {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: this.config.defaultJobOptions.removeOnComplete || 100,
        removeOnFail: this.config.defaultJobOptions.removeOnFail || 1000,
      },
      limiter: this.config.limiter,
    });

    this.queues.set(name, queue);

    // Create queue events listener
    const queueEvents = new QueueEvents(name, {
      connection: this.connection,
    });

    queueEvents.on('completed', ({ jobId, returnvalue }) => {
      this.logger.info(`Job ${jobId} in queue ${name} completed`, { returnvalue });
    });

    queueEvents.on('failed', ({ jobId, failedReason }) => {
      this.logger.error(`Job ${jobId} in queue ${name} failed`, { failedReason });
    });

    queueEvents.on('progress', ({ jobId, data }) => {
      this.logger.debug(`Job ${jobId} in queue ${name} progress`, { data });
    });

    this.queueEvents.set(name, queueEvents);

    return queue;
  }

  public async addJob(
    queueName: QueueName,
    jobName: string,
    data: JobData,
    options?: JobOptions
  ): Promise<Job> {
    const queue = this.queues.get(queueName);

    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const job = await queue.add(jobName, data, {
      priority: options?.priority || JobPriority.NORMAL,
      delay: options?.delay,
      attempts: options?.attempts,
      backoff: options?.backoff,
      removeOnComplete: options?.removeOnComplete,
      removeOnFail: options?.removeOnFail,
      timeout: options?.timeout,
      repeat: options?.repeat,
    });

    this.logger.info(`Added job ${jobName} to queue ${queueName}`, {
      jobId: job.id,
      priority: options?.priority,
    });

    return job;
  }

  public async addBulkJobs(
    queueName: QueueName,
    jobs: Array<{ name: string; data: JobData; opts?: JobOptions }>
  ): Promise<Job[]> {
    const queue = this.queues.get(queueName);

    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const bulkJobs = await queue.addBulk(
      jobs.map((job) => ({
        name: job.name,
        data: job.data,
        opts: {
          priority: job.opts?.priority || JobPriority.NORMAL,
          delay: job.opts?.delay,
          attempts: job.opts?.attempts,
          backoff: job.opts?.backoff,
          removeOnComplete: job.opts?.removeOnComplete,
          removeOnFail: job.opts?.removeOnFail,
          timeout: job.opts?.timeout,
        },
      }))
    );

    this.logger.info(`Added ${jobs.length} jobs to queue ${queueName}`);

    return bulkJobs;
  }

  public registerWorker(
    queueName: QueueName,
    processor: (job: Job) => Promise<any>,
    options?: {
      concurrency?: number;
      limiter?: {
        max: number;
        duration: number;
      };
    }
  ): Worker {
    const worker = new Worker(queueName, processor, {
      connection: this.connection,
      concurrency: options?.concurrency || 1,
      limiter: options?.limiter,
    });

    worker.on('completed', (job) => {
      this.logger.info(`Worker completed job ${job.id} in queue ${queueName}`);
    });

    worker.on('failed', (job, err) => {
      this.logger.error(`Worker failed job ${job?.id} in queue ${queueName}`, {
        error: err.message,
      });
    });

    worker.on('error', (err) => {
      this.logger.error(`Worker error in queue ${queueName}`, { error: err.message });
    });

    this.workers.set(queueName, worker);
    this.logger.info(`Registered worker for queue ${queueName}`);

    return worker;
  }

  public async getJob(queueName: QueueName, jobId: string): Promise<Job | undefined> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }
    return queue.getJob(jobId);
  }

  public async getJobs(
    queueName: QueueName,
    types: Array<'waiting' | 'active' | 'completed' | 'failed' | 'delayed' | 'paused'>,
    start?: number,
    end?: number
  ): Promise<Job[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const jobs: Job[] = [];
    for (const type of types) {
      const typeJobs = await queue.getJobs(type, start, end);
      jobs.push(...typeJobs);
    }

    return jobs;
  }

  public async getJobCounts(queueName: QueueName): Promise<{
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
    paused: number;
  }> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return queue.getJobCounts();
  }

  public async removeJob(queueName: QueueName, jobId: string): Promise<void> {
    const job = await this.getJob(queueName, jobId);
    if (job) {
      await job.remove();
      this.logger.info(`Removed job ${jobId} from queue ${queueName}`);
    }
  }

  public async retryJob(queueName: QueueName, jobId: string): Promise<void> {
    const job = await this.getJob(queueName, jobId);
    if (job) {
      await job.retry();
      this.logger.info(`Retried job ${jobId} in queue ${queueName}`);
    }
  }

  public async pauseQueue(queueName: QueueName): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.pause();
    this.logger.info(`Paused queue ${queueName}`);
  }

  public async resumeQueue(queueName: QueueName): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.resume();
    this.logger.info(`Resumed queue ${queueName}`);
  }

  public async cleanQueue(
    queueName: QueueName,
    grace: number,
    limit: number,
    type: 'completed' | 'failed'
  ): Promise<string[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const jobs = await queue.clean(grace, limit, type);
    this.logger.info(`Cleaned ${jobs.length} ${type} jobs from queue ${queueName}`);

    return jobs;
  }

  public async obliterateQueue(queueName: QueueName): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.obliterate({ force: true });
    this.logger.warn(`Obliterated queue ${queueName} - all jobs removed`);
  }

  public async getQueueMetrics(queueName: QueueName): Promise<{
    counts: any;
    isPaused: boolean;
    jobCounts: any;
  }> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const [counts, isPaused, jobCounts] = await Promise.all([
      queue.count(),
      queue.isPaused(),
      queue.getJobCounts(),
    ]);

    return {
      counts,
      isPaused,
      jobCounts,
    };
  }

  public async closeAll(): Promise<void> {
    this.logger.info('Closing all queues and workers...');

    // Close all workers
    await Promise.all(
      Array.from(this.workers.values()).map((worker) => worker.close())
    );

    // Close all queue events
    await Promise.all(
      Array.from(this.queueEvents.values()).map((qe) => qe.close())
    );

    // Close all queues
    await Promise.all(
      Array.from(this.queues.values()).map((queue) => queue.close())
    );

    // Close Redis connection
    await this.connection.quit();

    this.logger.info('All queues and workers closed');
  }

  public getQueue(queueName: QueueName): Queue | undefined {
    return this.queues.get(queueName);
  }

  public getWorker(queueName: QueueName): Worker | undefined {
    return this.workers.get(queueName);
  }

  public getAllQueueNames(): QueueName[] {
    return Array.from(this.queues.keys());
  }
}

export default QueueManager;
