import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuditLogService } from '../services/audit-log.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../../common/guards/admin.guard';
import { AuditLogFilterDto } from '../dto/audit-log.dto';

/**
 * Admin Audit Controller
 * Manages audit log endpoints
 */
@ApiTags('Admin - Audit Logs')
@Controller('admin/audit-logs')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminAuditController {
  constructor(
    private readonly auditLogService: AuditLogService,
  ) {}

  /**
   * Get audit logs with filtering
   */
  @Get()
  @ApiOperation({ summary: 'Get audit logs' })
  @ApiResponse({ status: 200, description: 'Audit logs retrieved successfully' })
  async getAuditLogs(@Query() filters: AuditLogFilterDto) {
    return this.auditLogService.getAuditLogs(filters);
  }

  /**
   * Get audit log by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get audit log by ID' })
  @ApiResponse({ status: 200, description: 'Audit log retrieved' })
  @ApiResponse({ status: 404, description: 'Audit log not found' })
  async getAuditLog(@Param('id') id: string) {
    return this.auditLogService.getAuditLog(id);
  }

  /**
   * Get audit logs by user
   */
  @Get('user/:userId')
  @ApiOperation({ summary: 'Get audit logs for a specific user' })
  @ApiResponse({ status: 200, description: 'User audit logs retrieved' })
  async getLogsByUser(
    @Param('userId') userId: string,
    @Query('limit') limit?: number,
  ) {
    return this.auditLogService.getLogsByUser(userId, { limit });
  }

  /**
   * Get audit logs by tenant
   */
  @Get('tenant/:tenantId')
  @ApiOperation({ summary: 'Get audit logs for a specific tenant' })
  @ApiResponse({ status: 200, description: 'Tenant audit logs retrieved' })
  async getLogsByTenant(
    @Param('tenantId') tenantId: string,
    @Query('limit') limit?: number,
  ) {
    return this.auditLogService.getLogsByTenant(tenantId, limit);
  }

  /**
   * Get audit statistics
   */
  @Get('stats/summary')
  @ApiOperation({ summary: 'Get audit log statistics' })
  @ApiResponse({ status: 200, description: 'Audit stats retrieved' })
  async getAuditStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const filters = startDate && endDate ? {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
    } : undefined;

    return this.auditLogService.getAuditStats(filters);
  }
}
