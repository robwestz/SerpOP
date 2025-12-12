/**
 * @fileoverview Pipeline State Manager
 * 
 * Manages execution state for pipelines including:
 * - Checkpoint creation for pause/resume
 * - State persistence in Redis for fast access
 * - Context management for node communication
 * - Recovery from failures
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface PipelineContext {
  runId: string;
  tenantId: string;
  variables: Record<string, any>;
  secrets: Record<string, string>;
  nodeOutputs: Map<string, any>;
  logs: Array<{ timestamp: Date; level: string; message: string }>;
}

export interface Checkpoint {
  runId: string;
  timestamp: Date;
  completedNodes: string[];
  pendingNodes: string[];
  nodeOutputs: Record<string, any>;
  variables: Record<string, any>;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═════════════════════════════════════════════════════════════════════════════

@Injectable()
export class PipelineStateManager {
  private readonly logger = new Logger(PipelineStateManager.name);
  private readonly redis: Redis;
  private readonly contexts = new Map<string, PipelineContextImpl>();
  private readonly stateKeyPrefix = 'pipeline:state:';
  private readonly checkpointKeyPrefix = 'pipeline:checkpoint:';
  private readonly stateTtl = 60 * 60 * 24; // 24 hours

  constructor(private readonly configService: ConfigService) {
    this.redis = new Redis({
      host: this.configService.get('REDIS_HOST', 'localhost'),
      port: this.configService.get('REDIS_PORT', 6379),
      password: this.configService.get('REDIS_PASSWORD', ''),
      db: this.configService.get('REDIS_QUEUE_DB', 3),
    });
  }

  /**
   * Create a new execution context
   */
  createContext(
    runId: string,
    inputData: Record<string, any>,
    tenantId?: string,
  ): PipelineContextImpl {
    const context = new PipelineContextImpl(runId, inputData, tenantId);
    this.contexts.set(runId, context);
    return context;
  }

  /**
   * Get existing context
   */
  getContext(runId: string): PipelineContextImpl | undefined {
    return this.contexts.get(runId);
  }

  /**
   * Restore context from checkpoint
   */
  async restoreContext(runId: string): Promise<PipelineContextImpl | null> {
    const checkpoint = await this.loadCheckpoint(runId);
    if (!checkpoint) {
      return null;
    }

    const context = new PipelineContextImpl(runId, {});
    context.variables = checkpoint.variables;

    for (const [nodeId, output] of Object.entries(checkpoint.nodeOutputs)) {
      context.setNodeOutput(nodeId, output);
    }

    this.contexts.set(runId, context);
    return context;
  }

  /**
   * Save checkpoint for pause/resume
   */
  async saveCheckpoint(runId: string): Promise<void> {
    const context = this.contexts.get(runId);
    if (!context) {
      this.logger.warn(`No context found for run ${runId}`);
      return;
    }

    const checkpoint: Checkpoint = {
      runId,
      timestamp: new Date(),
      completedNodes: [], // Would be tracked by runner
      pendingNodes: [],
      nodeOutputs: context.getOutputs(),
      variables: context.variables,
    };

    await this.redis.setex(
      `${this.checkpointKeyPrefix}${runId}`,
      this.stateTtl,
      JSON.stringify(checkpoint)
    );

    this.logger.debug(`Saved checkpoint for run ${runId}`);
  }

  /**
   * Load checkpoint
   */
  async loadCheckpoint(runId: string): Promise<Checkpoint | null> {
    const data = await this.redis.get(`${this.checkpointKeyPrefix}${runId}`);
    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  /**
   * Delete checkpoint
   */
  async deleteCheckpoint(runId: string): Promise<void> {
    await this.redis.del(`${this.checkpointKeyPrefix}${runId}`);
  }

  /**
   * Cleanup context
   */
  async cleanupContext(runId: string): Promise<void> {
    this.contexts.delete(runId);
    await this.deleteCheckpoint(runId);
    await this.redis.del(`${this.stateKeyPrefix}${runId}`);
  }

  /**
   * Save intermediate state
   */
  async saveState(runId: string, state: Record<string, any>): Promise<void> {
    await this.redis.setex(
      `${this.stateKeyPrefix}${runId}`,
      this.stateTtl,
      JSON.stringify(state)
    );
  }

  /**
   * Load intermediate state
   */
  async loadState(runId: string): Promise<Record<string, any> | null> {
    const data = await this.redis.get(`${this.stateKeyPrefix}${runId}`);
    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  /**
   * Store node output in Redis for cross-node access
   */
  async storeNodeOutput(
    runId: string,
    nodeId: string,
    output: any,
  ): Promise<void> {
    const key = `${this.stateKeyPrefix}${runId}:node:${nodeId}`;
    await this.redis.setex(key, this.stateTtl, JSON.stringify(output));
  }

  /**
   * Retrieve node output from Redis
   */
  async retrieveNodeOutput(
    runId: string,
    nodeId: string,
  ): Promise<any | null> {
    const key = `${this.stateKeyPrefix}${runId}:node:${nodeId}`;
    const data = await this.redis.get(key);

    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }

  /**
   * Get all active runs (for monitoring)
   */
  async getActiveRuns(): Promise<string[]> {
    const keys = await this.redis.keys(`${this.stateKeyPrefix}*`);
    return keys.map(k => k.replace(this.stateKeyPrefix, '').split(':')[0]);
  }

  /**
   * Cleanup expired states (called periodically)
   */
  async cleanupExpiredStates(): Promise<number> {
    // Redis handles TTL automatically, but we can clean up orphaned contexts
    let cleaned = 0;

    for (const [runId, context] of this.contexts) {
      const lastActivity = context.logs[context.logs.length - 1]?.timestamp;
      if (lastActivity && Date.now() - lastActivity.getTime() > this.stateTtl * 1000) {
        this.contexts.delete(runId);
        cleaned++;
      }
    }

    return cleaned;
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// CONTEXT IMPLEMENTATION
// ═══════════════════════════════════════════════════════════════════════════

class PipelineContextImpl implements PipelineContext {
  public readonly runId: string;
  public readonly tenantId: string;
  public variables: Record<string, any>;
  public secrets: Record<string, string>;
  public readonly nodeOutputs: Map<string, any>;
  public readonly logs: Array<{ timestamp: Date; level: string; message: string }>;

  constructor(
    runId: string,
    inputData: Record<string, any>,
    tenantId?: string,
  ) {
    this.runId = runId;
    this.tenantId = tenantId || '';
    this.variables = { ...inputData };
    this.secrets = {};
    this.nodeOutputs = new Map();
    this.logs = [];
  }

  /**
   * Get output from a specific node
   */
  getNodeOutput(nodeId: string): any {
    return this.nodeOutputs.get(nodeId);
  }

  /**
   * Set output for a node
   */
  setNodeOutput(nodeId: string, output: any): void {
    this.nodeOutputs.set(nodeId, output);
  }

  /**
   * Get all outputs as object
   */
  getOutputs(): Record<string, any> {
    const outputs: Record<string, any> = {};
    for (const [nodeId, output] of this.nodeOutputs) {
      outputs[nodeId] = output;
    }
    return outputs;
  }

  /**
   * Log message
   */
  log(message: string, level: 'info' | 'warn' | 'error' = 'info'): void {
    this.logs.push({
      timestamp: new Date(),
      level,
      message,
    });
  }

  /**
   * Set variable
   */
  setVariable(key: string, value: any): void {
    this.variables[key] = value;
  }

  /**
   * Get variable
   */
  getVariable(key: string): any {
    return this.variables[key];
  }

  /**
   * Set secret (for sensitive data)
   */
  setSecret(key: string, value: string): void {
    this.secrets[key] = value;
  }

  /**
   * Get secret
   */
  getSecret(key: string): string | undefined {
    return this.secrets[key];
  }
}
