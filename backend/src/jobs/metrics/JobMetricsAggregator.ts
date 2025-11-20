import { Logger } from '../../utils/logger';
import { QueueManager, QueueName } from '../queue/QueueManager';

export interface MetricPoint {
  timestamp: Date;
  value: number;
  labels?: Record<string, string>;
}

export interface AggregatedMetrics {
  period: 'hour' | 'day' | 'week' | 'month';
  startTime: Date;
  endTime: Date;
  metrics: {
    totalJobs: number;
    completedJobs: number;
    failedJobs: number;
    successRate: number;
    avgProcessingTime: number;
    medianProcessingTime: number;
    p95ProcessingTime: number;
    p99ProcessingTime: number;
    throughput: number; // jobs per hour
    errorRate: number;
    queueDepth: {
      avg: number;
      max: number;
      min: number;
    };
  };
  byQueue: Record<string, {
    totalJobs: number;
    completedJobs: number;
    failedJobs: number;
    avgProcessingTime: number;
  }>;
}

export interface TimeSeriesMetric {
  name: string;
  points: MetricPoint[];
  aggregation: 'sum' | 'avg' | 'min' | 'max' | 'count';
  retention: number; // milliseconds
}

export class JobMetricsAggregator {
  private static instance: JobMetricsAggregator;
  private queueManager: QueueManager;
  private logger: Logger;
  private metrics: Map<string, TimeSeriesMetric> = new Map();
  private aggregationInterval?: NodeJS.Timeout;
  private cleanupInterval?: NodeJS.Timeout;

