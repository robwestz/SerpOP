import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  Header,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { ActivityService } from '../services/activity.service';
import { ActivityFiltersDto } from '../dto/activity.dto';

/**
 * Activity Controller
 * Handles activity feed and audit log endpoints
 */
@Controller('api/v1')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  /**
   * GET /api/v1/teams/:teamId/activity
   * Get activity feed
   */
  @Get('teams/:teamId/activity')
  async getActivityFeed(@Param('teamId') teamId: string, @Query() filters: ActivityFiltersDto) {
    return this.activityService.getActivityFeed(teamId, filters);
  }

  /**
   * GET /api/v1/teams/:teamId/activity/:id
   * Get activity by ID
   */
  @Get('teams/:teamId/activity/:id')
  async getActivity(@Param('teamId') teamId: string, @Param('id') id: string) {
    return this.activityService.getActivity(teamId, id);
  }

  /**
   * GET /api/v1/teams/:teamId/activity/stats
   * Get activity statistics
   */
  @Get('teams/:teamId/activity/stats')
  async getActivityStats(@Param('teamId') teamId: string) {
    return this.activityService.getActivityStats(teamId);
  }

  /**
   * GET /api/v1/teams/:teamId/activity/timeline
   * Get activity timeline
   */
  @Get('teams/:teamId/activity/timeline')
  async getActivityTimeline(@Param('teamId') teamId: string, @Query('limit') limit?: number) {
    const timeline = await this.activityService.getActivityTimeline(teamId, limit);
    return { timeline };
  }

  /**
   * GET /api/v1/teams/:teamId/activity/search
   * Search activities
   */
  @Get('teams/:teamId/activity/search')
  async searchActivities(@Param('teamId') teamId: string, @Query('q') query: string) {
    return this.activityService.searchActivities(teamId, query);
  }

  /**
   * GET /api/v1/teams/:teamId/activity/user/:userId
   * Get activities by user
   */
  @Get('teams/:teamId/activity/user/:userId')
  async getActivitiesByUser(
    @Param('teamId') teamId: string,
    @Param('userId') userId: string,
    @Query('limit') limit?: number,
  ) {
    return this.activityService.getActivitiesByUser(teamId, userId, limit);
  }

  /**
   * GET /api/v1/teams/:teamId/activity/resource/:resourceType/:resourceId
   * Get activities by resource
   */
  @Get('teams/:teamId/activity/resource/:resourceType/:resourceId')
  async getActivitiesByResource(
    @Param('teamId') teamId: string,
    @Param('resourceType') resourceType: string,
    @Param('resourceId') resourceId: string,
  ) {
    return this.activityService.getActivitiesByResource(teamId, resourceType as any, resourceId);
  }

  /**
   * GET /api/v1/teams/:teamId/activity/export
   * Export activities to CSV
   */
  @Get('teams/:teamId/activity/export')
  @Header('Content-Type', 'text/csv')
  @Header('Content-Disposition', 'attachment; filename=activities.csv')
  async exportActivities(@Param('teamId') teamId: string, @Query() filters: ActivityFiltersDto) {
    return this.activityService.exportActivities(teamId, filters);
  }

  /**
   * POST /api/v1/teams/:teamId/activity/aggregate
   * Aggregate activities for analytics
   */
  @Post('teams/:teamId/activity/aggregate')
  async aggregateActivities(
    @Param('teamId') teamId: string,
    @Body() body: { groupBy: 'day' | 'week' | 'month'; startDate: Date; endDate: Date },
  ) {
    return this.activityService.aggregateActivities(
      teamId,
      body.groupBy,
      body.startDate,
      body.endDate,
    );
  }
}
