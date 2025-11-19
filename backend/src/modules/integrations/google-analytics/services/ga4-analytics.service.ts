import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios, { AxiosInstance } from 'axios';
import { GA4Connection } from '../entities/ga4-connection.entity';
import { GA4OAuthService } from './ga4-oauth.service';
import {
  RunReportDto,
  GetMetricsDto,
  GetTrafficSourcesDto,
  GetTopPagesDto,
  GetDemographicsDto,
  GetUserJourneysDto,
  GetPathAnalysisDto,
  GetSankeyDataDto,
  GetDropoffAnalysisDto,
  GetEventsDto,
  MarkAsConversionDto,
  TrackEventDto,
  CohortAnalysisDto,
} from '../dto/ga4-analytics.dto';

/**
 * GA4 Analytics Service
 * Comprehensive analytics data service for GA4 Data API integration
 *
 * Features:
 * - Custom report generation
 * - Metrics & dimensions handling
 * - User activity tracking
 * - Cohort analysis
 * - Path analysis & user journeys
 * - Event tracking & conversions
 * - Demographics & audience insights
 */
@Injectable()
export class GA4AnalyticsService {
  private readonly logger = new Logger(GA4AnalyticsService.name);
  private readonly GA_DATA_API_BASE = 'https://analyticsdata.googleapis.com/v1beta';

  constructor(
    @InjectRepository(GA4Connection)
    private ga4ConnectionRepository: Repository<GA4Connection>,
    private ga4OAuthService: GA4OAuthService,
  ) {}

  /**
   * Get authenticated Data API client
   */
  private async getDataClient(connectionId: string, tenantId: string): Promise<AxiosInstance> {
    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException('Connection not found');
    }

    // Ensure valid token
    const accessToken = await this.ga4OAuthService.ensureValidToken(connectionId, tenantId);