  // Pre-defined metric names
  private static readonly METRICS = {
    JOBS_COMPLETED: 'jobs.completed',
    JOBS_FAILED: 'jobs.failed',
    JOBS_ACTIVE: 'jobs.active',
    JOBS_WAITING: 'jobs.waiting',
    PROCESSING_TIME: 'jobs.processing_time',
    QUEUE_DEPTH: 'queue.depth',
    THROUGHPUT: 'queue.throughput',
    ERROR_RATE: 'queue.error_rate',
    WORKER_UTILIZATION: 'worker.utilization',
  };

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('JobMetricsAggregator');
    this.initializeMetrics();
  }

  public static getInstance(queueManager?: QueueManager): JobMetricsAggregator {
    if (!JobMetricsAggregator.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      JobMetricsAggregator.instance = new JobMetricsAggregator(queueManager);
    }
    return JobMetricsAggregator.instance;
  }

  private initializeMetrics(): void {
    const oneDay = 24 * 60 * 60 * 1000;
    const oneWeek = 7 * oneDay;

    // Initialize all metric time series
    this.metrics.set(JobMetricsAggregator.METRICS.JOBS_COMPLETED, {
      name: JobMetricsAggregator.METRICS.JOBS_COMPLETED,
      points: [],
      aggregation: 'sum',
      retention: oneWeek,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.JOBS_FAILED, {
      name: JobMetricsAggregator.METRICS.JOBS_FAILED,
      points: [],
      aggregation: 'sum',
      retention: oneWeek,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.JOBS_ACTIVE, {
      name: JobMetricsAggregator.METRICS.JOBS_ACTIVE,
      points: [],
      aggregation: 'avg',
      retention: oneDay,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.JOBS_WAITING, {
      name: JobMetricsAggregator.METRICS.JOBS_WAITING,
      points: [],
      aggregation: 'avg',
      retention: oneDay,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.PROCESSING_TIME, {
      name: JobMetricsAggregator.METRICS.PROCESSING_TIME,
      points: [],
      aggregation: 'avg',
      retention: oneWeek,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.QUEUE_DEPTH, {
      name: JobMetricsAggregator.METRICS.QUEUE_DEPTH,
      points: [],
      aggregation: 'avg',
      retention: oneWeek,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.THROUGHPUT, {
      name: JobMetricsAggregator.METRICS.THROUGHPUT,
      points: [],
      aggregation: 'sum',
      retention: oneWeek,
    });

    this.metrics.set(JobMetricsAggregator.METRICS.ERROR_RATE, {
      name: JobMetricsAggregator.METRICS.ERROR_RATE,
      points: [],
      aggregation: 'avg',
      retention: oneWeek,
    });

    this.logger.info('Metrics initialized');
  }

  public startAggregation(intervalMs: number = 60000): void {
    if (this.aggregationInterval) {
      this.logger.warn('Aggregation already started');
      return;
    }

    this.logger.info('Starting metrics aggregation', { intervalMs });

    // Collect metrics immediately
    this.collectMetrics();

    // Then collect at intervals
    this.aggregationInterval = setInterval(() => {
      this.collectMetrics();
    }, intervalMs);

    // Start cleanup of old metrics
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldMetrics();
    }, 3600000); // Every hour
  }

  public stopAggregation(): void {
    if (this.aggregationInterval) {
      clearInterval(this.aggregationInterval);
      this.aggregationInterval = undefined;
    }

    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = undefined;
    }

    this.logger.info('Metrics aggregation stopped');
  }

  private async collectMetrics(): Promise<void> {
    const timestamp = new Date();
    const queueNames = Object.values(QueueName);

    for (const queueName of queueNames) {
      try {
        const queue = this.queueManager.getQueue(queueName);
        const counts = await queue.getJobCounts();

        // Collect queue-specific metrics
        this.recordMetric(
          JobMetricsAggregator.METRICS.JOBS_COMPLETED,
          counts.completed,
          timestamp,
          { queue: queueName }
        );

        this.recordMetric(
          JobMetricsAggregator.METRICS.JOBS_FAILED,
          counts.failed,
          timestamp,
          { queue: queueName }
        );

        this.recordMetric(
          JobMetricsAggregator.METRICS.JOBS_ACTIVE,
          counts.active,
          timestamp,
          { queue: queueName }
        );

        this.recordMetric(
          JobMetricsAggregator.METRICS.JOBS_WAITING,
          counts.waiting,
          timestamp,
          { queue: queueName }
        );

        this.recordMetric(
          JobMetricsAggregator.METRICS.QUEUE_DEPTH,
          counts.waiting + counts.active,
          timestamp,
          { queue: queueName }
        );

        // Calculate and record processing time
        const completedJobs = await queue.getCompleted(0, 100);
        if (completedJobs.length > 0) {
          const processingTimes = completedJobs.map(job => {
            const start = job.processedOn || job.timestamp || 0;
            const end = job.finishedOn || Date.now();
            return end - start;
          });

          const avgProcessingTime =
            processingTimes.reduce((sum, t) => sum + t, 0) / processingTimes.length;

          this.recordMetric(
            JobMetricsAggregator.METRICS.PROCESSING_TIME,
            avgProcessingTime,
            timestamp,
            { queue: queueName }
          );
        }

        // Calculate error rate
        const total = counts.completed + counts.failed;
        const errorRate = total > 0 ? counts.failed / total : 0;

        this.recordMetric(
          JobMetricsAggregator.METRICS.ERROR_RATE,
          errorRate,
          timestamp,
          { queue: queueName }
        );
      } catch (error) {
        this.logger.error(`Failed to collect metrics for queue: ${queueName}`, { error });
      }
    }
  }

  private recordMetric(
    metricName: string,
    value: number,
    timestamp: Date,
    labels?: Record<string, string>
  ): void {
    const metric = this.metrics.get(metricName);

    if (!metric) {
      this.logger.warn(`Metric not found: ${metricName}`);
      return;
    }

    metric.points.push({
      timestamp,
      value,
      labels,
    });
  }

  private cleanupOldMetrics(): void {
    const now = Date.now();

    for (const metric of this.metrics.values()) {
      const cutoff = now - metric.retention;

      metric.points = metric.points.filter(point => point.timestamp.getTime() > cutoff);
    }

    this.logger.debug('Old metrics cleaned up');
  }

  public async getAggregatedMetrics(
    period: 'hour' | 'day' | 'week' | 'month',
    endTime?: Date
  ): Promise<AggregatedMetrics> {
    const end = endTime || new Date();
    const start = this.getPeriodStart(period, end);

    // Get all metrics within period
    const completedPoints = this.getMetricPoints(
      JobMetricsAggregator.METRICS.JOBS_COMPLETED,
      start,
      end
    );
    const failedPoints = this.getMetricPoints(
      JobMetricsAggregator.METRICS.JOBS_FAILED,
      start,
      end
    );
    const processingTimePoints = this.getMetricPoints(
      JobMetricsAggregator.METRICS.PROCESSING_TIME,
      start,
      end
    );
    const queueDepthPoints = this.getMetricPoints(
      JobMetricsAggregator.METRICS.QUEUE_DEPTH,
      start,
      end
    );

    // Calculate aggregate values
    const totalCompleted = this.sum(completedPoints);
    const totalFailed = this.sum(failedPoints);
    const totalJobs = totalCompleted + totalFailed;
    const successRate = totalJobs > 0 ? totalCompleted / totalJobs : 1;

    const processingTimes = processingTimePoints.map(p => p.value);
    const avgProcessingTime = this.average(processingTimes);
    const medianProcessingTime = this.median(processingTimes);
    const p95ProcessingTime = this.percentile(processingTimes, 95);
    const p99ProcessingTime = this.percentile(processingTimes, 99);

    const periodHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    const throughput = totalJobs / periodHours;

    const errorRate = totalJobs > 0 ? totalFailed / totalJobs : 0;

    const queueDepthValues = queueDepthPoints.map(p => p.value);
    const queueDepth = {
      avg: this.average(queueDepthValues),
      max: Math.max(...queueDepthValues, 0),
      min: Math.min(...queueDepthValues, 0),
    };

    // Calculate by-queue metrics
    const byQueue: AggregatedMetrics['byQueue'] = {};
    const queueNames = Object.values(QueueName);

    for (const queueName of queueNames) {
      const queueCompleted = this.sum(
        completedPoints.filter(p => p.labels?.queue === queueName)
      );
      const queueFailed = this.sum(
        failedPoints.filter(p => p.labels?.queue === queueName)
      );
      const queueProcessingTimes = processingTimePoints
        .filter(p => p.labels?.queue === queueName)
        .map(p => p.value);

      byQueue[queueName] = {
        totalJobs: queueCompleted + queueFailed,
        completedJobs: queueCompleted,
        failedJobs: queueFailed,
        avgProcessingTime: this.average(queueProcessingTimes),
      };
    }

    return {
      period,
      startTime: start,
      endTime: end,
      metrics: {
        totalJobs,
        completedJobs: totalCompleted,
        failedJobs: totalFailed,
        successRate,
        avgProcessingTime,
        medianProcessingTime,
        p95ProcessingTime,
        p99ProcessingTime,
        throughput,
        errorRate,
        queueDepth,
      },
      byQueue,
    };
  }

  private getPeriodStart(period: 'hour' | 'day' | 'week' | 'month', end: Date): Date {
    const start = new Date(end);

    switch (period) {
      case 'hour':
        start.setHours(start.getHours() - 1);
        break;
      case 'day':
        start.setDate(start.getDate() - 1);
        break;
      case 'week':
        start.setDate(start.getDate() - 7);
        break;
      case 'month':
        start.setMonth(start.getMonth() - 1);
        break;
    }

    return start;
  }

  private getMetricPoints(metricName: string, start: Date, end: Date): MetricPoint[] {
    const metric = this.metrics.get(metricName);

    if (!metric) {
      return [];
    }

    return metric.points.filter(
      point =>
        point.timestamp >= start &&
        point.timestamp <= end
    );
  }

  private sum(points: MetricPoint[]): number {
    return points.reduce((sum, p) => sum + p.value, 0);
  }

  private average(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  }

  private median(values: number[]): number {
    if (values.length === 0) return 0;

    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    if (sorted.length % 2 === 0) {
      return (sorted[mid - 1] + sorted[mid]) / 2;
    } else {
      return sorted[mid];
    }
  }

  private percentile(values: number[], p: number): number {
    if (values.length === 0) return 0;

    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;

    return sorted[Math.max(0, Math.min(index, sorted.length - 1))];
  }

  public getMetricTimeSeries(
    metricName: string,
    start: Date,
    end: Date,
    labels?: Record<string, string>
  ): MetricPoint[] {
    let points = this.getMetricPoints(metricName, start, end);

    // Filter by labels if provided
    if (labels) {
      points = points.filter(point => {
        if (!point.labels) return false;

        return Object.entries(labels).every(
          ([key, value]) => point.labels![key] === value
        );
      });
    }

    return points;
  }

  public getAllMetrics(): Record<string, TimeSeriesMetric> {
    const result: Record<string, TimeSeriesMetric> = {};

    for (const [name, metric] of this.metrics) {
      result[name] = {
        ...metric,
        points: [...metric.points], // Clone points array
      };
    }

    return result;
  }

  public clearMetrics(): void {
    for (const metric of this.metrics.values()) {
      metric.points = [];
    }

    this.logger.info('All metrics cleared');
  }

  public exportMetrics(): string {
    const data = {
      exportTime: new Date().toISOString(),
      metrics: this.getAllMetrics(),
    };

    return JSON.stringify(data, null, 2);
  }

  public importMetrics(jsonData: string): void {
    try {
      const data = JSON.parse(jsonData);

      if (!data.metrics) {
        throw new Error('Invalid metrics export format');
      }

      for (const [name, metric] of Object.entries(data.metrics)) {
        const existing = this.metrics.get(name);

        if (existing) {
          // Convert timestamp strings back to Date objects
          const points = (metric as any).points.map((p: any) => ({
            ...p,
            timestamp: new Date(p.timestamp),
          }));

          existing.points.push(...points);
        }
      }

      this.logger.info('Metrics imported successfully');
    } catch (error) {
      this.logger.error('Failed to import metrics', { error });
      throw error;
    }
  }
}

export default JobMetricsAggregator;
