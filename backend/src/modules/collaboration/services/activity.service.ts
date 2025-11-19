import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Activity, ActivityType, ActivitySeverity, ResourceType } from '../entities/activity.entity';
import { CreateActivityDto, ActivityFiltersDto } from '../dto/activity.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Activity Service
 * Handles activity logging, feed management, and real-time notifications
 */
@Injectable()
export class ActivityService {
  constructor(
    @InjectRepository(Activity)
    private readonly activityRepository: Repository<Activity>,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  /**
   * Log activity
   */
  async logActivity(data: {
    teamId: string;
    userId: string;
    type: ActivityType;
    title: string;
    description: string;
    severity?: ActivitySeverity;
    resourceType?: ResourceType;
    resourceId?: string;
    resourceName?: string;
    ipAddress?: string;
    userAgent?: string;
    metadata?: Record<string, any>;
  }): Promise<Activity> {
    const activity = this.activityRepository.create({
      ...data,
      severity: data.severity || ActivitySeverity.INFO,
      metadata: data.metadata || {},
    });

    const saved = await this.activityRepository.save(activity);

    // Emit real-time event
    this.eventEmitter.emit('activity.created', {
      teamId: data.teamId,
      activity: saved,
    });

    return saved;
  }

  /**
   * Get activity feed with filters
   */
  async getActivityFeed(
    teamId: string,
    filters?: ActivityFiltersDto,
  ): Promise<{
    activities: Activity[];
    total: number;
    hasMore: boolean;
    nextOffset?: number;
  }> {
    const limit = filters?.limit || 50;
    const offset = filters?.offset || 0;

    const queryBuilder = this.activityRepository
      .createQueryBuilder('activity')
      .leftJoinAndSelect('activity.user', 'user')
      .where('activity.teamId = :teamId', { teamId });

    // Apply filters
    if (filters?.search) {
      queryBuilder.andWhere(
        '(activity.title ILIKE :search OR activity.description ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (filters?.type?.length) {
      queryBuilder.andWhere('activity.type IN (:...types)', { types: filters.type });
    }

    if (filters?.severity?.length) {
      queryBuilder.andWhere('activity.severity IN (:...severities)', {
        severities: filters.severity,
      });
    }

    if (filters?.userId) {
      queryBuilder.andWhere('activity.userId = :userId', { userId: filters.userId });
    }

    if (filters?.resourceType?.length) {
      queryBuilder.andWhere('activity.resourceType IN (:...resourceTypes)', {
        resourceTypes: filters.resourceType,
      });
    }

    if (filters?.startDate || filters?.endDate) {
      const startDate = filters.startDate || new Date(0);
      const endDate = filters.endDate || new Date();
      queryBuilder.andWhere('activity.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Get paginated results
    const activities = await queryBuilder
      .orderBy('activity.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    return {
      activities,
      total,
      hasMore: offset + activities.length < total,
      nextOffset: offset + activities.length < total ? offset + limit : undefined,
    };
  }

  /**
   * Get activity by ID
   */
  async getActivity(teamId: string, activityId: string): Promise<Activity> {
    return this.activityRepository.findOne({
      where: { id: activityId, teamId },
      relations: ['user'],
    });
  }

  /**
   * Get activity statistics
   */
  async getActivityStats(teamId: string): Promise<{
    total: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
    byType: { [key: string]: number };
    bySeverity: { [key: string]: number };
    byUser: Array<{ userId: string; userName: string; count: number }>;
    trending: Activity[];
  }> {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    // Total count
    const total = await this.activityRepository.count({ where: { teamId } });

    // Today's count
    const today = await this.activityRepository.count({
      where: {
        teamId,
        createdAt: Between(startOfDay, now),
      },
    });

    // This week's count
    const thisWeek = await this.activityRepository.count({
      where: {
        teamId,
        createdAt: Between(startOfWeek, now),
      },
    });

    // This month's count
    const thisMonth = await this.activityRepository.count({
      where: {
        teamId,
        createdAt: Between(startOfMonth, now),
      },
    });

    // By type
    const byTypeResults = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .where('activity.teamId = :teamId', { teamId })
      .groupBy('activity.type')
      .getRawMany();

    const byType: any = {};
    byTypeResults.forEach((r) => {
      byType[r.type] = parseInt(r.count);
    });

    // By severity
    const bySeverityResults = await this.activityRepository
      .createQueryBuilder('activity')
      .select('activity.severity', 'severity')
      .addSelect('COUNT(*)', 'count')
      .where('activity.teamId = :teamId', { teamId })
      .groupBy('activity.severity')
      .getRawMany();

    const bySeverity: any = {};
    bySeverityResults.forEach((r) => {
      bySeverity[r.severity] = parseInt(r.count);
    });

    // By user
    const byUserResults = await this.activityRepository
      .createQueryBuilder('activity')
      .leftJoin('activity.user', 'user')
      .select('activity.userId', 'userId')
      .addSelect('user.firstName', 'firstName')
      .addSelect('user.lastName', 'lastName')
      .addSelect('COUNT(*)', 'count')
      .where('activity.teamId = :teamId', { teamId })
      .groupBy('activity.userId')
      .addGroupBy('user.firstName')
      .addGroupBy('user.lastName')
      .orderBy('count', 'DESC')
      .limit(10)
      .getRawMany();

    const byUser = byUserResults.map((r) => ({
      userId: r.userId,
      userName: `${r.firstName} ${r.lastName}`,
      count: parseInt(r.count),
    }));

    // Trending (high severity recent activities)
    const trending = await this.activityRepository.find({
      where: {
        teamId,
        severity: In([ActivitySeverity.HIGH, ActivitySeverity.CRITICAL]),
      },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: 5,
    });

    return {
      total,
      today,
      thisWeek,
      thisMonth,
      byType,
      bySeverity,
      byUser,
      trending,
    };
  }

  /**
   * Get activity timeline grouped by date
   */
  async getActivityTimeline(
    teamId: string,
    limit?: number,
  ): Promise<Array<{
    date: string;
    label: string;
    activities: Activity[];
  }>> {
    const activities = await this.activityRepository.find({
      where: { teamId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit || 100,
    });

    // Group by date
    const grouped = new Map<string, Activity[]>();
    const now = new Date();

    activities.forEach((activity) => {
      const activityDate = new Date(activity.createdAt);
      const dateKey = activityDate.toISOString().split('T')[0];

      if (!grouped.has(dateKey)) {
        grouped.set(dateKey, []);
      }
      grouped.get(dateKey).push(activity);
    });

    // Convert to timeline array with labels
    const timeline = Array.from(grouped.entries()).map(([date, acts]) => {
      const actDate = new Date(date);
      let label = '';

      const dayDiff = Math.floor((now.getTime() - actDate.getTime()) / (1000 * 60 * 60 * 24));

      if (dayDiff === 0) {
        label = 'Today';
      } else if (dayDiff === 1) {
        label = 'Yesterday';
      } else if (dayDiff < 7) {
        label = `${dayDiff} days ago`;
      } else {
        label = actDate.toLocaleDateString();
      }

      return {
        date,
        label,
        activities: acts,
      };
    });

    return timeline;
  }

  /**
   * Search activities
   */
  async searchActivities(teamId: string, query: string): Promise<Activity[]> {
    return this.activityRepository
      .createQueryBuilder('activity')
      .leftJoinAndSelect('activity.user', 'user')
      .where('activity.teamId = :teamId', { teamId })
      .andWhere(
        '(activity.title ILIKE :query OR activity.description ILIKE :query OR activity.resourceName ILIKE :query)',
        { query: `%${query}%` },
      )
      .orderBy('activity.createdAt', 'DESC')
      .limit(50)
      .getMany();
  }

  /**
   * Get activities by user
   */
  async getActivitiesByUser(teamId: string, userId: string, limit?: number): Promise<Activity[]> {
    return this.activityRepository.find({
      where: { teamId, userId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: limit || 50,
    });
  }

  /**
   * Get activities by resource
   */
  async getActivitiesByResource(
    teamId: string,
    resourceType: ResourceType,
    resourceId: string,
  ): Promise<Activity[]> {
    return this.activityRepository.find({
      where: { teamId, resourceType, resourceId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Delete old activities (cleanup)
   */
  async deleteOldActivities(teamId: string, daysOld: number): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.activityRepository.delete({
      teamId,
      createdAt: Between(new Date(0), cutoffDate),
    });

    return result.affected || 0;
  }

  /**
   * Export activities to CSV
   */
  async exportActivities(teamId: string, filters?: ActivityFiltersDto): Promise<string> {
    const { activities } = await this.getActivityFeed(teamId, filters);

    const headers = ['Date', 'User', 'Type', 'Title', 'Description', 'Severity', 'Resource'];
    const rows = activities.map((a) => [
      a.createdAt.toISOString(),
      a.user ? `${a.user.firstName} ${a.user.lastName}` : 'System',
      a.type,
      a.title,
      a.description,
      a.severity,
      a.resourceName || '-',
    ]);

    const csv = [headers, ...rows].map((row) => row.join(',')).join('\n');
    return csv;
  }

  /**
   * Aggregate activities for analytics
   */
  async aggregateActivities(
    teamId: string,
    groupBy: 'day' | 'week' | 'month',
    startDate: Date,
    endDate: Date,
  ): Promise<Array<{
    period: string;
    count: number;
    bySeverity: { [key: string]: number };
  }>> {
    const activities = await this.activityRepository.find({
      where: {
        teamId,
        createdAt: Between(startDate, endDate),
      },
      order: { createdAt: 'ASC' },
    });

    // Group activities by period
    const grouped = new Map<string, Activity[]>();

    activities.forEach((activity) => {
      const date = new Date(activity.createdAt);
      let period = '';

      if (groupBy === 'day') {
        period = date.toISOString().split('T')[0];
      } else if (groupBy === 'week') {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        period = weekStart.toISOString().split('T')[0];
      } else {
        period = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      }

      if (!grouped.has(period)) {
        grouped.set(period, []);
      }
      grouped.get(period).push(activity);
    });

    // Convert to aggregated array
    return Array.from(grouped.entries()).map(([period, acts]) => {
      const bySeverity: any = {};
      acts.forEach((a) => {
        bySeverity[a.severity] = (bySeverity[a.severity] || 0) + 1;
      });

      return {
        period,
        count: acts.length,
        bySeverity,
      };
    });
  }
}
