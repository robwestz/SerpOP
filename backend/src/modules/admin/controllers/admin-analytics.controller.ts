import {
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Header,
  StreamableFile,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AdminAnalyticsService } from '../services/admin-analytics.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../../../common/guards/admin.guard';
import { AnalyticsFilterDto, ExportAnalyticsDto } from '../dto/analytics.dto';
import { Readable } from 'stream';

/**
 * Admin Analytics Controller
 * Provides analytics and reporting endpoints
 */
@ApiTags('Admin - Analytics')
@Controller('admin/analytics')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
export class AdminAnalyticsController {
  constructor(
    private readonly analyticsService: AdminAnalyticsService,
  ) {}

  /**
   * Get platform metrics
   */
  @Get('metrics')
  @ApiOperation({ summary: 'Get platform metrics overview' })
  @ApiResponse({ status: 200, description: 'Metrics retrieved successfully' })
  async getPlatformMetrics(@Query() filters: AnalyticsFilterDto) {
    return this.analyticsService.getPlatformMetrics(filters);
  }

  /**
   * Get user analytics
   */
  @Get('users')
  @ApiOperation({ summary: 'Get user analytics' })
  @ApiResponse({ status: 200, description: 'User analytics retrieved' })
  async getUserAnalytics(@Query() filters: AnalyticsFilterDto) {
    return this.analyticsService.getUserAnalytics(filters);
  }

  /**
   * Get usage analytics
   */
  @Get('usage')
  @ApiOperation({ summary: 'Get usage analytics' })
  @ApiResponse({ status: 200, description: 'Usage analytics retrieved' })
  async getUsageAnalytics(@Query() filters: AnalyticsFilterDto) {
    return this.analyticsService.getUsageAnalytics(filters);
  }

  /**
   * Get geographic distribution
   */
  @Get('geographic')
  @ApiOperation({ summary: 'Get geographic distribution of users and tenants' })
  @ApiResponse({ status: 200, description: 'Geographic data retrieved' })
  async getGeographicDistribution(@Query() filters: AnalyticsFilterDto) {
    return this.analyticsService.getGeographicDistribution(filters);
  }

  /**
   * Get cohort analysis
   */
  @Get('cohorts')
  @ApiOperation({ summary: 'Get cohort analysis' })
  @ApiResponse({ status: 200, description: 'Cohort analysis retrieved' })
  async getCohortAnalysis(@Query() filters: AnalyticsFilterDto) {
    return this.analyticsService.getCohortAnalysis(filters);
  }

  /**
   * Get funnel analytics
   */
  @Get('funnel')
  @ApiOperation({ summary: 'Get conversion funnel analytics' })
  @ApiResponse({ status: 200, description: 'Funnel analytics retrieved' })
  async getFunnelAnalytics(@Query() filters: AnalyticsFilterDto) {
    return this.analyticsService.getFunnelAnalytics(filters);
  }

  /**
   * Export analytics data
   */
  @Post('export')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Export analytics data' })
  @ApiResponse({ status: 200, description: 'Analytics data exported' })
  async exportAnalytics(@Query() params: ExportAnalyticsDto) {
    const data = await this.analyticsService.exportAnalytics(
      params.type,
      params,
      params.format,
    );

    // Return as downloadable file
    if (params.format === 'csv') {
      return {
        filename: `${params.type}-analytics.csv`,
        data,
        mimeType: 'text/csv',
      };
    } else if (params.format === 'xlsx') {
      return {
        filename: `${params.type}-analytics.xlsx`,
        data,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    } else {
      return {
        filename: `${params.type}-analytics.json`,
        data,
        mimeType: 'application/json',
      };
    }
  }
}
