import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Tenant } from '../../../../database/entities/tenant.entity';
import { GA4Connection } from './ga4-connection.entity';

export enum GA4FunnelStepType {
  PAGE_VIEW = 'page_view',
  EVENT = 'event',
  CUSTOM = 'custom',
}

/**
 * GA4 Funnel Entity
 * Represents a conversion funnel for tracking user progression
 */
@Entity('ga4_funnels')
@Index(['tenantId', 'connectionId'])
@Index(['connectionId', 'active'])
export class GA4Funnel {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  @Index()
  tenantId: string;

  @ManyToOne(() => Tenant, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenantId' })
  tenant: Tenant;

  @Column({ type: 'uuid' })
  @Index()
  connectionId: string;

  @ManyToOne(() => GA4Connection, connection => connection.funnels, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'connectionId' })
  connection: GA4Connection;

  // Funnel Details
  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  // Funnel Steps
  @Column({ type: 'jsonb' })
  steps: Array<{
    order: number;
    name: string;
    type: GA4FunnelStepType;
    condition: {
      pagePattern?: string;
      eventName?: string;
      parameters?: Record<string, any>;
    };
    required: boolean;
  }>;

  // Funnel Configuration
  @Column({ type: 'boolean', default: false })
  openFunnel: boolean; // Users can enter at any step

  @Column({ type: 'integer', default: 30 })
  completionWindowDays: number; // Days to complete funnel

  @Column({ type: 'jsonb', nullable: true })
  filters: Array<{
    fieldName: string;
    operator: 'equals' | 'contains' | 'starts_with' | 'ends_with' | 'regex';
    value: any;
  }>;

  // Funnel Data (cached)
  @Column({ type: 'jsonb', nullable: true })
  cachedData: {
    totalUsers: number;
    completedUsers: number;
    conversionRate: number;
    stepData: Array<{
      stepIndex: number;
      stepName: string;
      users: number;
      dropoffRate: number;
      conversionRate: number;
      averageTimeToNext: number; // seconds
    }>;
    lastCalculatedAt: Date;
  };

  @Column({ type: 'timestamp', nullable: true })
  lastAnalyzedAt: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any>;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  /**
   * Get total number of steps in the funnel
   */
  getTotalSteps(): number {
    return this.steps?.length || 0;
  }

  /**
   * Get required steps only
   */
  getRequiredSteps(): Array<any> {
    return this.steps?.filter(step => step.required) || [];
  }

  /**
   * Check if funnel needs re-analysis
   */
  needsAnalysis(): boolean {
    if (!this.lastAnalyzedAt) {
      return true;
    }
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    return this.lastAnalyzedAt < oneHourAgo;
  }

  /**
   * Update cached data
   */
  updateCachedData(data: any): void {
    this.cachedData = {
      ...data,
      lastCalculatedAt: new Date(),
    };
    this.lastAnalyzedAt = new Date();
  }
}
