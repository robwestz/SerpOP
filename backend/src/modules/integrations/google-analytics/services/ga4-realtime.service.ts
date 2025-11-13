import {
  Injectable,
  Logger,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios, { AxiosInstance } from 'axios';
import { Interval } from '@nestjs/schedule';
import { GA4Connection } from '../entities/ga4-connection.entity';
import { GA4OAuthService } from './ga4-oauth.service';
import { GetRealtimeDataDto } from '../dto/ga4-realtime.dto';

/**
 * GA4 Realtime Service
 * Handles real-time analytics data from GA4
 *
 * Features:
 * - Real-time data fetching
 * - Live metrics aggregation
 * - Active users tracking
 * - Real-time event monitoring
 * - Geographic real-time data
 */
@Injectable()
export class GA4RealtimeService {
  private readonly logger = new Logger(GA4RealtimeService.name);
  private readonly GA_DATA_API_BASE = 'https://analyticsdata.googleapis.com/v1beta';

  // Cache for real-time data (expires after 30 seconds)
  private realtimeCache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_TTL = 30000; // 30 seconds

  constructor(
    @InjectRepository(GA4Connection)
    private ga4ConnectionRepository: Repository<GA4Connection>,
    private ga4OAuthService: GA4OAuthService,
  ) {}

  /**
   * Get authenticated Data API client
   */
  private async getDataClient(connectionId: string, tenantId: string): Promise<AxiosInstance> {
    const accessToken = await this.ga4OAuthService.ensureValidToken(connectionId, tenantId);

    return axios.create({
      baseURL: this.GA_DATA_API_BASE,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 10000,
    });
  }

  /**
   * Get current real-time data
   */
  async getRealtimeData(
    connectionId: string,
    tenantId: string,
    dto?: GetRealtimeDataDto,
  ): Promise<any> {
    this.logger.log(`Fetching real-time data for connection: ${connectionId}`);

    // Check cache first
    const cacheKey = `${connectionId}:${JSON.stringify(dto)}`;
    const cached = this.realtimeCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      this.logger.debug(`Returning cached real-time data for connection: ${connectionId}`);
      return cached.data;
    }

    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException('Connection not found');
    }

    try {
      const client = await this.getDataClient(connectionId, tenantId);

      const dimensions = dto?.dimensions || ['unifiedScreenName'];
      const metrics = dto?.metrics || ['activeUsers', 'screenPageViews'];
      const limit = dto?.limit || 10;

      const requestBody = {
        dimensions: dimensions.map(name => ({ name })),
        metrics: metrics.map(name => ({ name })),
        limit,
      };

      const response = await client.post(
        `/properties/${connection.propertyId}:runRealtimeReport`,
        requestBody,
      );

      const data = this.formatRealtimeResponse(response.data);

      // Update cache
      this.realtimeCache.set(cacheKey, {
        data,
        timestamp: Date.now(),
      });

      return data;
    } catch (error) {
      this.logger.error(`Failed to fetch real-time data: ${error.message}`, error.stack);
      throw new InternalServerErrorException(
        error.response?.data?.error?.message || 'Failed to fetch real-time data',
      );
    }
  }

  /**
   * Get real-time overview metrics
   */
  async getRealtimeOverview(connectionId: string, tenantId: string): Promise<any> {
    this.logger.log(`Fetching real-time overview for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: [],
      metrics: ['activeUsers', 'screenPageViews', 'eventCount'],
      limit: 1,
    });

    return {
      activeUsers: this.extractMetricValue(data, 'activeUsers'),
      screenPageViews: this.extractMetricValue(data, 'screenPageViews'),
      eventCount: this.extractMetricValue(data, 'eventCount'),
      timestamp: new Date(),
    };
  }

  /**
   * Get real-time active users by page
   */
  async getActiveUsersByPage(
    connectionId: string,
    tenantId: string,
    limit: number = 20,
  ): Promise<any[]> {
    this.logger.log(`Fetching active users by page for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: ['unifiedScreenName', 'pageTitle'],
      metrics: ['activeUsers', 'screenPageViews'],
      limit,
    });

    return data.rows.map((row: any) => ({
      page: row.dimensionValues[0]?.value || '/',
      title: row.dimensionValues[1]?.value || 'Unknown',
      activeUsers: parseInt(row.metricValues[0]?.value || '0'),
      pageViews: parseInt(row.metricValues[1]?.value || '0'),
    }));
  }

  /**
   * Get real-time active users by location
   */
  async getActiveUsersByLocation(
    connectionId: string,
    tenantId: string,
    limit: number = 50,
  ): Promise<any[]> {
    this.logger.log(`Fetching active users by location for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: ['country', 'city'],
      metrics: ['activeUsers'],
      limit,
    });

    return data.rows.map((row: any) => ({
      country: row.dimensionValues[0]?.value || 'Unknown',
      city: row.dimensionValues[1]?.value || 'Unknown',
      activeUsers: parseInt(row.metricValues[0]?.value || '0'),
    }));
  }

  /**
   * Get real-time active users by device
   */
  async getActiveUsersByDevice(connectionId: string, tenantId: string): Promise<any[]> {
    this.logger.log(`Fetching active users by device for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: ['deviceCategory'],
      metrics: ['activeUsers', 'screenPageViews'],
      limit: 10,
    });

    const totalUsers = data.rows.reduce(
      (sum: number, row: any) => sum + parseInt(row.metricValues[0]?.value || '0'),
      0,
    );

    return data.rows.map((row: any) => {
      const users = parseInt(row.metricValues[0]?.value || '0');
      return {
        deviceCategory: row.dimensionValues[0]?.value || 'Unknown',
        activeUsers: users,
        pageViews: parseInt(row.metricValues[1]?.value || '0'),
        percentage: totalUsers > 0 ? (users / totalUsers) * 100 : 0,
      };
    });
  }

  /**
   * Get real-time traffic sources
   */
  async getRealtimeTrafficSources(
    connectionId: string,
    tenantId: string,
    limit: number = 20,
  ): Promise<any[]> {
    this.logger.log(`Fetching real-time traffic sources for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: ['sessionSource', 'sessionMedium'],
      metrics: ['activeUsers'],
      limit,
    });

    return data.rows.map((row: any) => ({
      source: row.dimensionValues[0]?.value || '(direct)',
      medium: row.dimensionValues[1]?.value || '(none)',
      activeUsers: parseInt(row.metricValues[0]?.value || '0'),
    }));
  }

  /**
   * Get real-time events
   */
  async getRealtimeEvents(
    connectionId: string,
    tenantId: string,
    limit: number = 20,
  ): Promise<any[]> {
    this.logger.log(`Fetching real-time events for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: ['eventName'],
      metrics: ['eventCount', 'activeUsers'],
      limit,
    });

    return data.rows.map((row: any) => ({
      eventName: row.dimensionValues[0]?.value || 'Unknown',
      eventCount: parseInt(row.metricValues[0]?.value || '0'),
      activeUsers: parseInt(row.metricValues[1]?.value || '0'),
    }));
  }

  /**
   * Get real-time conversions
   */
  async getRealtimeConversions(connectionId: string, tenantId: string): Promise<any> {
    this.logger.log(`Fetching real-time conversions for connection: ${connectionId}`);

    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException('Connection not found');
    }

    const conversionEvents = connection.conversionEvents || [];

    if (conversionEvents.length === 0) {
      return {
        totalConversions: 0,
        conversionsByEvent: [],
      };
    }

    // Get conversion events in real-time
    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: ['eventName'],
      metrics: ['eventCount'],
      limit: 100,
    });

    const conversionsByEvent = data.rows
      .filter((row: any) => {
        const eventName = row.dimensionValues[0]?.value;
        return conversionEvents.some(ce => ce.eventName === eventName);
      })
      .map((row: any) => ({
        eventName: row.dimensionValues[0]?.value,
        count: parseInt(row.metricValues[0]?.value || '0'),
      }));

    const totalConversions = conversionsByEvent.reduce(
      (sum, event) => sum + event.count,
      0,
    );

    return {
      totalConversions,
      conversionsByEvent,
    };
  }

  /**
   * Get real-time engagement metrics
   */
  async getRealtimeEngagement(connectionId: string, tenantId: string): Promise<any> {
    this.logger.log(`Fetching real-time engagement for connection: ${connectionId}`);

    const data = await this.getRealtimeData(connectionId, tenantId, {
      dimensions: [],
      metrics: [
        'activeUsers',
        'screenPageViews',
        'eventCount',
        'userEngagementDuration',
      ],
      limit: 1,
    });

    const row = data.rows[0];
    if (!row) {
      return {
        activeUsers: 0,
        pageViews: 0,
        events: 0,
        avgEngagementTime: 0,
      };
    }

    const activeUsers = parseInt(row.metricValues[0]?.value || '0');
    const pageViews = parseInt(row.metricValues[1]?.value || '0');
    const events = parseInt(row.metricValues[2]?.value || '0');
    const totalEngagementTime = parseFloat(row.metricValues[3]?.value || '0');

    return {
      activeUsers,
      pageViews,
      events,
      avgEngagementTime: activeUsers > 0 ? totalEngagementTime / activeUsers : 0,
      pageViewsPerUser: activeUsers > 0 ? pageViews / activeUsers : 0,
      eventsPerUser: activeUsers > 0 ? events / activeUsers : 0,
    };
  }

  /**
   * Get comprehensive real-time dashboard data
   */
  async getRealtimeDashboard(connectionId: string, tenantId: string): Promise<any> {
    this.logger.log(`Fetching real-time dashboard for connection: ${connectionId}`);

    try {
      // Fetch all real-time data in parallel
      const [
        overview,
        topPages,
        locations,
        devices,
        trafficSources,
        events,
        conversions,
        engagement,
      ] = await Promise.all([
        this.getRealtimeOverview(connectionId, tenantId),
        this.getActiveUsersByPage(connectionId, tenantId, 10),
        this.getActiveUsersByLocation(connectionId, tenantId, 20),
        this.getActiveUsersByDevice(connectionId, tenantId),
        this.getRealtimeTrafficSources(connectionId, tenantId, 10),
        this.getRealtimeEvents(connectionId, tenantId, 10),
        this.getRealtimeConversions(connectionId, tenantId),
        this.getRealtimeEngagement(connectionId, tenantId),
      ]);

      return {
        overview,
        topPages,
        locations,
        devices,
        trafficSources,
        events,
        conversions,
        engagement,
        timestamp: new Date(),
      };
    } catch (error) {
      this.logger.error(`Failed to fetch real-time dashboard: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Monitor real-time alerts (e.g., traffic spikes, conversion drops)
   */
  async checkRealtimeAlerts(connectionId: string, tenantId: string): Promise<any[]> {
    this.logger.log(`Checking real-time alerts for connection: ${connectionId}`);

    const alerts: any[] = [];

    try {
      const overview = await this.getRealtimeOverview(connectionId, tenantId);
      const engagement = await this.getRealtimeEngagement(connectionId, tenantId);

      // Alert if no active users
      if (overview.activeUsers === 0) {
        alerts.push({
          type: 'warning',
          severity: 'medium',
          message: 'No active users detected',
          timestamp: new Date(),
        });
      }

      // Alert if high traffic
      if (overview.activeUsers > 1000) {
        alerts.push({
          type: 'info',
          severity: 'low',
          message: `High traffic detected: ${overview.activeUsers} active users`,
          timestamp: new Date(),
        });
      }

      // Alert if low engagement
      if (engagement.avgEngagementTime < 10 && overview.activeUsers > 10) {
        alerts.push({
          type: 'warning',
          severity: 'medium',
          message: 'Low average engagement time detected',
          timestamp: new Date(),
        });
      }

      return alerts;
    } catch (error) {
      this.logger.error(`Failed to check real-time alerts: ${error.message}`);
      return [];
    }
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Format real-time response
   */
  private formatRealtimeResponse(data: any): any {
    return {
      dimensionHeaders: data.dimensionHeaders || [],
      metricHeaders: data.metricHeaders || [],
      rows: data.rows || [],
      rowCount: data.rowCount || 0,
      totals: data.totals || [],
      maximums: data.maximums || [],
      minimums: data.minimums || [],
    };
  }

  /**
   * Extract single metric value from real-time data
   */
  private extractMetricValue(data: any, metricName: string): number {
    if (!data.rows || data.rows.length === 0) {
      return 0;
    }

    const metricIndex = data.metricHeaders.findIndex(
      (h: any) => h.name === metricName,
    );

    if (metricIndex === -1) {
      return 0;
    }

    return parseInt(data.rows[0].metricValues[metricIndex]?.value || '0');
  }

  /**
   * Clear cache periodically (every 5 minutes)
   */
  @Interval(300000)
  clearExpiredCache(): void {
    const now = Date.now();
    let clearedCount = 0;

    for (const [key, value] of this.realtimeCache.entries()) {
      if (now - value.timestamp > this.CACHE_TTL) {
        this.realtimeCache.delete(key);
        clearedCount++;
      }
    }

    if (clearedCount > 0) {
      this.logger.debug(`Cleared ${clearedCount} expired cache entries`);
    }
  }
}
