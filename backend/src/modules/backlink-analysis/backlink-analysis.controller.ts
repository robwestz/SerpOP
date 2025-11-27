import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { BacklinkQualityAnalyzerService } from './backlink-quality-analyzer.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { UserRole } from '../../database/entities/user-tenant.entity';
import { CurrentTenant } from '../../common/decorators/current-tenant.decorator';
import { AnalyzeBacklinkDto, AnalyzeBacklinkBatchDto } from './dto/analyze-backlink.dto';

/**
 * Backlink Analysis Controller
 * Provides backlink quality analysis and toxic link detection
 */
@ApiTags('backlink-analysis')
@Controller('projects/:projectId/backlink-analysis')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class BacklinkAnalysisController {
  constructor(private readonly analyzer: BacklinkQualityAnalyzerService) {}

  /**
   * Analyze single backlink
   */
  @Post('analyze')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Analyze backlink quality',
    description: 'Analyze quality and toxicity of a single backlink',
  })
  @ApiResponse({ status: 200, description: 'Backlink analyzed' })
  async analyzeBacklink(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: AnalyzeBacklinkDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.analyzeBacklink(projectId, tenantId, {
      sourceUrl: dto.sourceUrl,
      targetUrl: dto.targetUrl,
      anchorText: dto.anchorText,
      linkType: dto.linkType,
      discoveryDate: dto.discoveryDate,
    });
  }

  /**
   * Analyze multiple backlinks in batch
   */
  @Post('analyze-batch')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Batch analyze backlinks',
    description: 'Analyze multiple backlinks at once',
  })
  @ApiResponse({ status: 200, description: 'Backlinks analyzed' })
  async analyzeBatch(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() dto: AnalyzeBacklinkBatchDto,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.analyzeBatch(projectId, tenantId, dto.backlinks);
  }

  /**
   * Get backlink profile summary
   */
  @Get('profile')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get backlink profile',
    description: 'Get comprehensive backlink profile with quality distribution',
  })
  @ApiResponse({ status: 200, description: 'Profile retrieved' })
  async getProfile(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.getBacklinkProfile(projectId, tenantId);
  }

  /**
   * Analyze anchor text distribution
   */
  @Get('anchor-text-analysis')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Analyze anchor text',
    description: 'Analyze anchor text distribution and detect over-optimization',
  })
  @ApiResponse({ status: 200, description: 'Anchor text analyzed' })
  async analyzeAnchorText(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.analyzeAnchorText(projectId, tenantId);
  }

  /**
   * Analyze link velocity
   */
  @Get('velocity-analysis')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Analyze link velocity',
    description: 'Analyze link acquisition velocity and detect anomalies',
  })
  @ApiResponse({ status: 200, description: 'Velocity analyzed' })
  async analyzeLinkVelocity(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.analyzeLinkVelocity(projectId, tenantId);
  }

  /**
   * Generate disavow recommendations
   */
  @Get('disavow-recommendations')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get disavow recommendations',
    description: 'Generate Google disavow file for toxic links',
  })
  @ApiResponse({ status: 200, description: 'Recommendations generated' })
  async getDisavowRecommendations(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.generateDisavowRecommendations(projectId, tenantId);
  }

  /**
   * Get toxic backlinks
   */
  @Get('toxic')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get toxic backlinks',
    description: 'Get all backlinks flagged as toxic',
  })
  @ApiResponse({ status: 200, description: 'Toxic backlinks retrieved' })
  async getToxicBacklinks(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.getToxicBacklinks(projectId, tenantId);
  }

  /**
   * Get high-quality backlinks
   */
  @Get('high-quality')
  @Roles(UserRole.OWNER, UserRole.ADMIN, UserRole.MEMBER, UserRole.VIEWER)
  @ApiOperation({
    summary: 'Get high-quality backlinks',
    description: 'Get top high-quality backlinks',
  })
  @ApiResponse({ status: 200, description: 'High-quality backlinks retrieved' })
  async getHighQualityBacklinks(
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @CurrentTenant() tenantId: string,
  ) {
    return this.analyzer.getHighQualityBacklinks(projectId, tenantId);
  }
}
