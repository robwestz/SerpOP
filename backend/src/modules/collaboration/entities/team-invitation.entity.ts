import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  BeforeInsert,
} from 'typeorm';
import { Team } from './team.entity';
import { User } from '../../../database/entities/user.entity';
import { TeamRole } from './team-member.entity';
import * as crypto from 'crypto';

export enum InvitationStatus {
  PENDING = 'pending',
  ACCEPTED = 'accepted',
  DECLINED = 'declined',
  EXPIRED = 'expired',
  REVOKED = 'revoked',
}

/**
 * Team Invitation Entity
 * Represents an invitation to join a team
 */
@Entity('team_invitations')
export class TeamInvitation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'team_id', type: 'uuid' })
  teamId: string;

  @Column({ length: 255 })
  email: string;

  @Column({
    type: 'enum',
    enum: TeamRole,
    default: TeamRole.MEMBER,
  })
  role: TeamRole;

  @Column({
    type: 'enum',
    enum: InvitationStatus,
    default: InvitationStatus.PENDING,
  })
  status: InvitationStatus;

  @Column({ length: 64, unique: true })
  token: string;

  @Column({ name: 'invited_by', type: 'uuid' })
  invitedBy: string;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ type: 'jsonb', default: [] })
  permissions: Array<{
    category: string;
    action: string;
    enabled: boolean;
  }>;

  @Column({ name: 'expires_at', type: 'timestamp' })
  expiresAt: Date;

  @Column({ name: 'accepted_at', type: 'timestamp', nullable: true })
  acceptedAt: Date;

  @Column({ name: 'declined_at', type: 'timestamp', nullable: true })
  declinedAt: Date;

  @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
  revokedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Team, (team) => team.invitations)
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'invited_by' })
  inviter: User;

  /**
   * Generate secure token before insert
   */
  @BeforeInsert()
  generateToken() {
    if (!this.token) {
      this.token = crypto.randomBytes(32).toString('hex');
    }
  }

  /**
   * Check if invitation is expired
   */
  get isExpired(): boolean {
    return new Date() > this.expiresAt;
  }

  /**
   * Check if invitation is valid (pending and not expired)
   */
  get isValid(): boolean {
    return this.status === InvitationStatus.PENDING && !this.isExpired;
  }
}
