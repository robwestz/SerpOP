import { Controller, Get, Post, Put, Delete, Param, Query, Body, HttpStatus } from '@nestjs/common';
import { QueueManager, QueueName, JobPriority } from '../queue/QueueManager';
import { JobMonitor } from '../monitoring/JobMonitor';
import { SyncWorker } from '../workers/SyncWorker';
import { RankingWorker } from '../workers/RankingWorker';
import { BacklinkWorker } from '../workers/BacklinkWorker';
import { ReportWorker } from '../workers/ReportWorker';
import { EmailWorker } from '../workers/EmailWorker';
import { MaintenanceWorker } from '../workers/MaintenanceWorker';
import { JobScheduler } from '../scheduler/JobScheduler';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

@Controller('api/jobs')
export class JobsController {
  private queueManager: QueueManager;
  private jobMonitor: JobMonitor;
  private syncWorker: SyncWorker;
  private rankingWorker: RankingWorker;
  private backlinkWorker: BacklinkWorker;
  private reportWorker: ReportWorker;
  private emailWorker: EmailWorker;
  private maintenanceWorker: MaintenanceWorker;
  private jobScheduler: JobScheduler;

  constructor() {
    // Initialize queue manager
    this.queueManager = QueueManager.getInstance();

    // Initialize monitor
    this.jobMonitor = JobMonitor.getInstance(this.queueManager);
    this.jobMonitor.startMonitoring(60000); // Every minute

    // Initialize workers
    this.syncWorker = SyncWorker.getInstance(this.queueManager);
    this.rankingWorker = RankingWorker.getInstance(this.queueManager);
    this.backlinkWorker = BacklinkWorker.getInstance(this.queueManager);
    this.reportWorker = ReportWorker.getInstance(this.queueManager);
    this.emailWorker = EmailWorker.getInstance(this.queueManager);
    this.maintenanceWorker = MaintenanceWorker.getInstance(this.queueManager);

    // Initialize scheduler
    this.jobScheduler = JobScheduler.getInstance(this.queueManager);
  }

  // ============================================================================
  // Queue Management Endpoints
  // ============================================================================

