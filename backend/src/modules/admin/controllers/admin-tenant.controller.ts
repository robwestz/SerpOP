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
import { AdminTenantManagementService } from '../services/admin-tenant-management.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../../common/guards/admin.guard';
import {
  TenantFilterDto,
  CreateTenantDto,
  UpdateTenantDto,
  UpdateTenantPlanDto,
  UpdateTenantLimitsDto,
  SuspendTenantDto,
} from '../dto/tenant-management.dto';
import { Request } from 'express';

/**
 * Admin Tenant Controller
 * Manages tenant administration endpoints
 */
@ApiTags('Admin - Tenants')
@Controller('admin/tenants')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminTenantController {
  constructor(
    private readonly adminTenantService: AdminTenantManagementService,
  ) {}

  /**
   * Get paginated list of tenants
   */
  @Get()
  @ApiOperation({ summary: 'Get all tenants with filtering' })
  @ApiResponse({ status: 200, description: 'Tenants retrieved successfully' })
  async getTenants(@Query() filters: TenantFilterDto) {
    return this.adminTenantService.getTenants(filters);
  }

  /**
   * Get tenant statistics
   */
  @Get('stats')
  @ApiOperation({ summary: 'Get tenant statistics' })
  @ApiResponse({ status: 200, description: 'Tenant stats retrieved' })
  async getTenantStats() {
    return this.adminTenantService.getTenantStats();
  }

  /**
   * Get tenant by ID
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get tenant by ID' })
  @ApiResponse({ status: 200, description: 'Tenant retrieved' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async getTenant(@Param('id') id: string) {
    return this.adminTenantService.getTenant(id);
  }

  /**
   * Create new tenant
   */
  @Post()
  @ApiOperation({ summary: 'Create new tenant' })
  @ApiResponse({ status: 201, description: 'Tenant created successfully' })
  @ApiResponse({ status: 409, description: 'Tenant already exists' })
  async createTenant(@Body() data: CreateTenantDto, @Req() req: Request) {
    const adminUser = req.user as any;
    return this.adminTenantService.createTenant(data, adminUser.id);
  }

  /**
   * Update tenant
   */
  @Put(':id')
  @ApiOperation({ summary: 'Update tenant' })
  @ApiResponse({ status: 200, description: 'Tenant updated successfully' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async updateTenant(
    @Param('id') id: string,
    @Body() data: UpdateTenantDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminTenantService.updateTenant(id, data, adminUser.id);
  }

  /**
   * Update tenant plan
   */
  @Post(':id/plan')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update tenant subscription plan' })
  @ApiResponse({ status: 200, description: 'Tenant plan updated' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async updateTenantPlan(
    @Param('id') id: string,
    @Body() data: UpdateTenantPlanDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminTenantService.updateTenantPlan(id, data, adminUser.id);
  }

  /**
   * Update tenant limits
   */
  @Put(':id/limits')
  @ApiOperation({ summary: 'Update tenant limits' })
  @ApiResponse({ status: 200, description: 'Tenant limits updated' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async updateTenantLimits(
    @Param('id') id: string,
    @Body() limits: UpdateTenantLimitsDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminTenantService.updateTenantLimits(id, limits, adminUser.id);
  }

  /**
   * Suspend tenant
   */
  @Post(':id/suspend')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Suspend tenant' })
  @ApiResponse({ status: 200, description: 'Tenant suspended' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async suspendTenant(
    @Param('id') id: string,
    @Body() data: SuspendTenantDto,
    @Req() req: Request,
  ) {
    const adminUser = req.user as any;
    return this.adminTenantService.suspendTenant(id, data.reason, adminUser.id);
  }

  /**
   * Activate tenant
   */
  @Post(':id/activate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Activate tenant' })
  @ApiResponse({ status: 200, description: 'Tenant activated' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async activateTenant(@Param('id') id: string, @Req() req: Request) {
    const adminUser = req.user as any;
    return this.adminTenantService.activateTenant(id, adminUser.id);
  }

  /**
   * Delete tenant
   */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete tenant (soft delete)' })
  @ApiResponse({ status: 204, description: 'Tenant deleted' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async deleteTenant(@Param('id') id: string, @Req() req: Request) {
    const adminUser = req.user as any;
    await this.adminTenantService.deleteTenant(id, adminUser.id);
  }

  /**
   * Get tenant usage
   */
  @Get(':id/usage')
  @ApiOperation({ summary: 'Get tenant usage statistics' })
  @ApiResponse({ status: 200, description: 'Tenant usage retrieved' })
  @ApiResponse({ status: 404, description: 'Tenant not found' })
  async getTenantUsage(@Param('id') id: string) {
    return this.adminTenantService.getTenantUsage(id);
  }
}
