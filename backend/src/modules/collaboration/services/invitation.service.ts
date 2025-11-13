import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull } from 'typeorm';
import { TeamInvitation, InvitationStatus } from '../entities/team-invitation.entity';
import { Team } from '../entities/team.entity';
import { TeamMember, TeamRole } from '../entities/team-member.entity';
import { User } from '../../../database/entities/user.entity';
import { CreateInvitationDto, AcceptInvitationDto, ResendInvitationDto, RevokeInvitationDto } from '../dto/invitation.dto';
import { TeamService } from './team.service';
import { ActivityService } from './activity.service';
import { ActivityType, ActivitySeverity } from '../entities/activity.entity';
import * as nodemailer from 'nodemailer';
import { ConfigService } from '@nestjs/config';

/**
 * Invitation Service
 * Handles team invitations with email notifications
 */
@Injectable()
export class InvitationService {
  private transporter: nodemailer.Transporter;

  constructor(
    @InjectRepository(TeamInvitation)
    private readonly invitationRepository: Repository<TeamInvitation>,
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
    @InjectRepository(TeamMember)
    private readonly memberRepository: Repository<TeamMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly teamService: TeamService,
    private readonly activityService: ActivityService,
    private readonly configService: ConfigService,
  ) {
    this.initializeMailer();
  }

