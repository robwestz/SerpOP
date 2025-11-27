import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { AuditService } from './audit.service';
import { CreateAuditDto } from './dto/create-audit.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';

/**
 * Audit Controller
 * Handles technical SEO audits
 */
@Controller('projects/:projectId/audits')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  /**
   * Create and run a new audit
   * POST /projects/:projectId/audits
   */
  @Post()
  create(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() createAuditDto: CreateAuditDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.auditService.create(projectId, tenantId, createAuditDto);
  }

  /**
   * Get all audits for a project
   * GET /projects/:projectId/audits
   */
  @Get()
  findAll(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.auditService.findAll(projectId, tenantId);
  }

  /**
   * Get audit statistics
   * GET /projects/:projectId/audits/statistics
   */
  @Get('statistics')
  getStatistics(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.auditService.getStatistics(projectId, tenantId);
  }

  /**
   * Get a specific audit with issues
   * GET /projects/:projectId/audits/:id
   */
  @Get(':id')
  findOne(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.auditService.findOne(id, projectId, tenantId);
  }
}
