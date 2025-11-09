import { Job, Queue } from 'bullmq';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName } from '../queue/QueueManager';

export interface JobStats {
  queueName: string;
  waiting: number;
  active: number;
  completed: number;
  failed: number;
  delayed: number;
  paused: number;
  total: number;
  throughput: {
    lastHour: number;
    lastDay: number;
  };
  avgProcessingTime: number;
  errorRate: number;
}

export interface WorkerHealth {
  queueName: string;
  isHealthy: boolean;
  concurrency: number;
  activeWorkers: number;
  lastProcessedAt?: Date;
  errors: number;
  memoryUsage: number;
  cpuUsage: number;
}

export interface JobMetrics {
  totalJobs: number;
  successRate: number;
  avgProcessingTime: number;
  peakLoad: number;
  queueDepth: number;
  oldestJob?: {
    id: string;
    age: number;
    queueName: string;
  };
}

export interface Alert {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  type: 'queue-overflow' | 'high-failure-rate' | 'worker-down' | 'slow-processing' | 'stuck-job';
  message: string;
  queueName?: string;
  jobId?: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

export class JobMonitor {
  private static instance: JobMonitor;
  private queueManager: QueueManager;
  private logger: Logger;
  private monitoringInterval?: NodeJS.Timeout;
  private alertThresholds: {
    queueDepth: number;
    failureRate: number;
    processingTime: number;
    jobAge: number;
  };
  private alerts: Alert[] = [];
  private metricsHistory: Map<string, Array<{ timestamp: Date; stats: JobStats }>> = new Map();

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('JobMonitor');

    // Default alert thresholds
    this.alertThresholds = {
      queueDepth: 1000, // Alert if queue has more than 1000 jobs
      failureRate: 0.1, // Alert if failure rate exceeds 10%
      processingTime: 60000, // Alert if avg processing time > 1 minute
      jobAge: 3600000, // Alert if job waiting > 1 hour
    };
  }

  public static getInstance(queueManager?: QueueManager): JobMonitor {
    if (!JobMonitor.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      JobMonitor.instance = new JobMonitor(queueManager);
    }
    return JobMonitor.instance;
  }

