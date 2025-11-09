import { Logger } from '../../utils/logger';
import { QueueManager, QueueName } from '../queue/QueueManager';
import { Queue, Worker } from 'bullmq';

export interface HealthCheckResult {
  timestamp: Date;
  overall: 'healthy' | 'degraded' | 'unhealthy';
  checks: {
    redis: HealthStatus;
    queues: HealthStatus;
    workers: HealthStatus;
    memory: HealthStatus;
    cpu: HealthStatus;
  };
  details: {
    redis: RedisHealth;
    queues: QueueHealth[];
    workers: WorkerHealth[];
    system: SystemHealth;
  };
  recommendations: string[];
}

export interface HealthStatus {
  status: 'pass' | 'warn' | 'fail';
  message?: string;
  value?: number | string;
}

export interface RedisHealth {
  connected: boolean;
  ping: number; // milliseconds
  memory: {
    used: number;
    peak: number;
    fragmentation: number;
  };
  clients: number;
  uptime: number;
}

export interface QueueHealth {
  name: string;
  status: 'healthy' | 'warning' | 'critical';
  jobs: {
    waiting: number;
    active: number;
    completed: number;
    failed: number;
    delayed: number;
  };
  throughput: number; // jobs per minute
  avgLatency: number; // milliseconds
  errorRate: number; // percentage
  oldestJobAge?: number; // milliseconds
}

export interface WorkerHealth {
  queueName: string;
  status: 'active' | 'idle' | 'stalled' | 'error';
  concurrency: number;
  currentLoad: number;
  processedTotal: number;
  failedTotal: number;
  lastActivity?: Date;
  avgProcessingTime: number;
}

export interface SystemHealth {
  memory: {
    total: number;
    used: number;
    free: number;
    percentage: number;
  };
  cpu: {
    usage: number; // percentage
    loadAverage: number[];
  };
  uptime: number; // seconds
  nodeVersion: string;
}

export class WorkerHealthCheck {
  private static instance: WorkerHealthCheck;
  private queueManager: QueueManager;
  private logger: Logger;
  private lastHealthCheck?: HealthCheckResult;
  private healthCheckInterval?: NodeJS.Timeout;

