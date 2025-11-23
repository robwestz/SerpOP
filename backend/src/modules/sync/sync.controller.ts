import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { SyncService } from './sync.service';
import { SyncConfigDto } from './dto/sync-config.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * Sync Controller
 * Manages data synchronization operations with external sources
 */
@ApiTags('sync')
@Controller('projects/:projectId/sync')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  /**
   * Start a sync operation
   */
  @Post('start')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Start data synchronization' })
  @ApiResponse({
    status: 200,
    description: 'Sync operation started successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid sync configuration' })
  async startSync(
    @Param('projectId') projectId: string,
    @Body() config: SyncConfigDto,
  ) {
    return this.syncService.startSync(config);
  }

  /**
   * Get sync status
   */
  @Get('status/:id')
  @ApiOperation({ summary: 'Get sync operation status' })
  @ApiResponse({ status: 200, description: 'Sync status retrieved' })
  @ApiResponse({ status: 404, description: 'Sync job not found' })
  async getSyncStatus(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ) {
    return this.syncService.getSyncStatus(id);
  }
}
