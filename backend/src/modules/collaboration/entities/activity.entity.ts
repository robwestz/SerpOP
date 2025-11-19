import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Team } from './team.entity';
import { User } from '../../../database/entities/user.entity';

export enum ActivityType {
  // User actions
  USER_LOGIN = 'user.login',
  USER_LOGOUT = 'user.logout',
  USER_CREATED = 'user.created',
  USER_UPDATED = 'user.updated',
  USER_DELETED = 'user.deleted',

  // Team actions
  TEAM_MEMBER_ADDED = 'team.member.added',
  TEAM_MEMBER_REMOVED = 'team.member.removed',
  TEAM_MEMBER_ROLE_CHANGED = 'team.member.role_changed',
  TEAM_INVITATION_SENT = 'team.invitation.sent',
  TEAM_INVITATION_ACCEPTED = 'team.invitation.accepted',
  TEAM_INVITATION_REVOKED = 'team.invitation.revoked',

  // Project actions
  PROJECT_CREATED = 'project.created',
  PROJECT_UPDATED = 'project.updated',
  PROJECT_DELETED = 'project.deleted',
  PROJECT_SHARED = 'project.shared',

  // Keyword actions
  KEYWORD_ADDED = 'keyword.added',
  KEYWORD_REMOVED = 'keyword.removed',
  KEYWORD_UPDATED = 'keyword.updated',
  KEYWORD_BULK_IMPORT = 'keyword.bulk_import',

  // Ranking actions
  RANKING_UPDATED = 'ranking.updated',
  RANKING_ALERT = 'ranking.alert',

  // Report actions
  REPORT_GENERATED = 'report.generated',
  REPORT_EXPORTED = 'report.exported',
  REPORT_SHARED = 'report.shared',

  // Settings actions
  SETTINGS_UPDATED = 'settings.updated',
  INTEGRATION_CONNECTED = 'integration.connected',
  INTEGRATION_DISCONNECTED = 'integration.disconnected',

  // Billing actions
  SUBSCRIPTION_CREATED = 'subscription.created',
  SUBSCRIPTION_UPDATED = 'subscription.updated',
  SUBSCRIPTION_CANCELLED = 'subscription.cancelled',
  PAYMENT_SUCCEEDED = 'payment.succeeded',
  PAYMENT_FAILED = 'payment.failed',

  // Security actions
  PASSWORD_CHANGED = 'security.password_changed',
  TWO_FACTOR_ENABLED = 'security.2fa_enabled',
  TWO_FACTOR_DISABLED = 'security.2fa_disabled',
  API_KEY_CREATED = 'security.api_key_created',
  API_KEY_REVOKED = 'security.api_key_revoked',

  // System actions
  SYSTEM_ERROR = 'system.error',
  SYSTEM_WARNING = 'system.warning',
}

export enum ActivitySeverity {
  INFO = 'info',
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical',
}

export enum ResourceType {
  USER = 'user',
  TEAM = 'team',
  PROJECT = 'project',
  KEYWORD = 'keyword',
  RANKING = 'ranking',
  REPORT = 'report',
  INTEGRATION = 'integration',
  SETTINGS = 'settings',
  BILLING = 'billing',
  API_KEY = 'api_key',
}

/**
 * Activity Entity
 * Logs all team activities for audit and activity feed
 */
@Entity('activities')
@Index(['teamId', 'createdAt'])
@Index(['userId', 'createdAt'])
@Index(['type', 'createdAt'])
export class Activity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'team_id', type: 'uuid' })
  teamId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({
    type: 'enum',
    enum: ActivityType,
  })
  type: ActivityType;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: ActivitySeverity,
    default: ActivitySeverity.INFO,
  })
  severity: ActivitySeverity;

  @Column({
    name: 'resource_type',
    type: 'enum',
    enum: ResourceType,
    nullable: true,
  })
  resourceType: ResourceType;

  @Column({ name: 'resource_id', type: 'uuid', nullable: true })
  resourceId: string;

  @Column({ name: 'resource_name', length: 255, nullable: true })
  resourceName: string;

  @Column({ name: 'ip_address', length: 45, nullable: true })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent: string;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relationships
  @ManyToOne(() => Team, (team) => team.activities)
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