  /**
   * Initialize email transporter
   */
  private initializeMailer() {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('email.host') || 'smtp.gmail.com',
      port: this.configService.get('email.port') || 587,
      secure: false,
      auth: {
        user: this.configService.get('email.user'),
        pass: this.configService.get('email.password'),
      },
    });
  }

  /**
   * Create new invitation
   */
  async createInvitation(teamId: string, userId: string, dto: CreateInvitationDto): Promise<TeamInvitation> {
    const team = await this.teamRepository.findOne({ where: { id: teamId } });
    if (!team) {
      throw new NotFoundException('Team not found');
    }

    // Check if inviter has permission
    const inviter = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: IsNull() },
    });

    if (!inviter || (inviter.role !== TeamRole.OWNER && inviter.role !== TeamRole.ADMIN)) {
      throw new ForbiddenException('Only owners and admins can send invitations');
    }

    // Check if team allows invitations
    if (!team.settings.allowInvitations) {
      throw new BadRequestException('Team does not allow invitations');
    }

    // Check if user is already a member
    const existingMember = await this.memberRepository.findOne({
      where: { teamId, deletedAt: IsNull() },
      relations: ['user'],
    });

    if (existingMember && existingMember.user.email === dto.email) {
      throw new BadRequestException('User is already a member of this team');
    }

    // Check if there's a pending invitation
    const existingInvitation = await this.invitationRepository.findOne({
      where: {
        teamId,
        email: dto.email,
        status: InvitationStatus.PENDING,
      },
    });

    if (existingInvitation && !existingInvitation.isExpired) {
      throw new BadRequestException('A pending invitation already exists for this email');
    }

    // Calculate expiration
    const expiresIn = dto.expiresIn || 168; // Default 7 days (168 hours)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresIn);

    // Create invitation
    const invitation = this.invitationRepository.create({
      teamId,
      email: dto.email,
      role: dto.role,
      invitedBy: userId,
      message: dto.message,
      permissions: dto.permissions || [],
      expiresAt,
    });

    const saved = await this.invitationRepository.save(invitation);

    // Send invitation email
    await this.sendInvitationEmail(saved, team, inviter.userId);

    // Log activity
    const inviterUser = await this.userRepository.findOne({ where: { id: userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.TEAM_INVITATION_SENT,
      title: 'Invitation sent',
      description: `${inviterUser.fullName} sent an invitation to ${dto.email}`,
      severity: ActivitySeverity.INFO,
      resourceType: null,
      resourceId: saved.id,
      resourceName: dto.email,
    });

    return saved;
  }

  /**
   * Get all invitations for a team
   */
  async getInvitations(
    teamId: string,
    filters?: {
      status?: InvitationStatus[];
      roles?: TeamRole[];
    },
  ): Promise<{ invitations: TeamInvitation[]; total: number; pending: number; expired: number }> {
    const queryBuilder = this.invitationRepository
      .createQueryBuilder('invitation')
      .leftJoinAndSelect('invitation.inviter', 'inviter')
      .where('invitation.teamId = :teamId', { teamId });

    if (filters?.status?.length) {
      queryBuilder.andWhere('invitation.status IN (:...status)', { status: filters.status });
    }

    if (filters?.roles?.length) {
      queryBuilder.andWhere('invitation.role IN (:...roles)', { roles: filters.roles });
    }

    const invitations = await queryBuilder.orderBy('invitation.createdAt', 'DESC').getMany();

    const total = invitations.length;
    const pending = invitations.filter((i) => i.status === InvitationStatus.PENDING).length;
    const expired = invitations.filter((i) => i.isExpired).length;

    // Auto-expire expired invitations
    const expiredInvitations = invitations.filter((i) => i.isExpired && i.status === InvitationStatus.PENDING);
    for (const inv of expiredInvitations) {
      inv.status = InvitationStatus.EXPIRED;
      await this.invitationRepository.save(inv);
    }

    return { invitations, total, pending, expired };
  }

  /**
   * Get invitation by token
   */
  async getInvitationByToken(token: string): Promise<TeamInvitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { token },
      relations: ['team', 'inviter'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    // Check if expired
    if (invitation.isExpired && invitation.status === InvitationStatus.PENDING) {
      invitation.status = InvitationStatus.EXPIRED;
      await this.invitationRepository.save(invitation);
    }

    return invitation;
  }

  /**
   * Accept invitation
   */
  async acceptInvitation(dto: AcceptInvitationDto, userId: string): Promise<TeamMember> {
    const invitation = await this.getInvitationByToken(dto.token);

    if (!invitation.isValid) {
      throw new BadRequestException('Invitation is no longer valid');
    }

    // Get user
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Verify email matches
    if (user.email !== invitation.email) {
      throw new BadRequestException('Email does not match invitation');
    }

    // Add user to team
    const member = await this.teamService.addMember(invitation.teamId, userId, invitation.role, invitation.invitedBy);

    // Apply custom permissions if specified
    if (invitation.permissions && invitation.permissions.length > 0) {
      member.customPermissions = invitation.permissions;
      await this.memberRepository.save(member);
    }

    // Update invitation status
    invitation.status = InvitationStatus.ACCEPTED;
    invitation.acceptedAt = new Date();
    await this.invitationRepository.save(invitation);

    // Log activity
    await this.activityService.logActivity({
      teamId: invitation.teamId,
      userId,
      type: ActivityType.TEAM_INVITATION_ACCEPTED,
      title: 'Invitation accepted',
      description: `${user.fullName} accepted the team invitation`,
      severity: ActivitySeverity.INFO,
      resourceType: null,
      resourceId: invitation.id,
      resourceName: user.email,
    });

    return member;
  }

  /**
   * Decline invitation
   */
  async declineInvitation(token: string, userId?: string): Promise<void> {
    const invitation = await this.getInvitationByToken(token);

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Invitation cannot be declined');
    }

    invitation.status = InvitationStatus.DECLINED;
    invitation.declinedAt = new Date();
    await this.invitationRepository.save(invitation);

    // Log activity if user is provided
    if (userId) {
      await this.activityService.logActivity({
        teamId: invitation.teamId,
        userId: invitation.invitedBy,
        type: ActivityType.TEAM_INVITATION_REVOKED,
        title: 'Invitation declined',
        description: `${invitation.email} declined the team invitation`,
        severity: ActivitySeverity.LOW,
        resourceType: null,
        resourceId: invitation.id,
        resourceName: invitation.email,
      });
    }
  }

  /**
   * Resend invitation
   */
  async resendInvitation(teamId: string, invitationId: string, userId: string, dto: ResendInvitationDto): Promise<TeamInvitation> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId, teamId },
      relations: ['team'],
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    if (invitation.status !== InvitationStatus.PENDING) {
      throw new BadRequestException('Only pending invitations can be resent');
    }

    // Check permission
    const member = await this.memberRepository.findOne({
      where: { teamId, userId },
    });

    if (!member || (member.role !== TeamRole.OWNER && member.role !== TeamRole.ADMIN)) {
      throw new ForbiddenException('Only owners and admins can resend invitations');
    }

    // Update expiration
    const expiresIn = dto.expiresIn || 168;
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + expiresIn);
    invitation.expiresAt = expiresAt;

    const updated = await this.invitationRepository.save(invitation);

    // Resend email
    await this.sendInvitationEmail(updated, invitation.team, userId);

    return updated;
  }

  /**
   * Revoke invitation
   */
  async revokeInvitation(teamId: string, invitationId: string, userId: string, dto: RevokeInvitationDto): Promise<void> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId, teamId },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    // Check permission
    const member = await this.memberRepository.findOne({
      where: { teamId, userId },
    });

    if (!member || (member.role !== TeamRole.OWNER && member.role !== TeamRole.ADMIN)) {
      throw new ForbiddenException('Only owners and admins can revoke invitations');
    }

    invitation.status = InvitationStatus.REVOKED;
    invitation.revokedAt = new Date();
    await this.invitationRepository.save(invitation);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.TEAM_INVITATION_REVOKED,
      title: 'Invitation revoked',
      description: `${user.fullName} revoked invitation for ${invitation.email}`,
      severity: ActivitySeverity.INFO,
      resourceType: null,
      resourceId: invitationId,
      resourceName: invitation.email,
      metadata: { reason: dto.reason },
    });
  }

  /**
   * Bulk create invitations
   */
  async bulkCreateInvitations(teamId: string, userId: string, dtos: CreateInvitationDto[]): Promise<TeamInvitation[]> {
    const invitations: TeamInvitation[] = [];

    for (const dto of dtos) {
      try {
        const invitation = await this.createInvitation(teamId, userId, dto);
        invitations.push(invitation);
      } catch (error) {
        console.error(`Failed to create invitation for ${dto.email}:`, error);
      }
    }

    return invitations;
  }

  /**
   * Get invitation link
   */
  async getInvitationLink(invitationId: string): Promise<string> {
    const invitation = await this.invitationRepository.findOne({
      where: { id: invitationId },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    const baseUrl = this.configService.get('app.url') || 'http://localhost:3000';
    return `${baseUrl}/accept-invitation?token=${invitation.token}`;
  }

  /**
   * Validate invitation token
   */
  async validateToken(token: string): Promise<boolean> {
    try {
      const invitation = await this.getInvitationByToken(token);
      return invitation.isValid;
    } catch {
      return false;
    }
  }

  /**
   * Clean up expired invitations
   */
  async cleanupExpiredInvitations(): Promise<number> {
    const expired = await this.invitationRepository.find({
      where: {
        status: InvitationStatus.PENDING,
        expiresAt: LessThan(new Date()),
      },
    });

    for (const invitation of expired) {
      invitation.status = InvitationStatus.EXPIRED;
      await this.invitationRepository.save(invitation);
    }

    return expired.length;
  }

  /**
   * Send invitation email
   */
  private async sendInvitationEmail(invitation: TeamInvitation, team: Team, inviterId: string): Promise<void> {
    const inviter = await this.userRepository.findOne({ where: { id: inviterId } });
    const link = await this.getInvitationLink(invitation.id);

    const mailOptions = {
      from: this.configService.get('email.from') || 'noreply@seo-platform.com',
      to: invitation.email,
      subject: `You've been invited to join ${team.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Team Invitation</h2>
          <p>Hi there!</p>
          <p>${inviter.fullName} has invited you to join the team "<strong>${team.name}</strong>" as a <strong>${invitation.role}</strong>.</p>
          ${invitation.message ? `<p><em>"${invitation.message}"</em></p>` : ''}
          <p>This invitation will expire on ${invitation.expiresAt.toLocaleDateString()}.</p>
          <div style="margin: 30px 0;">
            <a href="${link}" style="background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Accept Invitation
            </a>
          </div>
          <p style="color: #666; font-size: 12px;">
            If you don't want to join this team, you can safely ignore this email.
          </p>
        </div>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
    } catch (error) {
      console.error('Failed to send invitation email:', error);
      // Don't throw error - invitation was created successfully
    }
  }
}