  @Get('queues')
  async getQueues(): Promise<ApiResponse> {
    try {
      const stats = await this.jobMonitor.performHealthCheck();

      return {
        success: true,
        data: {
          queues: stats.stats,
          workers: stats.workers,
          metrics: stats.metrics,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Get('queues/:queueName')
  async getQueueDetails(@Param('queueName') queueName: QueueName): Promise<ApiResponse> {
    try {
      const stats = await this.jobMonitor.getQueueMetrics(queueName);

      if (!stats) {
        return {
          success: false,
          error: `Queue not found: ${queueName}`,
        };
      }

      const history = this.jobMonitor.getMetricsHistory(queueName, 24);

      return {
        success: true,
        data: {
          stats,
          history,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Put('queues/:queueName/pause')
  async pauseQueue(@Param('queueName') queueName: QueueName): Promise<ApiResponse> {
    try {
      await this.jobMonitor.pauseQueue(queueName);

      return {
        success: true,
        message: `Queue ${queueName} paused`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Put('queues/:queueName/resume')
  async resumeQueue(@Param('queueName') queueName: QueueName): Promise<ApiResponse> {
    try {
      await this.jobMonitor.resumeQueue(queueName);

      return {
        success: true,
        message: `Queue ${queueName} resumed`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Delete('queues/:queueName/drain')
  async drainQueue(@Param('queueName') queueName: QueueName): Promise<ApiResponse> {
    try {
      await this.jobMonitor.drainQueue(queueName);

      return {
        success: true,
        message: `Queue ${queueName} drained`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Delete('queues/:queueName/clean')
  async cleanQueue(
    @Param('queueName') queueName: QueueName,
    @Query('grace') grace: number = 0,
    @Query('status') status?: 'completed' | 'failed'
  ): Promise<ApiResponse> {
    try {
      await this.jobMonitor.cleanQueue(queueName, grace, status);

      return {
        success: true,
        message: `Queue ${queueName} cleaned`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Job Management Endpoints
  // ============================================================================

  @Get('jobs')
  async getJobs(
    @Query('queue') queueName?: QueueName,
    @Query('status') status?: 'waiting' | 'active' | 'completed' | 'failed' | 'delayed',
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number = 50
  ): Promise<ApiResponse<PaginatedResponse<any>>> {
    try {
      const start = (page - 1) * limit;
      const end = start + limit - 1;

      let jobs: any[] = [];
      let total = 0;

      if (queueName) {
        // Get jobs from specific queue
        const result = await this.queueManager.getJobs(queueName, status, start, end);
        jobs = result.jobs;
        total = result.total;
      } else {
        // Get jobs from all queues
        const allJobs = await this.queueManager.getAllJobs(status, start, end);
        jobs = allJobs.jobs;
        total = allJobs.total;
      }

      return {
        success: true,
        data: {
          items: jobs,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Get('jobs/:queueName/:jobId')
  async getJobDetails(
    @Param('queueName') queueName: QueueName,
    @Param('jobId') jobId: string
  ): Promise<ApiResponse> {
    try {
      const job = await this.jobMonitor.getJobDetails(queueName, jobId);

      if (!job) {
        return {
          success: false,
          error: `Job not found: ${jobId}`,
        };
      }

      return {
        success: true,
        data: {
          id: job.id,
          name: job.name,
          data: job.data,
          progress: await job.progress(),
          attemptsMade: job.attemptsMade,
          processedOn: job.processedOn,
          finishedOn: job.finishedOn,
          timestamp: job.timestamp,
          failedReason: job.failedReason,
          stacktrace: job.stacktrace,
          returnvalue: job.returnvalue,
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Put('jobs/:queueName/:jobId/retry')
  async retryJob(
    @Param('queueName') queueName: QueueName,
    @Param('jobId') jobId: string
  ): Promise<ApiResponse> {
    try {
      await this.queueManager.retryJob(jobId);

      return {
        success: true,
        message: `Job ${jobId} queued for retry`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Delete('jobs/:queueName/:jobId')
  async removeJob(
    @Param('queueName') queueName: QueueName,
    @Param('jobId') jobId: string
  ): Promise<ApiResponse> {
    try {
      await this.queueManager.removeJob(jobId);

      return {
        success: true,
        message: `Job ${jobId} removed`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Job Creation Endpoints (by Worker Type)
  // ============================================================================

  @Post('sync')
  async createSyncJob(@Body() jobData: any): Promise<ApiResponse> {
    try {
      const job = await this.syncWorker.queueSync(jobData);

      return {
        success: true,
        data: {
          jobId: job.id,
          queueName: QueueName.SYNC,
        },
        message: 'Sync job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Post('rankings')
  async createRankingJob(@Body() jobData: any): Promise<ApiResponse> {
    try {
      const job = await this.rankingWorker.queueRankingUpdate(jobData);

      return {
        success: true,
        data: {
          jobId: job.id,
          queueName: QueueName.RANKINGS,
        },
        message: 'Ranking job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Post('backlinks')
  async createBacklinkJob(@Body() jobData: any): Promise<ApiResponse> {
    try {
      const job = await this.backlinkWorker.queueBacklinkCheck(jobData);

      return {
        success: true,
        data: {
          jobId: job.id,
          queueName: QueueName.BACKLINKS,
        },
        message: 'Backlink job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Post('reports')
  async createReportJob(@Body() jobData: any): Promise<ApiResponse> {
    try {
      const job = await this.reportWorker.queueReport(jobData);

      return {
        success: true,
        data: {
          jobId: job.id,
          queueName: QueueName.REPORTS,
        },
        message: 'Report job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Post('email')
  async createEmailJob(@Body() jobData: any): Promise<ApiResponse> {
    try {
      const job = await this.emailWorker.queueEmail(jobData);

      return {
        success: true,
        data: {
          jobId: job.id,
          queueName: QueueName.EMAIL,
        },
        message: 'Email job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Post('maintenance')
  async createMaintenanceJob(@Body() jobData: any): Promise<ApiResponse> {
    try {
      const job = await this.maintenanceWorker.queueMaintenanceTask(jobData);

      return {
        success: true,
        data: {
          jobId: job.id,
          queueName: QueueName.MAINTENANCE,
        },
        message: 'Maintenance job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Scheduled Jobs Management
  // ============================================================================

  @Get('schedules')
  async getScheduledJobs(): Promise<ApiResponse> {
    try {
      const schedules = this.jobScheduler.getScheduledJobs();

      return {
        success: true,
        data: schedules,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Post('schedules')
  async createScheduledJob(@Body() scheduleData: any): Promise<ApiResponse> {
    try {
      this.jobScheduler.scheduleJob(scheduleData);

      return {
        success: true,
        message: 'Scheduled job created',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Delete('schedules/:scheduleId')
  async deleteScheduledJob(@Param('scheduleId') scheduleId: string): Promise<ApiResponse> {
    try {
      this.jobScheduler.removeScheduledJob(scheduleId);

      return {
        success: true,
        message: `Scheduled job ${scheduleId} removed`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Get('schedules/:scheduleId/stats')
  async getScheduleStats(@Param('scheduleId') scheduleId: string): Promise<ApiResponse> {
    try {
      const stats = this.jobScheduler.getScheduleStats(scheduleId);

      if (!stats) {
        return {
          success: false,
          error: `Schedule not found: ${scheduleId}`,
        };
      }

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Monitoring & Alerts
  // ============================================================================

  @Get('health')
  async getSystemHealth(): Promise<ApiResponse> {
    try {
      const health = this.jobMonitor.getSystemHealth();

      return {
        success: true,
        data: health,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Get('alerts')
  async getAlerts(@Query('limit') limit: number = 50): Promise<ApiResponse> {
    try {
      const alerts = this.jobMonitor.getRecentAlerts(limit);

      return {
        success: true,
        data: alerts,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Put('monitoring/thresholds')
  async updateAlertThresholds(@Body() thresholds: any): Promise<ApiResponse> {
    try {
      this.jobMonitor.setAlertThresholds(thresholds);

      return {
        success: true,
        message: 'Alert thresholds updated',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Dashboard Statistics
  // ============================================================================

  @Get('dashboard/overview')
  async getDashboardOverview(): Promise<ApiResponse> {
    try {
      const healthCheck = await this.jobMonitor.performHealthCheck();
      const systemHealth = this.jobMonitor.getSystemHealth();
      const schedules = this.jobScheduler.getScheduledJobs();

      // Calculate aggregate stats
      const totalWaiting = healthCheck.stats.reduce((sum, s) => sum + s.waiting, 0);
      const totalActive = healthCheck.stats.reduce((sum, s) => sum + s.active, 0);
      const totalCompleted = healthCheck.stats.reduce((sum, s) => sum + s.completed, 0);
      const totalFailed = healthCheck.stats.reduce((sum, s) => sum + s.failed, 0);

      const successRate =
        totalCompleted + totalFailed > 0
          ? (totalCompleted / (totalCompleted + totalFailed)) * 100
          : 100;

      return {
        success: true,
        data: {
          systemHealth,
          queues: {
            total: healthCheck.stats.length,
            stats: healthCheck.stats,
          },
          jobs: {
            waiting: totalWaiting,
            active: totalActive,
            completed: totalCompleted,
            failed: totalFailed,
            successRate: Math.round(successRate * 10) / 10,
          },
          workers: healthCheck.workers,
          schedules: {
            total: schedules.length,
            active: schedules.filter(s => s.isActive).length,
          },
          alerts: {
            total: healthCheck.alerts.length,
            critical: healthCheck.alerts.filter(a => a.severity === 'critical').length,
            warnings: healthCheck.alerts.filter(a => a.severity === 'warning').length,
          },
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Get('dashboard/metrics')
  async getMetrics(
    @Query('queueName') queueName?: string,
    @Query('hours') hours: number = 24
  ): Promise<ApiResponse> {
    try {
      if (queueName) {
        const history = this.jobMonitor.getMetricsHistory(queueName, hours);

        return {
          success: true,
          data: {
            queueName,
            history,
          },
        };
      } else {
        // Get metrics for all queues
        const allMetrics: Record<string, any> = {};

        Object.values(QueueName).forEach(name => {
          allMetrics[name] = this.jobMonitor.getMetricsHistory(name, hours);
        });

        return {
          success: true,
          data: allMetrics,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Active Workers Status
  // ============================================================================

  @Get('workers/active')
  async getActiveWorkers(): Promise<ApiResponse> {
    try {
      return {
        success: true,
        data: {
          sync: this.syncWorker.getActiveSyncs(),
          rankings: this.rankingWorker.getActiveUpdates(),
          backlinks: this.backlinkWorker.getActiveChecks(),
          reports: this.reportWorker.getActiveReports(),
          maintenance: this.maintenanceWorker.getActiveTasks(),
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Get('workers/status')
  async getWorkersStatus(): Promise<ApiResponse> {
    try {
      const healthCheck = await this.jobMonitor.performHealthCheck();

      return {
        success: true,
        data: healthCheck.workers,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================================
  // Bulk Operations
  // ============================================================================

  @Post('jobs/bulk/retry')
  async bulkRetryJobs(@Body() body: { jobIds: string[] }): Promise<ApiResponse> {
    try {
      const results = await Promise.allSettled(
        body.jobIds.map(id => this.queueManager.retryJob(id))
      );

      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      return {
        success: true,
        data: {
          total: body.jobIds.length,
          succeeded,
          failed,
        },
        message: `Retried ${succeeded} jobs, ${failed} failed`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @Delete('jobs/bulk/remove')
  async bulkRemoveJobs(@Body() body: { jobIds: string[] }): Promise<ApiResponse> {
    try {
      const results = await Promise.allSettled(
        body.jobIds.map(id => this.queueManager.removeJob(id))
      );

      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      return {
        success: true,
        data: {
          total: body.jobIds.length,
          succeeded,
          failed,
        },
        message: `Removed ${succeeded} jobs, ${failed} failed`,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

export default JobsController;
