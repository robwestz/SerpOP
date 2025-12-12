/**
 * @fileoverview Pipeline Entities
 * 
 * Database entities for the pipeline orchestration system.
 */

import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';

// ═══════════════════════════════════════════════════════════════════════════
// ENUMS
// ═══════════════════════════════════════════════════════════════════════════

export enum NodeType {
  // Triggers
  TRIGGER_MANUAL = 'TRIGGER_MANUAL',
  TRIGGER_SCHEDULE = 'TRIGGER_SCHEDULE',
  TRIGGER_WEBHOOK = 'TRIGGER_WEBHOOK',

  // AI/ML Actions
  ACTION_CONTENT_GENERATE = 'ACTION_CONTENT_GENERATE',
  ACTION_CONTENT_REWRITE = 'ACTION_CONTENT_REWRITE',
  ACTION_ANALYZE_ENTITIES = 'ACTION_ANALYZE_ENTITIES',
  ACTION_GAP_ANALYSIS = 'ACTION_GAP_ANALYSIS',
  ACTION_GENERATE_PATCH = 'ACTION_GENERATE_PATCH',
  ACTION_CLUSTER_KEYWORDS = 'ACTION_CLUSTER_KEYWORDS',
  ACTION_CLASSIFY_INTENT = 'ACTION_CLASSIFY_INTENT',

  // SEO Actions
  ACTION_SERP_CHECK = 'ACTION_SERP_CHECK',
  ACTION_RANK_TRACK = 'ACTION_RANK_TRACK',
  ACTION_BACKLINK_CHECK = 'ACTION_BACKLINK_CHECK',
  ACTION_ANALYZE_PUBLISHER = 'ACTION_ANALYZE_PUBLISHER',

  // Integration Actions
  ACTION_HTTP_REQUEST = 'ACTION_HTTP_REQUEST',
  ACTION_WEBHOOK_CALL = 'ACTION_WEBHOOK_CALL',

  // Transforms
  TRANSFORM_MAP = 'TRANSFORM_MAP',
  TRANSFORM_FILTER = 'TRANSFORM_FILTER',
  TRANSFORM_AGGREGATE = 'TRANSFORM_AGGREGATE',
  TRANSFORM_MERGE = 'TRANSFORM_MERGE',
  TRANSFORM_SPLIT = 'TRANSFORM_SPLIT',
  TRANSFORM_TEMPLATE = 'TRANSFORM_TEMPLATE',

  // Conditions
  CONDITION_IF = 'CONDITION_IF',
  CONDITION_SWITCH = 'CONDITION_SWITCH',
  CONDITION_LOOP = 'CONDITION_LOOP',

  // Outputs
  OUTPUT_RESULT = 'OUTPUT_RESULT',
  OUTPUT_NOTIFY = 'OUTPUT_NOTIFY',
  OUTPUT_STORE = 'OUTPUT_STORE',
}

export enum PipelineRunStatus {
  PENDING = 'PENDING',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

export enum NodeExecutionStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
  CANCELLED = 'CANCELLED',
}

// ═══════════════════════════════════════════════════════════════════════════
// PIPELINE
// ═══════════════════════════════════════════════════════════════════════════

@Entity('pipelines')
@Index(['tenantId', 'isActive'])
@Index(['tenantId', 'name'])
export class Pipeline {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  createdBy: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isTemplate: boolean;

  @Column({ type: 'jsonb', default: {} })
  config: {
    maxConcurrentRuns?: number;
    defaultTimeout?: number;
    retryPolicy?: {
      maxRetries: number;
      backoffMultiplier: number;
    };
    notifications?: {
      onSuccess?: string[];
      onFailure?: string[];
    };
  };

  @Column({ type: 'jsonb', nullable: true })
  schedule?: {
    enabled: boolean;
    cron: string;
    timezone: string;
    nextRun?: Date;
  };

  @Column({ type: 'jsonb', default: {} })
  variables: Record<string, any>;

  @OneToMany(() => PipelineNode, (node) => node.pipeline, { cascade: true })
  nodes: PipelineNode[];