  public startMonitoring(intervalMs: number = 60000): void {
    if (this.monitoringInterval) {
      this.logger.warn('Monitoring already started');
      return;
    }

    this.logger.info('Starting job monitoring', { intervalMs });

    this.monitoringInterval = setInterval(async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        this.logger.error('Health check failed', { error });
      }
    }, intervalMs);
  }

  public stopMonitoring(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = undefined;
      this.logger.info('Job monitoring stopped');
    }
  }

  public async performHealthCheck(): Promise<{
    stats: JobStats[];
    workers: WorkerHealth[];
    metrics: JobMetrics;
    alerts: Alert[];
  }> {
    this.logger.debug('Performing health check');

    const stats = await this.collectQueueStats();
    const workers = await this.checkWorkerHealth();
    const metrics = await this.calculateMetrics(stats);
    const newAlerts = await this.detectIssues(stats, workers, metrics);

    // Add new alerts
    newAlerts.forEach(alert => {
      this.alerts.push(alert);
      this.logger.warn(`Alert triggered: ${alert.type}`, alert);
    });

    // Store metrics history (keep last 24 hours)
    this.storeMetricsHistory(stats);

    // Clean old alerts (keep last 100)
    if (this.alerts.length > 100) {
      this.alerts = this.alerts.slice(-100);
    }

    return { stats, workers, metrics, alerts: newAlerts };
  }

  private async collectQueueStats(): Promise<JobStats[]> {
    const queueNames = Object.values(QueueName);
    const stats: JobStats[] = [];

    for (const queueName of queueNames) {
      try {
        const queue = this.queueManager.getQueue(queueName);
        const counts = await queue.getJobCounts();

        // Calculate throughput
        const throughput = await this.calculateThroughput(queueName);

        // Get completed jobs for avg processing time
        const completedJobs = await queue.getCompleted(0, 100);
        const avgProcessingTime = this.calculateAvgProcessingTime(completedJobs);

        // Calculate error rate
        const errorRate =
          counts.completed > 0 ? counts.failed / (counts.completed + counts.failed) : 0;

        stats.push({
          queueName,
          waiting: counts.waiting,
          active: counts.active,
          completed: counts.completed,
          failed: counts.failed,
          delayed: counts.delayed,
          paused: counts.paused,
          total: Object.values(counts).reduce((sum: number, count) => sum + (count as number), 0),
          throughput,
          avgProcessingTime,
          errorRate,
        });
      } catch (error) {
        this.logger.error(`Failed to collect stats for queue: ${queueName}`, { error });
      }
    }

    return stats;
  }

  private async checkWorkerHealth(): Promise<WorkerHealth[]> {
    const queueNames = Object.values(QueueName);
    const health: WorkerHealth[] = [];

    for (const queueName of queueNames) {
      try {
        const queue = this.queueManager.getQueue(queueName);
        const workers = await queue.getWorkers();
        const activeCount = await queue.getActiveCount();

        // Get worker stats
        const workerHealth: WorkerHealth = {
          queueName,
          isHealthy: true,
          concurrency: workers.length,
          activeWorkers: activeCount,
          errors: 0,
          memoryUsage: process.memoryUsage().heapUsed,
          cpuUsage: process.cpuUsage().user / 1000000, // Convert to seconds
        };

        // Check if workers are processing
        const recentJobs = await queue.getCompleted(0, 10);
        if (recentJobs.length > 0) {
          workerHealth.lastProcessedAt = new Date(recentJobs[0].finishedOn || Date.now());
        }

        // Check for errors
        const failedJobs = await queue.getFailed(0, 10);
        workerHealth.errors = failedJobs.length;

        // Determine health status
        if (activeCount === 0 && (await queue.getWaitingCount()) > 0) {
          workerHealth.isHealthy = false; // Workers not processing when jobs are waiting
        }

        health.push(workerHealth);
      } catch (error) {
        this.logger.error(`Failed to check worker health for queue: ${queueName}`, { error });
      }
    }

    return health;
  }

  private async calculateMetrics(stats: JobStats[]): Promise<JobMetrics> {
    const totalJobs = stats.reduce((sum, s) => sum + s.total, 0);
    const totalCompleted = stats.reduce((sum, s) => sum + s.completed, 0);
    const totalFailed = stats.reduce((sum, s) => sum + s.failed, 0);

    const successRate =
      totalCompleted + totalFailed > 0 ? totalCompleted / (totalCompleted + totalFailed) : 1;

    const avgProcessingTime =
      stats.reduce((sum, s) => sum + s.avgProcessingTime, 0) / stats.length;

    const peakLoad = Math.max(...stats.map(s => s.waiting + s.active));
    const queueDepth = stats.reduce((sum, s) => sum + s.waiting, 0);

    // Find oldest waiting job
    let oldestJob: JobMetrics['oldestJob'];
    for (const stat of stats) {
      const queue = this.queueManager.getQueue(stat.queueName as QueueName);
      const waitingJobs = await queue.getWaiting(0, 1);

      if (waitingJobs.length > 0) {
        const job = waitingJobs[0];
        const age = Date.now() - (job.timestamp || Date.now());

        if (!oldestJob || age > oldestJob.age) {
          oldestJob = {
            id: job.id as string,
            age,
            queueName: stat.queueName,
          };
        }
      }
    }

    return {
      totalJobs,
      successRate,
      avgProcessingTime,
      peakLoad,
      queueDepth,
      oldestJob,
    };
  }

  private async detectIssues(
    stats: JobStats[],
    workers: WorkerHealth[],
    metrics: JobMetrics
  ): Promise<Alert[]> {
    const alerts: Alert[] = [];

    // Check queue overflow
    for (const stat of stats) {
      if (stat.waiting > this.alertThresholds.queueDepth) {
        alerts.push({
          id: `queue-overflow-${stat.queueName}-${Date.now()}`,
          severity: 'warning',
          type: 'queue-overflow',
          message: `Queue ${stat.queueName} has ${stat.waiting} waiting jobs`,
          queueName: stat.queueName,
          timestamp: new Date(),
          metadata: { waitingCount: stat.waiting },
        });
      }
    }

    // Check high failure rate
    for (const stat of stats) {
      if (stat.errorRate > this.alertThresholds.failureRate) {
        alerts.push({
          id: `high-failure-${stat.queueName}-${Date.now()}`,
          severity: 'critical',
          type: 'high-failure-rate',
          message: `Queue ${stat.queueName} has ${(stat.errorRate * 100).toFixed(1)}% failure rate`,
          queueName: stat.queueName,
          timestamp: new Date(),
          metadata: { errorRate: stat.errorRate },
        });
      }
    }

    // Check worker health
    for (const worker of workers) {
      if (!worker.isHealthy) {
        alerts.push({
          id: `worker-down-${worker.queueName}-${Date.now()}`,
          severity: 'critical',
          type: 'worker-down',
          message: `Workers for queue ${worker.queueName} are not processing jobs`,
          queueName: worker.queueName,
          timestamp: new Date(),
        });
      }
    }

    // Check slow processing
    if (metrics.avgProcessingTime > this.alertThresholds.processingTime) {
      alerts.push({
        id: `slow-processing-${Date.now()}`,
        severity: 'warning',
        type: 'slow-processing',
        message: `Average processing time is ${(metrics.avgProcessingTime / 1000).toFixed(1)}s`,
        timestamp: new Date(),
        metadata: { avgProcessingTime: metrics.avgProcessingTime },
      });
    }

    // Check stuck jobs
    if (metrics.oldestJob && metrics.oldestJob.age > this.alertThresholds.jobAge) {
      alerts.push({
        id: `stuck-job-${metrics.oldestJob.id}`,
        severity: 'warning',
        type: 'stuck-job',
        message: `Job ${metrics.oldestJob.id} has been waiting for ${(metrics.oldestJob.age / 60000).toFixed(0)} minutes`,
        queueName: metrics.oldestJob.queueName,
        jobId: metrics.oldestJob.id,
        timestamp: new Date(),
        metadata: { age: metrics.oldestJob.age },
      });
    }

    return alerts;
  }

  private async calculateThroughput(queueName: string): Promise<{
    lastHour: number;
    lastDay: number;
  }> {
    const queue = this.queueManager.getQueue(queueName as QueueName);

    // Get completed jobs from last hour
    const oneHourAgo = Date.now() - 3600000;
    const oneDayAgo = Date.now() - 86400000;

    const completedJobs = await queue.getCompleted(0, 10000);

    const lastHourJobs = completedJobs.filter(
      job => (job.finishedOn || 0) > oneHourAgo
    ).length;

    const lastDayJobs = completedJobs.filter(
      job => (job.finishedOn || 0) > oneDayAgo
    ).length;

    return {
      lastHour: lastHourJobs,
      lastDay: lastDayJobs,
    };
  }

  private calculateAvgProcessingTime(jobs: Job[]): number {
    if (jobs.length === 0) return 0;

    const totalTime = jobs.reduce((sum, job) => {
      const processTime =
        (job.finishedOn || 0) - (job.processedOn || job.timestamp || 0);
      return sum + processTime;
    }, 0);

    return totalTime / jobs.length;
  }

  private storeMetricsHistory(stats: JobStats[]): void {
    const timestamp = new Date();
    const oneDayAgo = Date.now() - 86400000;

    for (const stat of stats) {
      if (!this.metricsHistory.has(stat.queueName)) {
        this.metricsHistory.set(stat.queueName, []);
      }

      const history = this.metricsHistory.get(stat.queueName)!;
      history.push({ timestamp, stats: stat });

      // Keep only last 24 hours
      const filtered = history.filter(h => h.timestamp.getTime() > oneDayAgo);
      this.metricsHistory.set(stat.queueName, filtered);
    }
  }

  public getMetricsHistory(queueName: string, hours: number = 24): Array<{
    timestamp: Date;
    stats: JobStats;
  }> {
    const cutoff = Date.now() - hours * 3600000;
    const history = this.metricsHistory.get(queueName) || [];

    return history.filter(h => h.timestamp.getTime() > cutoff);
  }

  public getRecentAlerts(limit: number = 50): Alert[] {
    return this.alerts.slice(-limit);
  }

  public async getJobDetails(queueName: QueueName, jobId: string): Promise<Job | null> {
    const queue = this.queueManager.getQueue(queueName);
    return queue.getJob(jobId);
  }

  public async getQueueMetrics(queueName: QueueName): Promise<JobStats | null> {
    const stats = await this.collectQueueStats();
    return stats.find(s => s.queueName === queueName) || null;
  }

  public setAlertThresholds(thresholds: Partial<typeof this.alertThresholds>): void {
    this.alertThresholds = {
      ...this.alertThresholds,
      ...thresholds,
    };

    this.logger.info('Alert thresholds updated', this.alertThresholds);
  }

  public async pauseQueue(queueName: QueueName): Promise<void> {
    const queue = this.queueManager.getQueue(queueName);
    await queue.pause();
    this.logger.info(`Queue paused: ${queueName}`);
  }

  public async resumeQueue(queueName: QueueName): Promise<void> {
    const queue = this.queueManager.getQueue(queueName);
    await queue.resume();
    this.logger.info(`Queue resumed: ${queueName}`);
  }

  public async drainQueue(queueName: QueueName): Promise<void> {
    const queue = this.queueManager.getQueue(queueName);
    await queue.drain();
    this.logger.info(`Queue drained: ${queueName}`);
  }

  public async cleanQueue(
    queueName: QueueName,
    grace: number = 0,
    status?: 'completed' | 'failed'
  ): Promise<void> {
    const queue = this.queueManager.getQueue(queueName);

    if (status) {
      await queue.clean(grace, 1000, status);
    } else {
      await queue.clean(grace, 1000, 'completed');
      await queue.clean(grace, 1000, 'failed');
    }

    this.logger.info(`Queue cleaned: ${queueName}`, { grace, status });
  }

  public getSystemHealth(): {
    overall: 'healthy' | 'degraded' | 'critical';
    queueCount: number;
    totalJobs: number;
    activeAlerts: number;
    memoryUsage: number;
    uptime: number;
  } {
    const totalJobs = Array.from(this.metricsHistory.values()).reduce(
      (sum, history) => sum + (history[history.length - 1]?.stats.total || 0),
      0
    );

    const criticalAlerts = this.alerts.filter(a => a.severity === 'critical').length;
    const warningAlerts = this.alerts.filter(a => a.severity === 'warning').length;

    let overall: 'healthy' | 'degraded' | 'critical' = 'healthy';
    if (criticalAlerts > 0) {
      overall = 'critical';
    } else if (warningAlerts > 3) {
      overall = 'degraded';
    }

    return {
      overall,
      queueCount: Object.keys(QueueName).length,
      totalJobs,
      activeAlerts: this.alerts.length,
      memoryUsage: process.memoryUsage().heapUsed,
      uptime: process.uptime(),
    };
  }
}

export default JobMonitor;
