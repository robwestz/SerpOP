import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { PermissionService } from '../services/permission.service';

/**
 * Permission Controller
 * Handles permission and RBAC endpoints
 */
@Controller('api/v1')
@UseGuards(JwtAuthGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  /**
   * GET /api/v1/permissions
   * Get all available permissions
   */
  @Get('permissions')
  async getAllPermissions() {
    return this.permissionService.getAllPermissions();
  }

  /**
   * GET /api/v1/permissions/check
   * Check if user has specific permission
   */
  @Get('permissions/check')
  async checkPermission(
    @Query('teamId') teamId: string,
    @Request() req,
    @Query('category') category: string,
    @Query('action') action: string,
  ) {
    const hasPermission = await this.permissionService.checkPermission(
      teamId,
      req.user.id,
      category,
      action,
    );
    return { hasPermission };
  }

  /**
   * GET /api/v1/permissions/user/:userId
   * Get user permissions
   */
  @Get('permissions/user/:userId')
  async getUserPermissions(@Query('teamId') teamId: string, @Param('userId') userId: string) {
    return this.permissionService.getUserPermissions(teamId, userId);
  }

  /**
   * GET /api/v1/teams/:teamId/permissions
   * Get all available permissions for team
   */
  @Get('teams/:teamId/permissions')
  async getTeamPermissions() {
    return this.permissionService.getAllPermissions();
  }

  /**
   * GET /api/v1/teams/:teamId/roles
   * Get role definitions
   */
  @Get('teams/:teamId/roles')
  async getRoleDefinitions() {
    return this.permissionService.getAllRoleDefinitions();
  }

  /**
   * GET /api/v1/teams/:teamId/permissions/matrix
   * Get permission matrix
   */
  @Get('teams/:teamId/permissions/matrix')
  async getPermissionMatrix() {
    const matrix = await this.permissionService.getPermissionMatrix();
    const roleDefinitions = await this.permissionService.getAllRoleDefinitions();
    return { matrix, roleDefinitions };
  }

  /**
   * PATCH /api/v1/teams/:teamId/roles/:role/permissions
   * Update role permissions
   */
  @Put('teams/:teamId/roles/:role/permissions')
  async updateRolePermissions(
    @Param('role') role: string,
    @Body() body: { permissions: string[] },
  ) {
    await this.permissionService.updateRolePermissions(role as any, body.permissions);
    return { message: 'Role permissions updated' };
  }

  /**
   * GET /api/v1/teams/:teamId/members/:memberId/permissions/check
   * Check member permission
   */
  @Get('teams/:teamId/members/:memberId/permissions/check')
  async checkMemberPermission(
    @Param('teamId') teamId: string,
    @Param('memberId') memberId: string,
    @Query('category') category: string,
    @Query('action') action: string,
  ) {
    const hasPermission = await this.permissionService.checkPermission(
      teamId,
      memberId,
      category,
      action,
    );
    return { hasPermission };
  }

  /**
   * GET /api/v1/teams/:teamId/permissions/summary
   * Get permission summary for current user
   */
  @Get('teams/:teamId/permissions/summary')
  async getPermissionSummary(@Param('teamId') teamId: string, @Request() req) {
    return this.permissionService.getPermissionSummary(teamId, req.user.id);
  }
}