  @OneToMany(() => PipelineRun, (run) => run.pipeline)
  runs: PipelineRun[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// PIPELINE NODE
// ═══════════════════════════════════════════════════════════════════════════

@Entity('pipeline_nodes')
@Index(['pipelineId'])
export class PipelineNode {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  pipelineId: string;

  @ManyToOne(() => Pipeline, (pipeline) => pipeline.nodes, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'pipelineId' })
  pipeline: Pipeline;

  @Column()
  name: string;

  @Column({
    type: 'enum',
    enum: NodeType,
  })
  type: NodeType;

  @Column({ type: 'jsonb', default: {} })
  config: Record<string, any>;

  @Column({ type: 'jsonb', default: {} })
  position: {
    x: number;
    y: number;
  };

  @OneToMany(() => PipelineNodeConnection, (conn) => conn.sourceNode, { cascade: true })
  connections: PipelineNodeConnection[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// PIPELINE NODE CONNECTION
// ═══════════════════════════════════════════════════════════════════════════

@Entity('pipeline_node_connections')
@Index(['sourceNodeId'])
@Index(['targetNodeId'])
export class PipelineNodeConnection {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  sourceNodeId: string;

  @ManyToOne(() => PipelineNode, (node) => node.connections, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sourceNodeId' })
  sourceNode: PipelineNode;

  @Column('uuid')
  targetNodeId: string;

  @Column({ nullable: true })
  sourceHandle?: string;

  @Column({ nullable: true })
  targetHandle?: string;

  @Column({ default: 'output' })
  type: 'input' | 'output';

  @Column({ type: 'jsonb', nullable: true })
  condition?: {
    field: string;
    operator: string;
    value: any;
  };

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// PIPELINE RUN
// ═══════════════════════════════════════════════════════════════════════════

@Entity('pipeline_runs')
@Index(['tenantId', 'createdAt'])
@Index(['pipelineId', 'status'])
export class PipelineRun {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  tenantId: string;

  @Column('uuid')
  @Index()
  pipelineId: string;

  @ManyToOne(() => Pipeline, (pipeline) => pipeline.runs)
  @JoinColumn({ name: 'pipelineId' })
  pipeline: Pipeline;

  @Column('uuid')
  userId: string;

  @Column({ nullable: true })
  jobId?: string;

  @Column({
    type: 'enum',
    enum: PipelineRunStatus,
    default: PipelineRunStatus.PENDING,
  })
  status: PipelineRunStatus;

  @Column({ type: 'jsonb', default: {} })
  inputData: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  outputData?: Record<string, any>;

  @Column({ type: 'jsonb', default: {} })
  config: {
    dryRun?: boolean;
    startFromNode?: string;
    webhookUrl?: string;
  };

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @OneToMany(() => NodeExecution, (exec) => exec.run, { cascade: true })
  executions: NodeExecution[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// NODE EXECUTION
// ═══════════════════════════════════════════════════════════════════════════

@Entity('node_executions')
@Index(['runId', 'order'])
@Index(['nodeId'])
export class NodeExecution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  @Index()
  runId: string;

  @ManyToOne(() => PipelineRun, (run) => run.executions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'runId' })
  run: PipelineRun;

  @Column('uuid')
  nodeId: string;

  @Column({ type: 'int' })
  order: number;

  @Column({
    type: 'enum',
    enum: NodeExecutionStatus,
    default: NodeExecutionStatus.PENDING,
  })
  status: NodeExecutionStatus;

  @Column({ type: 'jsonb', nullable: true })
  input?: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  output?: Record<string, any>;

  @Column({ type: 'text', nullable: true })
  error?: string;

  @Column({ type: 'int', default: 0 })
  retries: number;

  @Column({ type: 'int', nullable: true })
  duration?: number;

  @Column({ type: 'timestamp', nullable: true })
  startedAt?: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt?: Date;

  @CreateDateColumn()
  createdAt: Date;
}

// ═══════════════════════════════════════════════════════════════════════════
// PIPELINE TEMPLATE (for sharing/marketplace)
// ═══════════════════════════════════════════════════════════════════════════

@Entity('pipeline_templates')
@Index(['category'])
@Index(['isPublic'])
export class PipelineTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid', { nullable: true })
  tenantId?: string;

  @Column()
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ nullable: true })
  category?: string;

  @Column({ type: 'text', array: true, default: [] })
  tags: string[];

  @Column({ default: false })
  isPublic: boolean;

  @Column({ default: false })
  isFeatured: boolean;

  @Column({ type: 'int', default: 0 })
  usageCount: number;

  @Column({ type: 'jsonb' })
  definition: {
    nodes: Array<{
      id: string;
      name: string;
      type: NodeType;
      config: Record<string, any>;
      position: { x: number; y: number };
    }>;
    connections: Array<{
      sourceNodeId: string;
      targetNodeId: string;
      sourceHandle?: string;
      targetHandle?: string;
    }>;
    variables: Record<string, any>;
  };

  @Column({ type: 'jsonb', nullable: true })
  preview?: {
    thumbnail?: string;
    screenshots?: string[];
  };

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
