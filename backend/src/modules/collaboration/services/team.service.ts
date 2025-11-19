import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Not, IsNull } from 'typeorm';
import { Team } from '../entities/team.entity';
import { TeamMember, TeamRole, MemberStatus } from '../entities/team-member.entity';
import { User } from '../../../database/entities/user.entity';
import { CreateTeamDto, UpdateTeamDto, UpdateMemberRoleDto, UpdateMemberPermissionsDto, RemoveMemberDto, BulkMemberOperationDto } from '../dto/team.dto';
import { ActivityService } from './activity.service';
import { ActivityType, ActivitySeverity } from '../entities/activity.entity';

/**
 * Team Service
 * Handles team management operations including members, roles, and permissions
 */
@Injectable()
export class TeamService {
  constructor(
    @InjectRepository(Team)
    private readonly teamRepository: Repository<Team>,
    @InjectRepository(TeamMember)
    private readonly memberRepository: Repository<TeamMember>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly activityService: ActivityService,
  ) {}

  /**
   * Create a new team
   */
  async createTeam(tenantId: string, userId: string, dto: CreateTeamDto): Promise<Team> {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Create team
    const team = this.teamRepository.create({
      tenantId,
      name: dto.name,
      description: dto.description,
      avatar: dto.avatar,
      settings: dto.settings || {
        allowInvitations: true,
        requireApproval: false,
        maxMembers: 100,
        defaultRole: TeamRole.MEMBER,
      },
    });

    const savedTeam = await this.teamRepository.save(team);

    // Add creator as owner
    const member = this.memberRepository.create({
      teamId: savedTeam.id,
      userId,
      role: TeamRole.OWNER,
      status: MemberStatus.ACTIVE,
      isOnline: true,
      lastActiveAt: new Date(),
    });

    await this.memberRepository.save(member);

    // Log activity
    await this.activityService.logActivity({
      teamId: savedTeam.id,
      userId,
      type: ActivityType.PROJECT_CREATED,
      title: 'Team created',
      description: `${user.fullName} created team "${savedTeam.name}"`,
      severity: ActivitySeverity.INFO,
      resourceType: null,
      resourceId: savedTeam.id,
      resourceName: savedTeam.name,
    });

    return savedTeam;
  }

  /**
   * Get team by ID
   */
  async getTeam(teamId: string): Promise<Team> {
    const team = await this.teamRepository.findOne({
      where: { id: teamId, deletedAt: IsNull() },
      relations: ['members', 'members.user'],
    });

    if (!team) {
      throw new NotFoundException('Team not found');
    }

    return team;
  }

  /**
   * Get all teams for a tenant
   */
  async getTeams(tenantId: string): Promise<Team[]> {
    return this.teamRepository.find({
      where: { tenantId, deletedAt: IsNull() },
      relations: ['members'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Update team
   */
  async updateTeam(teamId: string, userId: string, dto: UpdateTeamDto): Promise<Team> {
    const team = await this.getTeam(teamId);
    await this.checkPermission(teamId, userId, 'team', 'manage');

    Object.assign(team, dto);
    const updated = await this.teamRepository.save(team);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.PROJECT_UPDATED,
      title: 'Team updated',
      description: `${user.fullName} updated team settings`,
      severity: ActivitySeverity.INFO,
      resourceType: null,
      resourceId: teamId,
      resourceName: team.name,
    });

    return updated;
  }

  /**
   * Delete team (soft delete)
   */
  async deleteTeam(teamId: string, userId: string): Promise<void> {
    const team = await this.getTeam(teamId);
    await this.checkPermission(teamId, userId, 'team', 'manage');

    // Only owner can delete
    const member = await this.memberRepository.findOne({
      where: { teamId, userId, role: TeamRole.OWNER },
    });

    if (!member) {
      throw new ForbiddenException('Only team owner can delete the team');
    }

    team.deletedAt = new Date();
    await this.teamRepository.save(team);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.PROJECT_DELETED,
      title: 'Team deleted',
      description: `${user.fullName} deleted team "${team.name}"`,
      severity: ActivitySeverity.HIGH,
      resourceType: null,
      resourceId: teamId,
      resourceName: team.name,
    });
  }

  /**
   * Get team members with filtering and pagination
   */
  async getMembers(
    teamId: string,
    filters?: {
      search?: string;
      roles?: TeamRole[];
      status?: MemberStatus[];
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
    },
  ): Promise<{ members: TeamMember[]; total: number; page: number; limit: number; hasMore: boolean }> {
    const page = filters?.page || 1;
    const limit = filters?.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.memberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.teamId = :teamId', { teamId })
      .andWhere('member.deletedAt IS NULL');

    // Apply filters
    if (filters?.search) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (filters?.roles?.length) {
      queryBuilder.andWhere('member.role IN (:...roles)', { roles: filters.roles });
    }

    if (filters?.status?.length) {
      queryBuilder.andWhere('member.status IN (:...status)', { status: filters.status });
    }

    // Sorting
    const sortBy = filters?.sortBy || 'joinedAt';
    const sortOrder = filters?.sortOrder || 'DESC';
    queryBuilder.orderBy(`member.${sortBy}`, sortOrder);

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const members = await queryBuilder.skip(skip).take(limit).getMany();

    return {
      members,
      total,
      page,
      limit,
      hasMore: skip + members.length < total,
    };
  }

