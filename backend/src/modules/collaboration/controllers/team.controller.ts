import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { TeamService } from '../services/team.service';
import {
  CreateTeamDto,
  UpdateTeamDto,
  UpdateMemberRoleDto,
  UpdateMemberPermissionsDto,
  RemoveMemberDto,
  BulkMemberOperationDto,
} from '../dto/team.dto';

/**
 * Team Controller
 * Handles team management endpoints
 */
@Controller('api/v1/teams')
@UseGuards(JwtAuthGuard)
export class TeamController {
  constructor(private readonly teamService: TeamService) {}

  /**
   * GET /api/v1/teams
   * Get all teams for tenant
   */
  @Get()
  async getTeams(@Request() req) {
    return this.teamService.getTeams(req.user.tenantId);
  }

  /**
   * GET /api/v1/teams/:id
   * Get team by ID
   */
  @Get(':id')
  async getTeam(@Param('id') id: string) {
    return this.teamService.getTeam(id);
  }

  /**
   * POST /api/v1/teams
   * Create new team
   */
  @Post()
  async createTeam(@Request() req, @Body() dto: CreateTeamDto) {
    return this.teamService.createTeam(req.user.tenantId, req.user.id, dto);
  }

  /**
   * PATCH /api/v1/teams/:id
   * Update team
   */
  @Patch(':id')
  async updateTeam(@Param('id') id: string, @Request() req, @Body() dto: UpdateTeamDto) {
    return this.teamService.updateTeam(id, req.user.id, dto);
  }

  /**
   * DELETE /api/v1/teams/:id
   * Delete team
   */
  @Delete(':id')
  async deleteTeam(@Param('id') id: string, @Request() req) {
    await this.teamService.deleteTeam(id, req.user.id);
    return { message: 'Team deleted successfully' };
  }

  /**
   * GET /api/v1/teams/:id/members
   * Get team members
   */
  @Get(':id/members')
  async getMembers(@Param('id') id: string, @Query() filters: any) {
    return this.teamService.getMembers(id, filters);
  }

  /**
   * GET /api/v1/teams/:id/members/:memberId
   * Get single team member
   */
  @Get(':id/members/:memberId')
  async getMember(@Param('id') id: string, @Param('memberId') memberId: string) {
    return this.teamService.getMember(id, memberId);
  }

  /**
   * PATCH /api/v1/teams/:id/members/:memberId/role
   * Update member role
   */
  @Patch(':id/members/:memberId/role')
  async updateMemberRole(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Request() req,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.teamService.updateMemberRole(id, memberId, req.user.id, dto);
  }

  /**
   * PATCH /api/v1/teams/:id/members/:memberId/permissions
   * Update member permissions
   */
  @Patch(':id/members/:memberId/permissions')
  async updateMemberPermissions(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Request() req,
    @Body() dto: UpdateMemberPermissionsDto,
  ) {
    return this.teamService.updateMemberPermissions(id, memberId, req.user.id, dto);
  }

  /**
   * DELETE /api/v1/teams/:id/members/:memberId
   * Remove member from team
   */
  @Delete(':id/members/:memberId')
  async removeMember(
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Request() req,
    @Body() dto: RemoveMemberDto,
  ) {
    await this.teamService.removeMember(id, memberId, req.user.id, dto);
    return { message: 'Member removed successfully' };
  }

  /**
   * POST /api/v1/teams/:id/members/bulk
   * Bulk member operations
   */
  @Post(':id/members/bulk')
  async bulkMemberOperations(
    @Param('id') id: string,
    @Request() req,
    @Body() dto: BulkMemberOperationDto,
  ) {
    return this.teamService.bulkMemberOperations(id, req.user.id, dto);
  }

  /**
   * GET /api/v1/teams/:id/members/search
   * Search team members
   */
  @Get(':id/members/search')
  async searchMembers(@Param('id') id: string, @Query('q') query: string) {
    return this.teamService.searchMembers(id, query);
  }

  /**
   * GET /api/v1/teams/:id/stats
   * Get team statistics
   */
  @Get(':id/stats')
  async getTeamStats(@Param('id') id: string) {
    return this.teamService.getTeamStats(id);
  }
}
