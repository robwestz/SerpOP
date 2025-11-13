import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum PermissionCategory {
  PROJECTS = 'projects',
  KEYWORDS = 'keywords',
  RANKINGS = 'rankings',
  AUDIT = 'audit',
  BACKLINKS = 'backlinks',
  COMPETITORS = 'competitors',
  REPORTS = 'reports',
  INTEGRATIONS = 'integrations',
  TEAM = 'team',
  BILLING = 'billing',
  SETTINGS = 'settings',
}

export enum PermissionAction {
  VIEW = 'view',
  CREATE = 'create',
  EDIT = 'edit',
  DELETE = 'delete',
  MANAGE = 'manage',
  EXPORT = 'export',
}

/**
 * Permission Entity
 * Defines available permissions in the system
 */
@Entity('permissions')
@Index(['category', 'action'], { unique: true })
export class Permission {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({
    type: 'enum',
    enum: PermissionCategory,
  })
  category: PermissionCategory;

  @Column({
    type: 'enum',
    enum: PermissionAction,
  })
  action: PermissionAction;

  @Column({ type: 'text' })
  description: string;

  @Column({ length: 100, nullable: true })
  resource: string;

  @Column({ default: true })
  enabled: boolean;

  @Column({ type: 'jsonb', default: {} })
  metadata: Record<string, any>;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  /**
   * Get permission key (category:action)
   */
  get key(): string {
    return `${this.category}:${this.action}`;
  }
}
