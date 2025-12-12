/**
 * @fileoverview Pipeline Processor
 * 
 * Bull job processor for pipeline execution.
 * Handles:
 * - Job processing from the queue
 * - Progress reporting
 * - Error handling and retries
 * - Completion callbacks
 */

import { Processor, WorkerHost, OnWorkerEvent } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { PipelineRunnerService } from './pipeline-runner.service';
import { EventEmitter2 } from '@nestjs/event-emitter';

interface PipelineJobData {
  runId: string;
  pipelineId: string;
  tenantId: string;
  executionPlan: string[];
  inputData: Record<string, any>;
  dryRun?: boolean;
  resumeFromCheckpoint?: boolean;
}

@Processor('pipeline-execution', {
  concurrency: 5,
  limiter: {
    max: 10,
    duration: 1000,
  },
})
export class PipelineProcessor extends WorkerHost {
  private readonly logger = new Logger(PipelineProcessor.name);

  constructor(
    private readonly runner: PipelineRunnerService,
    private readonly eventEmitter: EventEmitter2,
  ) {
    super();
  }

  /**
   * Process pipeline execution job
   */
  async process(job: Job<PipelineJobData>): Promise<any> {
    const { runId, pipelineId, executionPlan, inputData, dryRun } = job.data;

    this.logger.log(
      `Processing pipeline job ${job.id} (run: ${runId}, nodes: ${executionPlan.length})`
    );

    try {
      // Update progress as we go
      await job.updateProgress(0);

      // Execute the pipeline
      await this.runner.executePipelineRun(
        runId,
        executionPlan,
        inputData,
        dryRun || false,
      );

      await job.updateProgress(100);

      this.logger.log(`Pipeline job ${job.id} completed successfully`);

      return {
        success: true,
        runId,
        completedNodes: executionPlan.length,
      };

    } catch (error) {
      this.logger.error(
        `Pipeline job ${job.id} failed: ${error.message}`,
        error.stack
      );

      // Emit failure event
      this.eventEmitter.emit('pipeline.failed', {
        runId,
        pipelineId,
        error: error.message,
      });

      throw error;
    }
  }

  /**
   * Called when job completes
   */
  @OnWorkerEvent('completed')
  onCompleted(job: Job<PipelineJobData>) {
    this.logger.log(`Job ${job.id} completed`);

    this.eventEmitter.emit('pipeline.completed', {
      runId: job.data.runId,
      pipelineId: job.data.pipelineId,
      jobId: job.id,
    });
  }

  /**
   * Called when job fails
   */
  @OnWorkerEvent('failed')
  onFailed(job: Job<PipelineJobData>, error: Error) {
    this.logger.error(`Job ${job.id} failed: ${error.message}`);

    this.eventEmitter.emit('pipeline.failed', {
      runId: job.data.runId,
      pipelineId: job.data.pipelineId,
      jobId: job.id,
      error: error.message,
    });
  }

  /**
   * Called on progress update
   */
  @OnWorkerEvent('progress')
  onProgress(job: Job<PipelineJobData>, progress: number | object) {
    const progressValue = typeof progress === 'number' ? progress : 0;

    this.eventEmitter.emit('pipeline.progress', {
      runId: job.data.runId,
      pipelineId: job.data.pipelineId,
      progress: progressValue,
    });
  }

  /**
   * Called when job becomes active
   */
  @OnWorkerEvent('active')
  onActive(job: Job<PipelineJobData>) {
    this.logger.log(`Job ${job.id} is now active`);

    this.eventEmitter.emit('pipeline.started', {
      runId: job.data.runId,
      pipelineId: job.data.pipelineId,
      jobId: job.id,
    });
  }

  /**
   * Called when job is stalled (taking too long)
   */
  @OnWorkerEvent('stalled')
  onStalled(jobId: string) {
    this.logger.warn(`Job ${jobId} has stalled`);
  }
}