  // Health thresholds
  private thresholds = {
    queueDepth: {
      warning: 500,
      critical: 1000,
    },
    errorRate: {
      warning: 0.05, // 5%
      critical: 0.15, // 15%
    },
    latency: {
      warning: 30000, // 30 seconds
      critical: 60000, // 1 minute
    },
    memoryUsage: {
      warning: 0.75, // 75%
      critical: 0.9, // 90%
    },
    jobAge: {
      warning: 600000, // 10 minutes
      critical: 3600000, // 1 hour
    },
  };

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('WorkerHealthCheck');
  }

  public static getInstance(queueManager?: QueueManager): WorkerHealthCheck {
    if (!WorkerHealthCheck.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      WorkerHealthCheck.instance = new WorkerHealthCheck(queueManager);
    }
    return WorkerHealthCheck.instance;
  }

  public async performHealthCheck(): Promise<HealthCheckResult> {
    const timestamp = new Date();

    this.logger.debug('Performing health check');

    // Run all health checks in parallel
    const [redisHealth, queuesHealth, workersHealth, systemHealth] = await Promise.all([
      this.checkRedisHealth(),
      this.checkQueuesHealth(),
      this.checkWorkersHealth(),
      this.checkSystemHealth(),
    ]);

    // Evaluate overall health status
    const checks = {
      redis: this.evaluateRedisHealth(redisHealth),
      queues: this.evaluateQueuesHealth(queuesHealth),
      workers: this.evaluateWorkersHealth(workersHealth),
      memory: this.evaluateMemoryHealth(systemHealth.memory),
      cpu: this.evaluateCpuHealth(systemHealth.cpu),
    };

    const overall = this.determineOverallHealth(checks);

    // Generate recommendations
    const recommendations = this.generateRecommendations(checks, {
      redis: redisHealth,
      queues: queuesHealth,
      workers: workersHealth,
      system: systemHealth,
    });

    const result: HealthCheckResult = {
      timestamp,
      overall,
      checks,
      details: {
        redis: redisHealth,
        queues: queuesHealth,
        workers: workersHealth,
        system: systemHealth,
      },
      recommendations,
    };

    this.lastHealthCheck = result;

    this.logger.info('Health check completed', { overall, recommendations: recommendations.length });

    return result;
  }

  private async checkRedisHealth(): Promise<RedisHealth> {
    const redis = this.queueManager['redisConnection']; // Access Redis connection

    const startTime = Date.now();

    // Ping Redis
    await redis.ping();
    const ping = Date.now() - startTime;

    // Get Redis info
    const info = await redis.info();
    const lines = info.split('\r\n');

    const parseInfo = (key: string): string | undefined => {
      const line = lines.find(l => l.startsWith(key + ':'));
      return line ? line.split(':')[1] : undefined;
    };

    const usedMemory = parseInt(parseInfo('used_memory') || '0');
    const peakMemory = parseInt(parseInfo('used_memory_peak') || '0');
    const fragRatio = parseFloat(parseInfo('mem_fragmentation_ratio') || '1');
    const connectedClients = parseInt(parseInfo('connected_clients') || '0');
    const uptime = parseInt(parseInfo('uptime_in_seconds') || '0');

    return {
      connected: true,
      ping,
      memory: {
        used: usedMemory,
        peak: peakMemory,
        fragmentation: fragRatio,
      },
      clients: connectedClients,
      uptime,
    };
  }

  private async checkQueuesHealth(): Promise<QueueHealth[]> {
    const queueNames = Object.values(QueueName);
    const results: QueueHealth[] = [];

    for (const queueName of queueNames) {
      try {
        const queue = this.queueManager.getQueue(queueName);
        const counts = await queue.getJobCounts();

        // Get recent jobs for throughput and latency
        const completedJobs = await queue.getCompleted(0, 100);

        // Calculate throughput (jobs completed in last minute)
        const oneMinuteAgo = Date.now() - 60000;
        const recentJobs = completedJobs.filter(
          job => (job.finishedOn || 0) > oneMinuteAgo
        );
        const throughput = recentJobs.length;

        // Calculate average latency
        const latencies = completedJobs.map(job => {
          const start = job.processedOn || job.timestamp || 0;
          const end = job.finishedOn || Date.now();
          return end - start;
        });
        const avgLatency = latencies.length > 0
          ? latencies.reduce((sum, l) => sum + l, 0) / latencies.length
          : 0;

        // Calculate error rate
        const total = counts.completed + counts.failed;
        const errorRate = total > 0 ? counts.failed / total : 0;

        // Get oldest job age
        const waitingJobs = await queue.getWaiting(0, 1);
        const oldestJobAge = waitingJobs.length > 0
          ? Date.now() - (waitingJobs[0].timestamp || Date.now())
          : undefined;

        // Determine status
        let status: 'healthy' | 'warning' | 'critical' = 'healthy';

        if (counts.waiting >= this.thresholds.queueDepth.critical ||
            errorRate >= this.thresholds.errorRate.critical ||
            (oldestJobAge && oldestJobAge >= this.thresholds.jobAge.critical)) {
          status = 'critical';
        } else if (counts.waiting >= this.thresholds.queueDepth.warning ||
                   errorRate >= this.thresholds.errorRate.warning ||
                   (oldestJobAge && oldestJobAge >= this.thresholds.jobAge.warning)) {
          status = 'warning';
        }

        results.push({
          name: queueName,
          status,
          jobs: {
            waiting: counts.waiting,
            active: counts.active,
            completed: counts.completed,
            failed: counts.failed,
            delayed: counts.delayed,
          },
          throughput,
          avgLatency,
          errorRate,
          oldestJobAge,
        });
      } catch (error) {
        this.logger.error(`Failed to check health for queue: ${queueName}`, { error });

        results.push({
          name: queueName,
          status: 'critical',
          jobs: { waiting: 0, active: 0, completed: 0, failed: 0, delayed: 0 },
          throughput: 0,
          avgLatency: 0,
          errorRate: 1,
        });
      }
    }

    return results;
  }

  private async checkWorkersHealth(): Promise<WorkerHealth[]> {
    const queueNames = Object.values(QueueName);
    const results: WorkerHealth[] = [];

    for (const queueName of queueNames) {
      try {
        const queue = this.queueManager.getQueue(queueName);
        const workers = await queue.getWorkers();
        const activeCount = await queue.getActiveCount();

        // Get worker stats
        const completedJobs = await queue.getCompleted(0, 100);
        const failedJobs = await queue.getFailed(0, 100);

        // Calculate avg processing time
        const processingTimes = completedJobs.map(job => {
          const start = job.processedOn || job.timestamp || 0;
          const end = job.finishedOn || Date.now();
          return end - start;
        });
        const avgProcessingTime = processingTimes.length > 0
          ? processingTimes.reduce((sum, t) => sum + t, 0) / processingTimes.length
          : 0;

        // Determine worker status
        let status: 'active' | 'idle' | 'stalled' | 'error' = 'idle';

        if (failedJobs.length > 10) {
          status = 'error';
        } else if (activeCount > 0) {
          status = 'active';
        } else if ((await queue.getWaitingCount()) > 0 && activeCount === 0) {
          status = 'stalled';
        }

        // Last activity
        const lastActivity = completedJobs.length > 0
          ? new Date(completedJobs[0].finishedOn || Date.now())
          : undefined;

        results.push({
          queueName,
          status,
          concurrency: workers.length || 1,
          currentLoad: activeCount,
          processedTotal: completedJobs.length,
          failedTotal: failedJobs.length,
          lastActivity,
          avgProcessingTime,
        });
      } catch (error) {
        this.logger.error(`Failed to check worker health for queue: ${queueName}`, { error });

        results.push({
          queueName,
          status: 'error',
          concurrency: 0,
          currentLoad: 0,
          processedTotal: 0,
          failedTotal: 0,
          avgProcessingTime: 0,
        });
      }
    }

    return results;
  }

  private async checkSystemHealth(): Promise<SystemHealth> {
    const memUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();

    return {
      memory: {
        total: memUsage.heapTotal,
        used: memUsage.heapUsed,
        free: memUsage.heapTotal - memUsage.heapUsed,
        percentage: (memUsage.heapUsed / memUsage.heapTotal) * 100,
      },
      cpu: {
        usage: (cpuUsage.user + cpuUsage.system) / 1000000, // Convert to seconds
        loadAverage: require('os').loadavg(),
      },
      uptime: process.uptime(),
      nodeVersion: process.version,
    };
  }

  private evaluateRedisHealth(redis: RedisHealth): HealthStatus {
    if (!redis.connected) {
      return { status: 'fail', message: 'Redis disconnected' };
    }

    if (redis.ping > 100) {
      return { status: 'warn', message: `High Redis latency: ${redis.ping}ms`, value: redis.ping };
    }

    if (redis.memory.fragmentation > 1.5) {
      return { status: 'warn', message: 'High memory fragmentation', value: redis.memory.fragmentation };
    }

    return { status: 'pass', message: 'Redis healthy' };
  }

  private evaluateQueuesHealth(queues: QueueHealth[]): HealthStatus {
    const criticalQueues = queues.filter(q => q.status === 'critical');
    const warningQueues = queues.filter(q => q.status === 'warning');

    if (criticalQueues.length > 0) {
      return {
        status: 'fail',
        message: `${criticalQueues.length} queues in critical state`,
        value: criticalQueues.map(q => q.name).join(', '),
      };
    }

    if (warningQueues.length > 0) {
      return {
        status: 'warn',
        message: `${warningQueues.length} queues need attention`,
        value: warningQueues.map(q => q.name).join(', '),
      };
    }

    return { status: 'pass', message: 'All queues healthy' };
  }

  private evaluateWorkersHealth(workers: WorkerHealth[]): HealthStatus {
    const errorWorkers = workers.filter(w => w.status === 'error');
    const stalledWorkers = workers.filter(w => w.status === 'stalled');

    if (errorWorkers.length > 0) {
      return {
        status: 'fail',
        message: `${errorWorkers.length} workers in error state`,
        value: errorWorkers.map(w => w.queueName).join(', '),
      };
    }

    if (stalledWorkers.length > 0) {
      return {
        status: 'warn',
        message: `${stalledWorkers.length} workers stalled`,
        value: stalledWorkers.map(w => w.queueName).join(', '),
      };
    }

    return { status: 'pass', message: 'All workers active' };
  }

  private evaluateMemoryHealth(memory: SystemHealth['memory']): HealthStatus {
    if (memory.percentage >= this.thresholds.memoryUsage.critical * 100) {
      return {
        status: 'fail',
        message: `Critical memory usage: ${memory.percentage.toFixed(1)}%`,
        value: memory.percentage,
      };
    }

    if (memory.percentage >= this.thresholds.memoryUsage.warning * 100) {
      return {
        status: 'warn',
        message: `High memory usage: ${memory.percentage.toFixed(1)}%`,
        value: memory.percentage,
      };
    }

    return { status: 'pass', message: 'Memory usage normal', value: memory.percentage };
  }

  private evaluateCpuHealth(cpu: SystemHealth['cpu']): HealthStatus {
    const load1min = cpu.loadAverage[0];
    const cpuCount = require('os').cpus().length;
    const normalizedLoad = load1min / cpuCount;

    if (normalizedLoad > 0.9) {
      return { status: 'fail', message: 'Critical CPU load', value: normalizedLoad };
    }

    if (normalizedLoad > 0.7) {
      return { status: 'warn', message: 'High CPU load', value: normalizedLoad };
    }

    return { status: 'pass', message: 'CPU load normal', value: normalizedLoad };
  }

  private determineOverallHealth(checks: HealthCheckResult['checks']): 'healthy' | 'degraded' | 'unhealthy' {
    const statuses = Object.values(checks).map(c => c.status);

    if (statuses.includes('fail')) {
      return 'unhealthy';
    }

    if (statuses.includes('warn')) {
      return 'degraded';
    }

    return 'healthy';
  }

  private generateRecommendations(
    checks: HealthCheckResult['checks'],
    details: HealthCheckResult['details']
  ): string[] {
    const recommendations: string[] = [];

    // Redis recommendations
    if (checks.redis.status !== 'pass') {
      if (details.redis.ping > 100) {
        recommendations.push('Consider moving Redis closer to application servers or upgrading connection');
      }
      if (details.redis.memory.fragmentation > 1.5) {
        recommendations.push('Run Redis MEMORY PURGE to reduce memory fragmentation');
      }
    }

    // Queue recommendations
    details.queues.forEach(queue => {
      if (queue.status === 'critical' || queue.status === 'warning') {
        if (queue.jobs.waiting >= this.thresholds.queueDepth.warning) {
          recommendations.push(`Increase worker concurrency for ${queue.name} queue`);
        }
        if (queue.errorRate >= this.thresholds.errorRate.warning) {
          recommendations.push(`Investigate failures in ${queue.name} queue (${(queue.errorRate * 100).toFixed(1)}% error rate)`);
        }
        if (queue.oldestJobAge && queue.oldestJobAge >= this.thresholds.jobAge.warning) {
          recommendations.push(`Clear backlog in ${queue.name} queue (oldest job: ${(queue.oldestJobAge / 60000).toFixed(0)} minutes)`);
        }
      }
    });

    // Worker recommendations
    details.workers.forEach(worker => {
      if (worker.status === 'stalled') {
        recommendations.push(`Restart workers for ${worker.queueName} queue`);
      }
      if (worker.status === 'error') {
        recommendations.push(`Check error logs for ${worker.queueName} workers`);
      }
    });

    // System recommendations
    if (checks.memory.status !== 'pass') {
      recommendations.push('Consider increasing available memory or optimizing application memory usage');
    }

    if (checks.cpu.status !== 'pass') {
      recommendations.push('Consider adding more CPU cores or optimizing CPU-intensive operations');
    }

    return recommendations;
  }

  public getLastHealthCheck(): HealthCheckResult | undefined {
    return this.lastHealthCheck;
  }

  public startPeriodicHealthChecks(intervalMs: number = 300000): void {
    if (this.healthCheckInterval) {
      this.logger.warn('Periodic health checks already running');
      return;
    }

    this.logger.info('Starting periodic health checks', { intervalMs });

    this.healthCheckInterval = setInterval(async () => {
      try {
        await this.performHealthCheck();
      } catch (error) {
        this.logger.error('Periodic health check failed', { error });
      }
    }, intervalMs);
  }

  public stopPeriodicHealthChecks(): void {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
      this.healthCheckInterval = undefined;
      this.logger.info('Periodic health checks stopped');
    }
  }
}

export default WorkerHealthCheck;
