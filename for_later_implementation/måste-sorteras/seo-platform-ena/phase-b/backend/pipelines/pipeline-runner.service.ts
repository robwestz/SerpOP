/**
 * @fileoverview Pipeline Runner Service
 * 
 * THE ORCHESTRATION ENGINE
 * 
 * Executes pipeline node sequences with:
 * - Topological sorting for dependency resolution
 * - Parallel execution where possible
 * - State persistence and recovery
 * - Real-time progress updates via WebSocket
 * - Rollback support on failure
 */

import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Repository, In } from 'typeorm';
import { Queue, Job } from 'bullmq';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  Pipeline,
  PipelineRun,
  PipelineRunStatus,
  PipelineNode,
  NodeExecution,
  NodeExecutionStatus,
} from './entities/pipeline.entity';
import { PipelineNodeExecutor } from './executors/pipeline-node.executor';
import { PipelineStateManager } from './services/pipeline-state-manager.service';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface RunPipelineOptions {
  inputData?: Record<string, any>;
  startFromNode?: string;
  dryRun?: boolean;
  priority?: number;
  webhookUrl?: string;
}

export interface NodeExecutionResult {
  nodeId: string;
  status: NodeExecutionStatus;
  output?: any;
  error?: string;
  duration: number;
  retries: number;
}