  /**
   * Get single team member
   */
  async getMember(teamId: string, memberId: string): Promise<TeamMember> {
    const member = await this.memberRepository.findOne({
      where: { id: memberId, teamId, deletedAt: IsNull() },
      relations: ['user', 'inviter'],
    });

    if (!member) {
      throw new NotFoundException('Team member not found');
    }

    return member;
  }

  /**
   * Add member to team
   */
  async addMember(teamId: string, userId: string, role: TeamRole, invitedBy: string): Promise<TeamMember> {
    const team = await this.getTeam(teamId);
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if already a member
    const existing = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: IsNull() },
    });

    if (existing) {
      throw new BadRequestException('User is already a member of this team');
    }

    // Check team member limit
    const memberCount = await this.memberRepository.count({
      where: { teamId, deletedAt: IsNull() },
    });

    if (team.settings.maxMembers && memberCount >= team.settings.maxMembers) {
      throw new BadRequestException('Team has reached maximum member limit');
    }

    const member = this.memberRepository.create({
      teamId,
      userId,
      role,
      invitedBy,
      status: MemberStatus.ACTIVE,
      isOnline: true,
      lastActiveAt: new Date(),
    });

    const saved = await this.memberRepository.save(member);

    // Log activity
    const inviter = await this.userRepository.findOne({ where: { id: invitedBy } });
    await this.activityService.logActivity({
      teamId,
      userId: invitedBy,
      type: ActivityType.TEAM_MEMBER_ADDED,
      title: 'Member added',
      description: `${inviter.fullName} added ${user.fullName} to the team`,
      severity: ActivitySeverity.INFO,
      resourceType: null,
      resourceId: userId,
      resourceName: user.fullName,
    });

    return saved;
  }

  /**
   * Update member role
   */
  async updateMemberRole(
    teamId: string,
    memberId: string,
    userId: string,
    dto: UpdateMemberRoleDto,
  ): Promise<TeamMember> {
    const member = await this.getMember(teamId, memberId);
    await this.checkPermission(teamId, userId, 'team', 'manage');

    // Check hierarchy
    const currentUserMember = await this.memberRepository.findOne({
      where: { teamId, userId },
    });

    if (!this.canManageRole(currentUserMember.role, member.role) || !this.canManageRole(currentUserMember.role, dto.role)) {
      throw new ForbiddenException('Insufficient permissions to change role');
    }

    const oldRole = member.role;
    member.role = dto.role;
    const updated = await this.memberRepository.save(member);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    const targetUser = await this.userRepository.findOne({ where: { id: member.userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.TEAM_MEMBER_ROLE_CHANGED,
      title: 'Member role changed',
      description: `${user.fullName} changed ${targetUser.fullName}'s role from ${oldRole} to ${dto.role}`,
      severity: ActivitySeverity.MEDIUM,
      resourceType: null,
      resourceId: member.userId,
      resourceName: targetUser.fullName,
      metadata: { oldRole, newRole: dto.role, reason: dto.reason },
    });

    return updated;
  }

  /**
   * Update member custom permissions
   */
  async updateMemberPermissions(
    teamId: string,
    memberId: string,
    userId: string,
    dto: UpdateMemberPermissionsDto,
  ): Promise<TeamMember> {
    const member = await this.getMember(teamId, memberId);
    await this.checkPermission(teamId, userId, 'team', 'manage');

    member.customPermissions = dto.permissions;
    const updated = await this.memberRepository.save(member);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    const targetUser = await this.userRepository.findOne({ where: { id: member.userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.SETTINGS_UPDATED,
      title: 'Member permissions updated',
      description: `${user.fullName} updated permissions for ${targetUser.fullName}`,
      severity: ActivitySeverity.MEDIUM,
      resourceType: null,
      resourceId: member.userId,
      resourceName: targetUser.fullName,
      metadata: { permissions: dto.permissions, reason: dto.reason },
    });

    return updated;
  }

  /**
   * Remove member from team
   */
  async removeMember(teamId: string, memberId: string, userId: string, dto: RemoveMemberDto): Promise<void> {
    const member = await this.getMember(teamId, memberId);
    await this.checkPermission(teamId, userId, 'team', 'manage');

    // Cannot remove owner without transfer
    if (member.role === TeamRole.OWNER && !dto.transferOwnership) {
      throw new BadRequestException('Cannot remove owner without transferring ownership');
    }

    // Transfer ownership if specified
    if (dto.transferOwnership) {
      const newOwner = await this.memberRepository.findOne({
        where: { teamId, userId: dto.transferOwnership },
      });

      if (!newOwner) {
        throw new NotFoundException('New owner not found');
      }

      newOwner.role = TeamRole.OWNER;
      await this.memberRepository.save(newOwner);
    }

    member.deletedAt = new Date();
    await this.memberRepository.save(member);

    // Log activity
    const user = await this.userRepository.findOne({ where: { id: userId } });
    const targetUser = await this.userRepository.findOne({ where: { id: member.userId } });
    await this.activityService.logActivity({
      teamId,
      userId,
      type: ActivityType.TEAM_MEMBER_REMOVED,
      title: 'Member removed',
      description: `${user.fullName} removed ${targetUser.fullName} from the team`,
      severity: ActivitySeverity.MEDIUM,
      resourceType: null,
      resourceId: member.userId,
      resourceName: targetUser.fullName,
      metadata: { reason: dto.reason },
    });
  }

  /**
   * Bulk member operations
   */
  async bulkMemberOperations(teamId: string, userId: string, dto: BulkMemberOperationDto): Promise<TeamMember[]> {
    await this.checkPermission(teamId, userId, 'team', 'manage');

    const results: TeamMember[] = [];

    for (const operation of dto.operations) {
      for (const memberId of operation.memberIds) {
        try {
          if (operation.type === 'role_change' && operation.data.newRole) {
            const updated = await this.updateMemberRole(teamId, memberId, userId, {
              role: operation.data.newRole,
              reason: dto.reason,
            });
            results.push(updated);
          } else if (operation.type === 'permission_update' && operation.data.permissions) {
            const updated = await this.updateMemberPermissions(teamId, memberId, userId, {
              permissions: operation.data.permissions,
              reason: dto.reason,
            });
            results.push(updated);
          } else if (operation.type === 'remove') {
            await this.removeMember(teamId, memberId, userId, { reason: dto.reason });
          }
        } catch (error) {
          // Continue with other operations even if one fails
          console.error(`Failed to process operation for member ${memberId}:`, error);
        }
      }
    }

    return results;
  }

  /**
   * Search team members
   */
  async searchMembers(teamId: string, query: string): Promise<TeamMember[]> {
    return this.memberRepository
      .createQueryBuilder('member')
      .leftJoinAndSelect('member.user', 'user')
      .where('member.teamId = :teamId', { teamId })
      .andWhere('member.deletedAt IS NULL')
      .andWhere('(user.firstName ILIKE :query OR user.lastName ILIKE :query OR user.email ILIKE :query)', {
        query: `%${query}%`,
      })
      .limit(10)
      .getMany();
  }

  /**
   * Get team statistics
   */
  async getTeamStats(teamId: string): Promise<any> {
    const members = await this.memberRepository.find({
      where: { teamId, deletedAt: IsNull() },
    });

    const membersByRole = {
      [TeamRole.OWNER]: 0,
      [TeamRole.ADMIN]: 0,
      [TeamRole.MEMBER]: 0,
      [TeamRole.VIEWER]: 0,
    };

    members.forEach((member) => {
      membersByRole[member.role]++;
    });

    const activeMembers = members.filter((m) => m.status === MemberStatus.ACTIVE).length;

    return {
      totalMembers: members.length,
      activeMembers,
      membersByRole,
      recentMembers: members.slice(0, 5),
    };
  }

  /**
   * Update member online status
   */
  async updateMemberStatus(teamId: string, userId: string, status: MemberStatus, isOnline: boolean): Promise<void> {
    await this.memberRepository.update(
      { teamId, userId },
      {
        status,
        isOnline,
        lastActiveAt: new Date(),
      },
    );
  }

  /**
   * Check if user has permission
   */
  private async checkPermission(teamId: string, userId: string, category: string, action: string): Promise<void> {
    const member = await this.memberRepository.findOne({
      where: { teamId, userId, deletedAt: IsNull() },
    });

    if (!member) {
      throw new ForbiddenException('User is not a member of this team');
    }

    // Owner and admin have all permissions
    if (member.role === TeamRole.OWNER || member.role === TeamRole.ADMIN) {
      return;
    }

    // Check custom permissions
    const hasPermission = member.customPermissions?.some(
      (p) => p.category === category && p.action === action && p.enabled,
    );

    if (!hasPermission && category === 'team' && action === 'manage') {
      throw new ForbiddenException('Insufficient permissions');
    }
  }

  /**
   * Check if a role can manage another role
   */
  private canManageRole(managerRole: TeamRole, targetRole: TeamRole): boolean {
    const hierarchy = {
      [TeamRole.OWNER]: 0,
      [TeamRole.ADMIN]: 1,
      [TeamRole.MEMBER]: 2,
      [TeamRole.VIEWER]: 3,
    };

    return hierarchy[managerRole] < hierarchy[targetRole];
  }
}
