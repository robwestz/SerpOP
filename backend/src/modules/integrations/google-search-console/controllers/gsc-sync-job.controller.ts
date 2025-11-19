import {
  Controller,
  Get,
  Param,
  UseGuards,
  Logger,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GSCConnectionService } from '../services/gsc-connection.service';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import { GSCSyncJobResponseDto } from '../dto/gsc-sync-job.dto';

/**
 * GSC Sync Job Controller
 * Endpoints for sync job management
 */
@ApiTags('GSC Sync Jobs')
@ApiBearerAuth()
@Controller('integrations/gsc/sync-jobs')
export class GSCSyncJobController {
  private readonly logger = new Logger(GSCSyncJobController.name);

  constructor(private readonly connectionService: GSCConnectionService) {}

  /**
   * Get sync job by ID
   * GET /integrations/gsc/sync-jobs/:id
   */
  @Get(':id')
  @ApiOperation({ summary: 'Get sync job details' })
  @ApiResponse({
    status: 200,
    description: 'Sync job details',
    type: GSCSyncJobResponseDto,
  })
  async getSyncJob(
    @Param('id') jobId: string,
    @CurrentTenant('id') tenantId: string,
  ): Promise<GSCSyncJobResponseDto> {
    this.logger.log(`Getting sync job: ${jobId}`);
    return this.connectionService.getSyncJob(jobId, tenantId);
  }
}