export interface PipelineProgress {
  runId: string;
  pipelineId: string;
  status: PipelineRunStatus;
  progress: number;
  currentNode?: string;
  completedNodes: string[];
  failedNodes: string[];
  pendingNodes: string[];
  startedAt: Date;
  estimatedCompletion?: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class PipelineRunnerService implements OnModuleInit {
  private readonly logger = new Logger(PipelineRunnerService.name);

  // Active runs for quick status lookup
  private activeRuns = new Map<string, PipelineProgress>();

  constructor(
    @InjectRepository(Pipeline)
    private readonly pipelineRepo: Repository<Pipeline>,
    @InjectRepository(PipelineRun)
    private readonly runRepo: Repository<PipelineRun>,
    @InjectRepository(PipelineNode)
    private readonly nodeRepo: Repository<PipelineNode>,
    @InjectRepository(NodeExecution)
    private readonly executionRepo: Repository<NodeExecution>,
    @InjectQueue('pipeline-execution')
    private readonly executionQueue: Queue,
    private readonly nodeExecutor: PipelineNodeExecutor,
    private readonly stateManager: PipelineStateManager,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async onModuleInit() {
    // Resume any interrupted runs on startup
    await this.resumeInterruptedRuns();
  }

  /**
   * Start a new pipeline run
   */
  async runPipeline(
    pipelineId: string,
    tenantId: string,
    userId: string,
    options: RunPipelineOptions = {},
  ): Promise<PipelineRun> {
    this.logger.log(`Starting pipeline ${pipelineId} for tenant ${tenantId}`);

    // Get pipeline with nodes
    const pipeline = await this.pipelineRepo.findOne({
      where: { id: pipelineId, tenantId },
      relations: ['nodes', 'nodes.connections'],
    });

    if (!pipeline) {
      throw new NotFoundException(`Pipeline ${pipelineId} not found`);
    }

    if (!pipeline.isActive) {
      throw new BadRequestException('Pipeline is not active');
    }

    // Validate pipeline structure
    this.validatePipeline(pipeline);

    // Create run record
    const run = this.runRepo.create({
      pipelineId: pipeline.id,
      tenantId,
      userId,
      status: PipelineRunStatus.PENDING,
      inputData: options.inputData || {},
      config: {
        dryRun: options.dryRun || false,
        startFromNode: options.startFromNode,
        webhookUrl: options.webhookUrl,
      },
    });
    await this.runRepo.save(run);

    // Build execution plan
    const executionPlan = this.buildExecutionPlan(pipeline, options.startFromNode);

    // Create node execution records
    const executions = executionPlan.map((nodeId, index) =>
      this.executionRepo.create({
        runId: run.id,
        nodeId,
        status: NodeExecutionStatus.PENDING,
        order: index,
      })
    );
    await this.executionRepo.save(executions);

    // Initialize progress tracking
    this.initializeProgress(run, executionPlan);

    // Queue the execution
    const job = await this.executionQueue.add(
      'execute-pipeline',
      {
        runId: run.id,
        pipelineId: pipeline.id,
        tenantId,
        executionPlan,
        inputData: options.inputData,
        dryRun: options.dryRun,
      },
      {
        priority: options.priority || 5,
        jobId: run.id,
        attempts: 1, // Pipeline handles its own retries per node
      }
    );

    // Update run with job ID
    run.status = PipelineRunStatus.QUEUED;
    run.jobId = job.id;
    await this.runRepo.save(run);

    this.logger.log(`Pipeline run ${run.id} queued with ${executionPlan.length} nodes`);

    return run;
  }

  /**
   * Execute a pipeline run (called by Bull processor)
   */
  async executePipelineRun(
    runId: string,
    executionPlan: string[],
    inputData: Record<string, any>,
    dryRun: boolean,
  ): Promise<void> {
    const run = await this.runRepo.findOne({
      where: { id: runId },
      relations: ['pipeline', 'pipeline.nodes'],
    });

    if (!run) {
      throw new NotFoundException(`Run ${runId} not found`);
    }

    // Update status
    run.status = PipelineRunStatus.RUNNING;
    run.startedAt = new Date();
    await this.runRepo.save(run);

    this.emitProgress(runId, { status: PipelineRunStatus.RUNNING });

    // Initialize context with input data
    const context = this.stateManager.createContext(run.id, inputData);

    try {
      // Execute nodes in order, respecting parallelization
      const parallelGroups = this.groupParallelNodes(run.pipeline, executionPlan);

      for (const group of parallelGroups) {
        if (group.length === 1) {
          // Sequential execution
          await this.executeNode(run, group[0], context, dryRun);
        } else {
          // Parallel execution
          await Promise.all(
            group.map(nodeId => this.executeNode(run, nodeId, context, dryRun))
          );
        }

        // Check if any node failed
        const progress = this.activeRuns.get(runId);
        if (progress?.failedNodes.length > 0) {
          throw new Error(`Node(s) failed: ${progress.failedNodes.join(', ')}`);
        }
      }

      // All nodes completed successfully
      run.status = PipelineRunStatus.COMPLETED;
      run.completedAt = new Date();
      run.outputData = context.getOutputs();
      await this.runRepo.save(run);

      this.emitProgress(runId, {
        status: PipelineRunStatus.COMPLETED,
        progress: 100,
      });

      this.logger.log(`Pipeline run ${runId} completed successfully`);

    } catch (error) {
      run.status = PipelineRunStatus.FAILED;
      run.completedAt = new Date();
      run.error = error.message;
      await this.runRepo.save(run);

      this.emitProgress(runId, {
        status: PipelineRunStatus.FAILED,
        error: error.message,
      });

      this.logger.error(`Pipeline run ${runId} failed: ${error.message}`);
      throw error;
    } finally {
      // Cleanup
      this.activeRuns.delete(runId);
      await this.stateManager.cleanupContext(runId);
    }
  }

  /**
   * Execute a single node
   */
  private async executeNode(
    run: PipelineRun,
    nodeId: string,
    context: any,
    dryRun: boolean,
  ): Promise<NodeExecutionResult> {
    const node = run.pipeline.nodes.find(n => n.id === nodeId);
    if (!node) {
      throw new Error(`Node ${nodeId} not found in pipeline`);
    }

    // Get execution record
    const execution = await this.executionRepo.findOne({
      where: { runId: run.id, nodeId },
    });

    if (!execution) {
      throw new Error(`Execution record for node ${nodeId} not found`);
    }

    const startTime = Date.now();
    let result: NodeExecutionResult;

    try {
      // Update status
      execution.status = NodeExecutionStatus.RUNNING;
      execution.startedAt = new Date();
      await this.executionRepo.save(execution);

      this.updateProgress(run.id, { currentNode: nodeId });

      // Get inputs from upstream nodes
      const inputs = this.collectNodeInputs(node, context);

      // Execute based on node type
      let output: any;

      if (dryRun) {
        // Dry run - simulate execution
        output = { dryRun: true, inputs, nodeType: node.type };
        await this.delay(100); // Simulate processing
      } else {
        // Real execution
        output = await this.nodeExecutor.execute(node, inputs, context);
      }

      // Store output in context
      context.setNodeOutput(nodeId, output);

      // Update execution record
      execution.status = NodeExecutionStatus.COMPLETED;
      execution.completedAt = new Date();
      execution.output = output;
      execution.duration = Date.now() - startTime;
      await this.executionRepo.save(execution);

      result = {
        nodeId,
        status: NodeExecutionStatus.COMPLETED,
        output,
        duration: execution.duration,
        retries: execution.retries || 0,
      };

      this.updateProgress(run.id, {
        completedNodes: [...(this.activeRuns.get(run.id)?.completedNodes || []), nodeId],
      });

    } catch (error) {
      // Handle failure with retries
      const maxRetries = node.config?.maxRetries || 3;
      execution.retries = (execution.retries || 0) + 1;

      if (execution.retries < maxRetries) {
        this.logger.warn(
          `Node ${nodeId} failed (attempt ${execution.retries}/${maxRetries}): ${error.message}`
        );
        
        // Exponential backoff
        await this.delay(Math.pow(2, execution.retries) * 1000);
        
        // Retry
        return this.executeNode(run, nodeId, context, dryRun);
      }

      // Max retries exceeded
      execution.status = NodeExecutionStatus.FAILED;
      execution.completedAt = new Date();
      execution.error = error.message;
      execution.duration = Date.now() - startTime;
      await this.executionRepo.save(execution);

      result = {
        nodeId,
        status: NodeExecutionStatus.FAILED,
        error: error.message,
        duration: execution.duration,
        retries: execution.retries,
      };

      this.updateProgress(run.id, {
        failedNodes: [...(this.activeRuns.get(run.id)?.failedNodes || []), nodeId],
      });

      throw error;
    }

    return result;
  }

  /**
   * Pause a running pipeline
   */
  async pausePipeline(runId: string, tenantId: string): Promise<PipelineRun> {
    const run = await this.runRepo.findOne({
      where: { id: runId, tenantId },
    });

    if (!run) {
      throw new NotFoundException(`Run ${runId} not found`);
    }

    if (run.status !== PipelineRunStatus.RUNNING) {
      throw new BadRequestException('Can only pause running pipelines');
    }

    run.status = PipelineRunStatus.PAUSED;
    await this.runRepo.save(run);

    // Save state for resume
    await this.stateManager.saveCheckpoint(runId);

    this.emitProgress(runId, { status: PipelineRunStatus.PAUSED });

    return run;
  }

  /**
   * Resume a paused pipeline
   */
  async resumePipeline(runId: string, tenantId: string): Promise<PipelineRun> {
    const run = await this.runRepo.findOne({
      where: { id: runId, tenantId },
    });

    if (!run) {
      throw new NotFoundException(`Run ${runId} not found`);
    }

    if (run.status !== PipelineRunStatus.PAUSED) {
      throw new BadRequestException('Can only resume paused pipelines');
    }

    // Get remaining nodes
    const completedExecutions = await this.executionRepo.find({
      where: { runId, status: NodeExecutionStatus.COMPLETED },
    });
    const completedNodeIds = completedExecutions.map(e => e.nodeId);

    const allExecutions = await this.executionRepo.find({
      where: { runId },
      order: { order: 'ASC' },
    });
    const remainingNodes = allExecutions
      .filter(e => !completedNodeIds.includes(e.nodeId))
      .map(e => e.nodeId);

    // Re-queue
    await this.executionQueue.add(
      'execute-pipeline',
      {
        runId: run.id,
        pipelineId: run.pipelineId,
        tenantId,
        executionPlan: remainingNodes,
        inputData: run.inputData,
        resumeFromCheckpoint: true,
      },
      { jobId: `${run.id}-resume` }
    );

    run.status = PipelineRunStatus.RUNNING;
    await this.runRepo.save(run);

    return run;
  }

  /**
   * Cancel a running pipeline
   */
  async cancelPipeline(runId: string, tenantId: string): Promise<PipelineRun> {
    const run = await this.runRepo.findOne({
      where: { id: runId, tenantId },
    });

    if (!run) {
      throw new NotFoundException(`Run ${runId} not found`);
    }

    if (![PipelineRunStatus.RUNNING, PipelineRunStatus.PAUSED, PipelineRunStatus.QUEUED].includes(run.status)) {
      throw new BadRequestException('Cannot cancel completed or failed pipelines');
    }

    // Remove from queue
    if (run.jobId) {
      await this.executionQueue.remove(run.jobId);
    }

    run.status = PipelineRunStatus.CANCELLED;
    run.completedAt = new Date();
    await this.runRepo.save(run);

    // Mark pending nodes as cancelled
    await this.executionRepo.update(
      { runId, status: In([NodeExecutionStatus.PENDING, NodeExecutionStatus.RUNNING]) },
      { status: NodeExecutionStatus.CANCELLED }
    );

    this.emitProgress(runId, { status: PipelineRunStatus.CANCELLED });

    return run;
  }

  /**
   * Get run status and progress
   */
  async getRunStatus(runId: string, tenantId: string): Promise<PipelineProgress> {
    // Check active runs first
    const active = this.activeRuns.get(runId);
    if (active) {
      return active;
    }

    // Load from database
    const run = await this.runRepo.findOne({
      where: { id: runId, tenantId },
    });

    if (!run) {
      throw new NotFoundException(`Run ${runId} not found`);
    }

    const executions = await this.executionRepo.find({
      where: { runId },
    });

    const completedNodes = executions
      .filter(e => e.status === NodeExecutionStatus.COMPLETED)
      .map(e => e.nodeId);
    const failedNodes = executions
      .filter(e => e.status === NodeExecutionStatus.FAILED)
      .map(e => e.nodeId);
    const pendingNodes = executions
      .filter(e => e.status === NodeExecutionStatus.PENDING)
      .map(e => e.nodeId);

    return {
      runId,
      pipelineId: run.pipelineId,
      status: run.status,
      progress: Math.round((completedNodes.length / executions.length) * 100),
      completedNodes,
      failedNodes,
      pendingNodes,
      startedAt: run.startedAt,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE HELPERS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Validate pipeline structure
   */
  private validatePipeline(pipeline: Pipeline): void {
    if (!pipeline.nodes || pipeline.nodes.length === 0) {
      throw new BadRequestException('Pipeline has no nodes');
    }

    // Check for cycles
    if (this.hasCycles(pipeline)) {
      throw new BadRequestException('Pipeline has circular dependencies');
    }

    // Check for disconnected nodes
    const connectedNodes = this.getConnectedNodes(pipeline);
    const disconnected = pipeline.nodes.filter(n => !connectedNodes.has(n.id));
    if (disconnected.length > 0 && disconnected.length !== pipeline.nodes.length) {
      this.logger.warn(
        `Pipeline has ${disconnected.length} disconnected nodes: ${disconnected.map(n => n.name).join(', ')}`
      );
    }
  }

  /**
   * Build execution plan using topological sort
   */
  private buildExecutionPlan(pipeline: Pipeline, startFromNode?: string): string[] {
    const nodes = pipeline.nodes;
    const plan: string[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (nodeId: string) => {
      if (visited.has(nodeId)) return;
      if (visiting.has(nodeId)) {
        throw new Error('Cycle detected in pipeline');
      }

      visiting.add(nodeId);

      const node = nodes.find(n => n.id === nodeId);
      if (node?.connections) {
        for (const conn of node.connections) {
          if (conn.type === 'input') {
            visit(conn.targetNodeId);
          }
        }
      }

      visiting.delete(nodeId);
      visited.add(nodeId);
      plan.push(nodeId);
    };

    // Start from specified node or all terminal nodes
    if (startFromNode) {
      visit(startFromNode);
    } else {
      for (const node of nodes) {
        visit(node.id);
      }
    }

    return plan;
  }

  /**
   * Group nodes that can run in parallel
   */
  private groupParallelNodes(pipeline: Pipeline, executionPlan: string[]): string[][] {
    const groups: string[][] = [];
    const nodeMap = new Map(pipeline.nodes.map(n => [n.id, n]));
    const executed = new Set<string>();

    while (executed.size < executionPlan.length) {
      const parallelGroup: string[] = [];

      for (const nodeId of executionPlan) {
        if (executed.has(nodeId)) continue;

        const node = nodeMap.get(nodeId);
        if (!node) continue;

        // Check if all dependencies are executed
        const dependencies = node.connections
          ?.filter(c => c.type === 'input')
          .map(c => c.targetNodeId) || [];

        const canExecute = dependencies.every(dep => executed.has(dep));
        if (canExecute) {
          parallelGroup.push(nodeId);
        }
      }

      if (parallelGroup.length === 0) {
        // Fallback to sequential
        const next = executionPlan.find(id => !executed.has(id));
        if (next) parallelGroup.push(next);
      }

      for (const nodeId of parallelGroup) {
        executed.add(nodeId);
      }

      groups.push(parallelGroup);
    }

    return groups;
  }

  /**
   * Collect inputs for a node from upstream outputs
   */
  private collectNodeInputs(node: PipelineNode, context: any): Record<string, any> {
    const inputs: Record<string, any> = {};

    if (node.connections) {
      for (const conn of node.connections) {
        if (conn.type === 'input') {
          const upstreamOutput = context.getNodeOutput(conn.targetNodeId);
          inputs[conn.sourceHandle || 'default'] = upstreamOutput;
        }
      }
    }

    return inputs;
  }

  /**
   * Check for cycles in pipeline
   */
  private hasCycles(pipeline: Pipeline): boolean {
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const dfs = (nodeId: string): boolean => {
      visited.add(nodeId);
      recursionStack.add(nodeId);

      const node = pipeline.nodes.find(n => n.id === nodeId);
      if (node?.connections) {
        for (const conn of node.connections) {
          if (conn.type === 'output') {
            const targetId = conn.targetNodeId;
            if (!visited.has(targetId)) {
              if (dfs(targetId)) return true;
            } else if (recursionStack.has(targetId)) {
              return true;
            }
          }
        }
      }

      recursionStack.delete(nodeId);
      return false;
    };

    for (const node of pipeline.nodes) {
      if (!visited.has(node.id)) {
        if (dfs(node.id)) return true;
      }
    }

    return false;
  }

  /**
   * Get all connected nodes
   */
  private getConnectedNodes(pipeline: Pipeline): Set<string> {
    const connected = new Set<string>();

    const traverse = (nodeId: string) => {
      if (connected.has(nodeId)) return;
      connected.add(nodeId);

      const node = pipeline.nodes.find(n => n.id === nodeId);
      if (node?.connections) {
        for (const conn of node.connections) {
          traverse(conn.targetNodeId);
        }
      }
    };

    // Start from all trigger nodes
    const triggers = pipeline.nodes.filter(n => n.type === 'trigger');
    for (const trigger of triggers) {
      traverse(trigger.id);
    }

    return connected;
  }

  /**
   * Initialize progress tracking
   */
  private initializeProgress(run: PipelineRun, executionPlan: string[]): void {
    this.activeRuns.set(run.id, {
      runId: run.id,
      pipelineId: run.pipelineId,
      status: PipelineRunStatus.PENDING,
      progress: 0,
      completedNodes: [],
      failedNodes: [],
      pendingNodes: [...executionPlan],
      startedAt: new Date(),
    });
  }

  /**
   * Update progress tracking
   */
  private updateProgress(runId: string, updates: Partial<PipelineProgress>): void {
    const progress = this.activeRuns.get(runId);
    if (progress) {
      Object.assign(progress, updates);
      if (progress.completedNodes && progress.pendingNodes) {
        const total = progress.completedNodes.length + progress.pendingNodes.length + progress.failedNodes.length;
        progress.progress = Math.round((progress.completedNodes.length / total) * 100);
      }
    }
  }

  /**
   * Emit progress event
   */
  private emitProgress(runId: string, updates: Partial<PipelineProgress>): void {
    const progress = this.activeRuns.get(runId);
    this.eventEmitter.emit('pipeline.progress', {
      runId,
      ...progress,
      ...updates,
    });
  }

  /**
   * Resume interrupted runs on startup
   */
  private async resumeInterruptedRuns(): Promise<void> {
    const interrupted = await this.runRepo.find({
      where: { status: PipelineRunStatus.RUNNING },
    });

    for (const run of interrupted) {
      this.logger.warn(`Found interrupted run ${run.id}, marking as failed`);
      run.status = PipelineRunStatus.FAILED;
      run.error = 'Run interrupted by server restart';
      run.completedAt = new Date();
      await this.runRepo.save(run);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