    return axios.create({
      baseURL: this.GA_DATA_API_BASE,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 60000, // 60 seconds for large reports
    });
  }

  /**
   * Run a custom GA4 report
   */
  async runReport(connectionId: string, tenantId: string, dto: RunReportDto): Promise<any> {
    this.logger.log(`Running GA4 report for connection: ${connectionId}`);

    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException('Connection not found');
    }

    try {
      const client = await this.getDataClient(connectionId, tenantId);

      const requestBody: any = {
        dateRanges: [
          {
            startDate: dto.dateRange.startDate,
            endDate: dto.dateRange.endDate,
          },
        ],
        dimensions: (dto.dimensions || []).map(name => ({ name })),
        metrics: (dto.metrics || []).map(name => ({ name })),
        limit: dto.limit || 10000,
        offset: dto.offset || 0,
      };

      // Add comparison date range if provided
      if (dto.comparisonDateRange) {
        requestBody.dateRanges.push({
          startDate: dto.comparisonDateRange.startDate,
          endDate: dto.comparisonDateRange.endDate,
        });
      }

      // Add filters if provided
      if (dto.filters && dto.filters.length > 0) {
        requestBody.dimensionFilter = {
          andGroup: {
            expressions: dto.filters.map(filter => ({
              filter: {
                fieldName: filter.fieldName,
                [this.getFilterType(filter.operator)]: {
                  value: filter.value,
                },
              },
            })),
          },
        };
      }

      // Add ordering
      if (dto.orderBy && dto.orderBy.length > 0) {
        requestBody.orderBys = dto.orderBy;
      }

      // Keep empty rows if requested
      if (dto.keepEmptyRows) {
        requestBody.keepEmptyRows = true;
      }

      const response = await client.post(
        `/properties/${connection.propertyId}:runReport`,
        requestBody,
      );

      return this.formatReportResponse(response.data);
    } catch (error) {
      this.logger.error(`Failed to run report: ${error.message}`, error.stack);
      throw new InternalServerErrorException(
        error.response?.data?.error?.message || 'Failed to run report',
      );
    }
  }

  /**
   * Get aggregated metrics for a connection
   */
  async getMetrics(connectionId: string, tenantId: string, dto: GetMetricsDto): Promise<any> {
    this.logger.log(`Fetching metrics for connection: ${connectionId}`);

    const metrics = dto.metrics || [
      'activeUsers',
      'sessions',
      'screenPageViews',
      'bounceRate',
      'averageSessionDuration',
      'conversions',
      'eventCount',
    ];

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      comparisonDateRange: dto.comparisonDateRange,
      metrics,
      dimensions: [],
      limit: 1,
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    // Calculate changes if comparison data is available
    const current = this.extractMetricsFromReport(report, 0);
    const previous = dto.comparisonDateRange
      ? this.extractMetricsFromReport(report, 1)
      : null;

    const change = previous ? this.calculateMetricChanges(current, previous) : null;

    return {
      current,
      previous,
      change,
    };
  }

  /**
   * Get traffic sources breakdown
   */
  async getTrafficSources(
    connectionId: string,
    tenantId: string,
    dto: GetTrafficSourcesDto,
  ): Promise<any[]> {
    this.logger.log(`Fetching traffic sources for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['sessionSource', 'sessionMedium', 'sessionCampaign'],
      metrics: ['sessions', 'activeUsers', 'conversions', 'bounceRate'],
      limit: dto.limit || 50,
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      source: row.dimensionValues[0]?.value || '(direct)',
      medium: row.dimensionValues[1]?.value || '(none)',
      campaign: row.dimensionValues[2]?.value || '(not set)',
      sessions: parseInt(row.metricValues[0]?.value || '0'),
      users: parseInt(row.metricValues[1]?.value || '0'),
      conversions: parseInt(row.metricValues[2]?.value || '0'),
      bounceRate: parseFloat(row.metricValues[3]?.value || '0'),
    }));
  }

  /**
   * Get channel grouping data
   */
  async getChannelGrouping(connectionId: string, tenantId: string, dateRange: any): Promise<any[]> {
    this.logger.log(`Fetching channel grouping for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange,
      dimensions: ['sessionDefaultChannelGroup'],
      metrics: ['sessions', 'activeUsers', 'conversions', 'bounceRate'],
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      channel: row.dimensionValues[0]?.value || 'Unknown',
      sessions: parseInt(row.metricValues[0]?.value || '0'),
      users: parseInt(row.metricValues[1]?.value || '0'),
      conversions: parseInt(row.metricValues[2]?.value || '0'),
      bounceRate: parseFloat(row.metricValues[3]?.value || '0'),
    }));
  }

  /**
   * Get top pages by traffic
   */
  async getTopPages(
    connectionId: string,
    tenantId: string,
    dto: GetTopPagesDto,
  ): Promise<any[]> {
    this.logger.log(`Fetching top pages for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['pagePath', 'pageTitle'],
      metrics: [
        'screenPageViews',
        'activeUsers',
        'averageSessionDuration',
        'bounceRate',
      ],
      filters: dto.filters,
      limit: dto.limit || 100,
      orderBy: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      pagePath: row.dimensionValues[0]?.value || '',
      pageTitle: row.dimensionValues[1]?.value || '',
      screenPageViews: parseInt(row.metricValues[0]?.value || '0'),
      users: parseInt(row.metricValues[1]?.value || '0'),
      averageEngagementTime: parseFloat(row.metricValues[2]?.value || '0'),
      bounceRate: parseFloat(row.metricValues[3]?.value || '0'),
    }));
  }

  /**
   * Get user demographics
   */
  async getDemographics(
    connectionId: string,
    tenantId: string,
    dto: GetDemographicsDto,
  ): Promise<any> {
    this.logger.log(`Fetching demographics for connection: ${connectionId}`);

    // Fetch by country
    const byCountryReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['country'],
      metrics: ['activeUsers', 'sessions'],
      limit: 100,
      orderBy: [{ metric: { metricName: 'activeUsers' }, desc: true }],
    });

    // Fetch by city
    const byCityReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['city', 'country'],
      metrics: ['activeUsers'],
      limit: 50,
      orderBy: [{ metric: { metricName: 'activeUsers' }, desc: true }],
    });

    // Fetch by device
    const byDeviceReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['deviceCategory'],
      metrics: ['activeUsers', 'sessions'],
      orderBy: [{ metric: { metricName: 'activeUsers' }, desc: true }],
    });

    // Fetch by browser
    const byBrowserReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['browser'],
      metrics: ['activeUsers'],
      limit: 20,
      orderBy: [{ metric: { metricName: 'activeUsers' }, desc: true }],
    });

    // Fetch by OS
    const byOSReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['operatingSystem'],
      metrics: ['activeUsers'],
      limit: 20,
      orderBy: [{ metric: { metricName: 'activeUsers' }, desc: true }],
    });

    const totalUsers = byDeviceReport.rows.reduce(
      (sum: number, row: any) => sum + parseInt(row.metricValues[0]?.value || '0'),
      0,
    );

    return {
      byCountry: byCountryReport.rows.map((row: any) => ({
        country: row.dimensionValues[0]?.value || 'Unknown',
        users: parseInt(row.metricValues[0]?.value || '0'),
        sessions: parseInt(row.metricValues[1]?.value || '0'),
      })),
      byCity: byCityReport.rows.map((row: any) => ({
        city: row.dimensionValues[0]?.value || 'Unknown',
        country: row.dimensionValues[1]?.value || 'Unknown',
        users: parseInt(row.metricValues[0]?.value || '0'),
      })),
      byDevice: byDeviceReport.rows.map((row: any) => {
        const users = parseInt(row.metricValues[0]?.value || '0');
        return {
          deviceCategory: row.dimensionValues[0]?.value || 'Unknown',
          users,
          sessions: parseInt(row.metricValues[1]?.value || '0'),
          percentage: totalUsers > 0 ? (users / totalUsers) * 100 : 0,
        };
      }),
      byBrowser: byBrowserReport.rows.map((row: any) => ({
        browser: row.dimensionValues[0]?.value || 'Unknown',
        users: parseInt(row.metricValues[0]?.value || '0'),
      })),
      byOS: byOSReport.rows.map((row: any) => ({
        operatingSystem: row.dimensionValues[0]?.value || 'Unknown',
        users: parseInt(row.metricValues[0]?.value || '0'),
      })),
    };
  }

  /**
   * Get user journeys
   */
  async getUserJourneys(
    connectionId: string,
    tenantId: string,
    dto: GetUserJourneysDto,
  ): Promise<any[]> {
    this.logger.log(`Fetching user journeys for connection: ${connectionId}`);

    // GA4 doesn't have a direct user journey API
    // We'll use session-scoped dimensions to approximate journeys
    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['sessionSourceMedium', 'landingPage', 'pagePath'],
      metrics: ['sessions', 'conversions'],
      filters: dto.filters,
      limit: dto.limit || 1000,
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      source: row.dimensionValues[0]?.value || 'Unknown',
      landingPage: row.dimensionValues[1]?.value || '',
      pagePath: row.dimensionValues[2]?.value || '',
      sessions: parseInt(row.metricValues[0]?.value || '0'),
      conversions: parseInt(row.metricValues[1]?.value || '0'),
    }));
  }

  /**
   * Get path analysis data
   */
  async getPathAnalysis(
    connectionId: string,
    tenantId: string,
    dto: GetPathAnalysisDto,
  ): Promise<any> {
    this.logger.log(`Performing path analysis for connection: ${connectionId}`);

    // This is a simplified path analysis
    // Full path exploration requires BigQuery export in production
    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['landingPage', 'pagePath'],
      metrics: ['sessions', 'conversions'],
      limit: 5000,
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    };

    if (dto.startPage) {
      reportDto.filters = [
        {
          fieldName: 'landingPage',
          operator: 'equals',
          value: dto.startPage,
        },
      ];
    }

    const report = await this.runReport(connectionId, tenantId, reportDto);

    const paths = new Map<string, { count: number; conversions: number }>();

    report.rows.forEach((row: any) => {
      const path = `${row.dimensionValues[0]?.value} → ${row.dimensionValues[1]?.value}`;
      const count = parseInt(row.metricValues[0]?.value || '0');
      const conversions = parseInt(row.metricValues[1]?.value || '0');

      if (paths.has(path)) {
        const existing = paths.get(path)!;
        existing.count += count;
        existing.conversions += conversions;
      } else {
        paths.set(path, { count, conversions });
      }
    });

    const sortedPaths = Array.from(paths.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, dto.minSessionCount || 100);

    return {
      paths: sortedPaths.map(([path, data]) => ({
        path: path.split(' → '),
        sessions: data.count,
        conversions: data.conversions,
        conversionRate: data.count > 0 ? (data.conversions / data.count) * 100 : 0,
      })),
      totalPaths: paths.size,
    };
  }

  /**
   * Get Sankey diagram data for user flow visualization
   */
  async getSankeyData(
    connectionId: string,
    tenantId: string,
    dto: GetSankeyDataDto,
  ): Promise<any> {
    this.logger.log(`Generating Sankey data for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['landingPage', 'pagePath', 'exitPage'],
      metrics: ['sessions'],
      limit: dto.maxNodes || 50,
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    };

    if (dto.startPage) {
      reportDto.filters = [
        {
          fieldName: 'landingPage',
          operator: 'equals',
          value: dto.startPage,
        },
      ];
    }

    const report = await this.runReport(connectionId, tenantId, reportDto);

    const nodes = new Set<string>();
    const links: any[] = [];

    report.rows.forEach((row: any) => {
      const landing = row.dimensionValues[0]?.value || '(entry)';
      const page = row.dimensionValues[1]?.value || '';
      const exit = row.dimensionValues[2]?.value || '(exit)';
      const value = parseInt(row.metricValues[0]?.value || '0');

      if (value >= (dto.minFlowSize || 1)) {
        nodes.add(landing);
        nodes.add(page);
        nodes.add(exit);

        links.push({ source: landing, target: page, value: value });
        links.push({ source: page, target: exit, value: value });
      }
    });

    return {
      nodes: Array.from(nodes).map(name => ({ name })),
      links,
    };
  }

  /**
   * Get drop-off analysis for specific pages
   */
  async getDropoffAnalysis(
    connectionId: string,
    tenantId: string,
    dto: GetDropoffAnalysisDto,
  ): Promise<any> {
    this.logger.log(`Analyzing drop-off for page: ${dto.pagePath}`);

    // Get sessions that visited the page
    const pageReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['pagePath'],
      metrics: ['sessions', 'exits'],
      filters: [
        {
          fieldName: 'pagePath',
          operator: 'equals',
          value: dto.pagePath,
        },
      ],
      limit: 1,
    });

    if (!pageReport.rows || pageReport.rows.length === 0) {
      throw new NotFoundException(`No data found for page: ${dto.pagePath}`);
    }

    const totalSessions = parseInt(pageReport.rows[0].metricValues[0]?.value || '0');
    const exitSessions = parseInt(pageReport.rows[0].metricValues[1]?.value || '0');

    // Get next pages
    const nextPagesReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['previousPagePath', 'pagePath'],
      metrics: ['sessions'],
      filters: [
        {
          fieldName: 'previousPagePath',
          operator: 'equals',
          value: dto.pagePath,
        },
      ],
      limit: 20,
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    });

    // Get previous pages
    const previousPagesReport = await this.runReport(connectionId, tenantId, {
      dateRange: dto.dateRange,
      dimensions: ['pagePath', 'previousPagePath'],
      metrics: ['sessions'],
      filters: [
        {
          fieldName: 'pagePath',
          operator: 'equals',
          value: dto.pagePath,
        },
      ],
      limit: 20,
      orderBy: [{ metric: { metricName: 'sessions' }, desc: true }],
    });

    return {
      page: dto.pagePath,
      totalSessions,
      exitSessions,
      dropoffRate: totalSessions > 0 ? (exitSessions / totalSessions) * 100 : 0,
      nextPages: nextPagesReport.rows.map((row: any) => {
        const count = parseInt(row.metricValues[0]?.value || '0');
        return {
          page: row.dimensionValues[1]?.value || '',
          count,
          percentage: totalSessions > 0 ? (count / totalSessions) * 100 : 0,
        };
      }),
      previousPages: previousPagesReport.rows.map((row: any) => {
        const count = parseInt(row.metricValues[0]?.value || '0');
        return {
          page: row.dimensionValues[1]?.value || '',
          count,
          percentage: totalSessions > 0 ? (count / totalSessions) * 100 : 0,
        };
      }),
    };
  }

  /**
   * Get events
   */
  async getEvents(connectionId: string, tenantId: string, dto: GetEventsDto): Promise<any[]> {
    this.logger.log(`Fetching events for connection: ${connectionId}`);

    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['eventName'],
      metrics: ['eventCount', 'activeUsers'],
      filters: dto.filters,
      limit: 100,
      orderBy: [{ metric: { metricName: 'eventCount' }, desc: true }],
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    return report.rows.map((row: any) => ({
      eventName: row.dimensionValues[0]?.value || '',
      eventCount: parseInt(row.metricValues[0]?.value || '0'),
      users: parseInt(row.metricValues[1]?.value || '0'),
    }));
  }

  /**
   * Get conversion events
   */
  async getConversionEvents(connectionId: string, tenantId: string): Promise<any[]> {
    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException('Connection not found');
    }

    return connection.conversionEvents || [];
  }

  /**
   * Perform cohort analysis
   */
  async performCohortAnalysis(
    connectionId: string,
    tenantId: string,
    dto: CohortAnalysisDto,
  ): Promise<any> {
    this.logger.log(`Performing cohort analysis for connection: ${connectionId}`);

    // Cohort analysis requires running cohort reports
    // This is a simplified version
    const reportDto: RunReportDto = {
      dateRange: dto.dateRange,
      dimensions: ['cohort', 'cohortNthDay'],
      metrics: [dto.cohortMetric || 'activeUsers'],
      limit: 1000,
    };

    const report = await this.runReport(connectionId, tenantId, reportDto);

    return {
      cohorts: this.formatCohortData(report.rows),
      retentionWeeks: dto.retentionWeeks || 12,
    };
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  /**
   * Get filter type based on operator
   */
  private getFilterType(operator: string): string {
    const mapping: Record<string, string> = {
      equals: 'stringFilter',
      contains: 'stringFilter',
      starts_with: 'stringFilter',
      ends_with: 'stringFilter',
      regex: 'stringFilter',
      greater_than: 'numericFilter',
      less_than: 'numericFilter',
    };

    return mapping[operator] || 'stringFilter';
  }

  /**
   * Format report response
   */
  private formatReportResponse(data: any): any {
    return {
      dimensionHeaders: data.dimensionHeaders || [],
      metricHeaders: data.metricHeaders || [],
      rows: data.rows || [],
      rowCount: data.rowCount || 0,
      metadata: data.metadata || {},
    };
  }

  /**
   * Extract metrics from report
   */
  private extractMetricsFromReport(report: any, dateRangeIndex: number = 0): any {
    if (!report.rows || report.rows.length === 0) {
      return {};
    }

    const row = report.rows[0];
    const metrics: any = {};

    report.metricHeaders.forEach((header: any, index: number) => {
      metrics[header.name] = parseFloat(row.metricValues[index]?.value || '0');
    });

    return metrics;
  }

  /**
   * Calculate metric changes
   */
  private calculateMetricChanges(current: any, previous: any): any {
    const changes: any = {};

    Object.keys(current).forEach(key => {
      const currentValue = current[key];
      const previousValue = previous[key] || 0;

      if (previousValue > 0) {
        changes[key] = ((currentValue - previousValue) / previousValue) * 100;
      } else {
        changes[key] = currentValue > 0 ? 100 : 0;
      }
    });

    return changes;
  }

  /**
   * Format cohort data
   */
  private formatCohortData(rows: any[]): any[] {
    const cohorts = new Map<string, any>();

    rows.forEach((row: any) => {
      const cohortName = row.dimensionValues[0]?.value || 'Unknown';
      const day = parseInt(row.dimensionValues[1]?.value || '0');
      const value = parseFloat(row.metricValues[0]?.value || '0');

      if (!cohorts.has(cohortName)) {
        cohorts.set(cohortName, { name: cohortName, retention: [] });
      }

      cohorts.get(cohortName)!.retention[day] = value;
    });

    return Array.from(cohorts.values());
  }
}
