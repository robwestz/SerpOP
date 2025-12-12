/**
 * @fileoverview Pipelines Module
 * 
 * Complete pipeline orchestration system including:
 * - Pipeline CRUD operations
 * - Execution engine
 * - State management
 * - Template system
 * - Scheduling
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { ScheduleModule } from '@nestjs/schedule';
import { HttpModule } from '@nestjs/axios';

// Controllers
import { PipelinesController } from './pipelines.controller';
import { PipelineRunsController } from './pipeline-runs.controller';
import { PipelineTemplatesController } from './pipeline-templates.controller';

// Services
import { PipelinesService } from './pipelines.service';
import { PipelineRunnerService } from './pipeline-runner.service';
import { PipelineStateManager } from './services/pipeline-state-manager.service';
import { PipelineSchedulerService } from './services/pipeline-scheduler.service';
import { PipelineTemplatesService } from './services/pipeline-templates.service';

// Executors
import { PipelineNodeExecutor } from './executors/pipeline-node.executor';

// Processors
import { PipelineProcessor } from './pipeline.processor';

// Entities
import {
  Pipeline,
  PipelineNode,
  PipelineNodeConnection,
  PipelineRun,
  NodeExecution,
  PipelineTemplate,
} from './entities/pipeline.entity';

// Integrations (imported from parent module)
import { IntegrationsModule } from '../integrations/integrations.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Pipeline,
      PipelineNode,
      PipelineNodeConnection,
      PipelineRun,
      NodeExecution,
      PipelineTemplate,
    ]),
    BullModule.registerQueue({
      name: 'pipeline-execution',
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 1, // Pipeline handles its own retries per node
      },
    }),
    ScheduleModule.forRoot(),
    HttpModule.register({
      timeout: 30000,
      maxRedirects: 5,
    }),
    IntegrationsModule,
  ],
  controllers: [
    PipelinesController,
    PipelineRunsController,
    PipelineTemplatesController,
  ],
  providers: [
    // Services
    PipelinesService,
    PipelineRunnerService,
    PipelineStateManager,
    PipelineSchedulerService,
    PipelineTemplatesService,

    // Executors
    PipelineNodeExecutor,

    // Processors
    PipelineProcessor,
  ],
  exports: [
    PipelinesService,
    PipelineRunnerService,
    PipelineTemplatesService,
  ],
})
export class PipelinesModule {}
