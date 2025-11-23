import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminUserManagementService } from '../services/admin-user-management.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../../common/guards/admin.guard';
import {
  UserFilterDto,
  CreateUserDto,
  UpdateUserDto,
  SuspendUserDto,
  ResetPasswordDto,
  BulkUserOperationDto,
  UserActivityFilterDto,
} from '../dto/user-management.dto';
import { Request } from 'express';

/**
 * Admin User Controller
 * Manages user administration endpoints
 */
@ApiTags('Admin - Users')
@Controller('admin/users')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminUserController {
  constructor(
    private readonly adminUserService: AdminUserManagementService,
  ) {}

  /**
   * Get paginated list of users
   */
  @Get()
  @ApiOperation({ summary: 'Get all users with filtering' })
  @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
  async getUsers(@Query() filters: UserFilterDto) {
    return this.adminUserService.getUsers(filters);
  }

  /**
   * Get user statistics
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get user statistics' })
  @ApiResponse({ status: 200, description: 'User stats retrieved' })
  async getUserStats() {
    return this.adminUserService.getUserStats();
  }

  /**
   * Get user by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({ status: 200, description: 'User retrieved' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUser(@Param('id') id: string) {
    return this.adminUserService.getUser(id);
  }

  /**
   * Create new user
   */
  @Post()
  @ApiOperation({ summary: 'Create new user' })
  @ApiResponse({ status: 201, description: 'User created successfully' })
  @ApiResponse({ status: 409, description: 'User already exists' })
  async createUser(@Body() data: CreateUserDto, @Req() req: Request) {
    const adminUser = req.user as any;
    return this.adminUserService.createUser(data, adminUser.id);
  }

  /**
   * Update user
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update user' })
  @ApiResponse({ status: 200, description: 'User updated successfully' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateUser(
    @Param('id') id: string,
    @Body() data: UpdateUserDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminUserService.updateUser(id, data, adminUser.id);
  }

  /**
   * Suspend user
   */
  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend user' })
  @ApiResponse({ status: 200, description: 'User suspended' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async suspendUser(
    @Param('id') id: string,
    @Body() data: SuspendUserDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminUserService.suspendUser(id, data.reason, adminUser.id);
  }

  /**
   * Activate user
   */
  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate user' })
  @ApiResponse({ status: 200, description: 'User activated' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async activateUser(@Param('id') id: string, @Req() req: Request) {
    const adminUser = req.user as any;
    return this.adminUserService.activateUser(id, adminUser.id);
  }

  /**
   * Delete user
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user (soft delete)' })
  @ApiResponse({ status: 204, description: 'User deleted' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async deleteUser(@Param('id') id: string, @Req() req: Request) {
    const adminUser = req.user as any;
    await this.adminUserService.deleteUser(id, adminUser.id);
  }

  /**
   * Reset user password
   */
  @Post(':id/reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset user password' })
  @ApiResponse({ status: 200, description: 'Password reset' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async resetPassword(
    @Param('id') id: string,
    @Body() data: ResetPasswordDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminUserService.resetUserPassword(id, data.sendEmail, adminUser.id);
  }

  /**
   * Get user activity
   */
  @Get(':id/activity')
  @ApiOperation({ summary: 'Get user activity logs' })
  @ApiResponse({ status: 200, description: 'Activity logs retrieved' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserActivity(
    @Param('id') id: string,
    @Query() filters: UserActivityFilterDto,
  ) {
    return this.adminUserService.getUserActivity(id, filters);
  }

  /**
   * Impersonate user
   */
  @Post(':id/impersonate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate impersonation token' })
  @ApiResponse({ status: 200, description: 'Impersonation token generated' })
  @ApiResponse({ status: 404, description: 'User not found' })
  @ApiResponse({ status: 400, description: 'Cannot impersonate inactive user' })
  async impersonateUser(@Param('id') id: string, @Req() req: Request) {
    const adminUser = req.user as any;
    return this.adminUserService.impersonateUser(id, adminUser.id);
  }

  /**
   * Bulk user operations
   */
  @Post('bulk')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Perform bulk operations on users' })
  @ApiResponse({ status: 200, description: 'Bulk operation completed' })
  async bulkOperation(@Body() data: BulkUserOperationDto, @Req() req: Request) {
    const adminUser = req.user as any;
    return this.adminUserService.bulkUserOperation(data, adminUser.id);
  }
}
