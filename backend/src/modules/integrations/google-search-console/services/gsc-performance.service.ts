import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { GSCData, GSCDataType } from '../entities/gsc-data.entity';
import { GSCConnection } from '../entities/gsc-connection.entity';
import { OAuthService } from '../../oauth/oauth.service';
import { OAuthProvider } from '../../oauth/entities/oauth-connection.entity';
import {
  GSCPerformanceRequestDto,
  GSCPerformanceComparisonDto,
} from '../dto/gsc-query.dto';
import axios from 'axios';

/**
 * GSC Performance Service
 * Enhanced performance metrics and comparison analysis
 */
@Injectable()
export class GSCPerformanceService {
  private readonly logger = new Logger(GSCPerformanceService.name);
  private readonly GSC_API = 'https://www.googleapis.com/webmasters/v3';

  constructor(
    @InjectRepository(GSCData)
    private gscDataRepository: Repository<GSCData>,
    @InjectRepository(GSCConnection)
    private connectionRepository: Repository<GSCConnection>,
    private oauthService: OAuthService,
  ) {}

  /**
   * Get aggregated performance metrics
   */
  async getPerformanceMetrics(
    connectionId: string,
    tenantId: string,
    userId: string,
    dto: GSCPerformanceRequestDto,
  ): Promise<{
    totalClicks: number;
    totalImpressions: number;
    avgCtr: number;
    avgPosition: number;
    rows: any[];
  }> {
    this.logger.log(`Fetching performance metrics for connection: ${connectionId}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      // Get OAuth token
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      // Build request
      const requestBody: any = {
        startDate: dto.startDate,
        endDate: dto.endDate,
        dimensions: dto.dimensions || ['date'],
        searchType: dto.searchType || 'web',
        rowLimit: Math.min(dto.rowLimit || 25000, 25000),
      };

      if (dto.filters && dto.filters.length > 0) {
        requestBody.dimensionFilterGroups = [
          {
            filters: dto.filters,
          },
        ];
      }

      // Make API call
      const response = await axios.post(
        `${this.GSC_API}/sites/${encodeURIComponent(connection.siteUrl)}/searchAnalytics/query`,
        requestBody,
        {
          headers: {
            Authorization: `Bearer ${oauthConnection.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const rows = response.data.rows || [];

      // Calculate aggregates
      const totalClicks = rows.reduce((sum: number, row: any) => sum + (row.clicks || 0), 0);
      const totalImpressions = rows.reduce((sum: number, row: any) => sum + (row.impressions || 0), 0);
      const avgCtr = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;
      const avgPosition = rows.length > 0
        ? rows.reduce((sum: number, row: any) => sum + (row.position || 0), 0) / rows.length
        : 0;

      return {
        totalClicks,
        totalImpressions,
        avgCtr: parseFloat(avgCtr.toFixed(2)),
        avgPosition: parseFloat(avgPosition.toFixed(2)),
        rows,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch performance metrics: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch performance data');
    }
  }

  /**
   * Get raw performance data
   */
  async getRawPerformanceData(
    connectionId: string,
    tenantId: string,
    userId: string,
    dto: GSCPerformanceRequestDto,
  ): Promise<any[]> {
    const result = await this.getPerformanceMetrics(
      connectionId,
      tenantId,
      userId,
      dto,
    );
    return result.rows;
  }

  /**
   * Get performance comparison between two date ranges
   */
  async getPerformanceComparison(
    connectionId: string,
    tenantId: string,
    userId: string,
    dto: GSCPerformanceComparisonDto,
  ): Promise<{
    current: {
      totalClicks: number;
      totalImpressions: number;
      avgCtr: number;
      avgPosition: number;
    };
    previous: {
      totalClicks: number;
      totalImpressions: number;
      avgCtr: number;
      avgPosition: number;
    };
    change: {
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    };
    changePercent: {
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    };
  }> {
    this.logger.log(`Comparing performance for connection: ${connectionId}`);

    // Fetch current period
    const currentMetrics = await this.getPerformanceMetrics(
      connectionId,
      tenantId,
      userId,
      {
        startDate: dto.currentRange.start,
        endDate: dto.currentRange.end,
        dimensions: dto.dimensions,
        filters: dto.filters,
      },
    );

    // Fetch previous period
    const previousMetrics = await this.getPerformanceMetrics(
      connectionId,
      tenantId,
      userId,
      {
        startDate: dto.previousRange.start,
        endDate: dto.previousRange.end,
        dimensions: dto.dimensions,
        filters: dto.filters,
      },
    );

    // Calculate changes
    const clicksChange = currentMetrics.totalClicks - previousMetrics.totalClicks;
    const impressionsChange = currentMetrics.totalImpressions - previousMetrics.totalImpressions;
    const ctrChange = currentMetrics.avgCtr - previousMetrics.avgCtr;
    const positionChange = currentMetrics.avgPosition - previousMetrics.avgPosition;

    // Calculate percentage changes
    const clicksPercent = previousMetrics.totalClicks > 0
      ? (clicksChange / previousMetrics.totalClicks) * 100
      : 0;
    const impressionsPercent = previousMetrics.totalImpressions > 0
      ? (impressionsChange / previousMetrics.totalImpressions) * 100
      : 0;
    const ctrPercent = previousMetrics.avgCtr > 0
      ? (ctrChange / previousMetrics.avgCtr) * 100
      : 0;
    const positionPercent = previousMetrics.avgPosition > 0
      ? (positionChange / previousMetrics.avgPosition) * 100
      : 0;

    return {
      current: {
        totalClicks: currentMetrics.totalClicks,
        totalImpressions: currentMetrics.totalImpressions,
        avgCtr: currentMetrics.avgCtr,
        avgPosition: currentMetrics.avgPosition,
      },
      previous: {
        totalClicks: previousMetrics.totalClicks,
        totalImpressions: previousMetrics.totalImpressions,
        avgCtr: previousMetrics.avgCtr,
        avgPosition: previousMetrics.avgPosition,
      },
      change: {
        clicks: clicksChange,
        impressions: impressionsChange,
        ctr: parseFloat(ctrChange.toFixed(2)),
        position: parseFloat(positionChange.toFixed(2)),
      },
      changePercent: {
        clicks: parseFloat(clicksPercent.toFixed(2)),
        impressions: parseFloat(impressionsPercent.toFixed(2)),
        ctr: parseFloat(ctrPercent.toFixed(2)),
        position: parseFloat(positionPercent.toFixed(2)),
      },
    };
  }

  /**
   * Detect performance anomalies
   */
  async detectAnomalies(
    connectionId: string,
    tenantId: string,
    lookbackDays: number = 30,
  ): Promise<
    Array<{
      type: 'click_drop' | 'impression_drop' | 'position_drop' | 'ctr_drop' | 'spike';
      severity: 'low' | 'medium' | 'high';
      metric: string;
      date: Date;
      change: number;
      baseline: number;
      current: number;
      affectedQueries?: string[];
    }>
  > {
    this.logger.log(`Detecting anomalies for connection: ${connectionId}`);

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - lookbackDays);

    // Fetch stored data
    const data = await this.gscDataRepository.find({
      where: {
        tenantId,
        projectId: connectionId,
        date: Between(startDate, endDate),
      },
      order: { date: 'DESC' },
    });

    const anomalies: any[] = [];

    // Group by date
    const dailyMetrics = this.groupByDate(data);
    const dates = Object.keys(dailyMetrics).sort();

    // Analyze each metric
    for (let i = 3; i < dates.length; i++) {
      const date = dates[i];
      const current = dailyMetrics[date];
      const baseline = this.calculateBaseline(
        dates.slice(i - 3, i).map(d => dailyMetrics[d]),
      );

      // Check for clicks drop
      if (baseline.clicks > 100 && current.clicks < baseline.clicks * 0.5) {
        anomalies.push({
          type: 'click_drop',
          severity: current.clicks < baseline.clicks * 0.3 ? 'high' : 'medium',
          metric: 'clicks',
          date: new Date(date),
          change: ((current.clicks - baseline.clicks) / baseline.clicks) * 100,
          baseline: baseline.clicks,
          current: current.clicks,
        });
      }

      // Check for clicks spike
      if (baseline.clicks > 10 && current.clicks > baseline.clicks * 2) {
        anomalies.push({
          type: 'spike',
          severity: 'low',
          metric: 'clicks',
          date: new Date(date),
          change: ((current.clicks - baseline.clicks) / baseline.clicks) * 100,
          baseline: baseline.clicks,
          current: current.clicks,
        });
      }

      // Check for position drop
      if (current.position > baseline.position + 5) {
        anomalies.push({
          type: 'position_drop',
          severity: current.position > baseline.position + 10 ? 'high' : 'medium',
          metric: 'position',
          date: new Date(date),
          change: current.position - baseline.position,
          baseline: baseline.position,
          current: current.position,
        });
      }

      // Check for CTR drop
      if (baseline.ctr > 1 && current.ctr < baseline.ctr * 0.7) {
        anomalies.push({
          type: 'ctr_drop',
          severity: 'medium',
          metric: 'ctr',
          date: new Date(date),
          change: ((current.ctr - baseline.ctr) / baseline.ctr) * 100,
          baseline: baseline.ctr,
          current: current.ctr,
        });
      }
    }

    return anomalies;
  }

  /**
   * Group data by date
   */
  private groupByDate(data: GSCData[]): Record<string, any> {
    const grouped: Record<string, any> = {};

    data.forEach(row => {
      const dateKey = row.date.toISOString().split('T')[0];
      if (!grouped[dateKey]) {
        grouped[dateKey] = {
          clicks: 0,
          impressions: 0,
          ctr: 0,
          position: 0,
          count: 0,
        };
      }

      grouped[dateKey].clicks += row.clicks;
      grouped[dateKey].impressions += row.impressions;
      grouped[dateKey].ctr += parseFloat(row.ctr.toString());
      grouped[dateKey].position += parseFloat(row.position.toString());
      grouped[dateKey].count += 1;
    });

    // Calculate averages
    Object.keys(grouped).forEach(date => {
      const metrics = grouped[date];
      metrics.ctr = metrics.count > 0 ? metrics.ctr / metrics.count : 0;
      metrics.position = metrics.count > 0 ? metrics.position / metrics.count : 0;
    });

    return grouped;
  }

  /**
   * Calculate baseline from historical data
   */
  private calculateBaseline(historicalData: any[]): any {
    if (historicalData.length === 0) {
      return { clicks: 0, impressions: 0, ctr: 0, position: 0 };
    }

    return {
      clicks: historicalData.reduce((sum, d) => sum + d.clicks, 0) / historicalData.length,
      impressions: historicalData.reduce((sum, d) => sum + d.impressions, 0) / historicalData.length,
      ctr: historicalData.reduce((sum, d) => sum + d.ctr, 0) / historicalData.length,
      position: historicalData.reduce((sum, d) => sum + d.position, 0) / historicalData.length,
    };
  }

  /**
   * Get top performing queries
   */
  async getTopQueries(
    connectionId: string,
    tenantId: string,
    dateRange: { start: string; end: string },
    limit: number = 100,
  ): Promise<any[]> {
    return this.gscDataRepository
      .createQueryBuilder('gsc')
      .select('gsc.query', 'query')
      .addSelect('SUM(gsc.clicks)', 'clicks')
      .addSelect('SUM(gsc.impressions)', 'impressions')
      .addSelect('AVG(gsc.ctr)', 'ctr')
      .addSelect('AVG(gsc.position)', 'position')
      .where('gsc.tenantId = :tenantId', { tenantId })
      .andWhere('gsc.projectId = :projectId', { projectId: connectionId })
      .andWhere('gsc.query IS NOT NULL')
      .andWhere('gsc.date BETWEEN :startDate AND :endDate', {
        startDate: dateRange.start,
        endDate: dateRange.end,
      })
      .groupBy('gsc.query')
      .orderBy('SUM(gsc.clicks)', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  /**
   * Get top performing pages
   */
  async getTopPages(
    connectionId: string,
    tenantId: string,
    dateRange: { start: string; end: string },
    limit: number = 100,
  ): Promise<any[]> {
    return this.gscDataRepository
      .createQueryBuilder('gsc')
      .select('gsc.url', 'page')
      .addSelect('SUM(gsc.clicks)', 'clicks')
      .addSelect('SUM(gsc.impressions)', 'impressions')
      .addSelect('AVG(gsc.ctr)', 'ctr')
      .addSelect('AVG(gsc.position)', 'position')
      .where('gsc.tenantId = :tenantId', { tenantId })
      .andWhere('gsc.projectId = :projectId', { projectId: connectionId })
      .andWhere('gsc.date BETWEEN :startDate AND :endDate', {
        startDate: dateRange.start,
        endDate: dateRange.end,
      })
      .groupBy('gsc.url')
      .orderBy('SUM(gsc.clicks)', 'DESC')
      .limit(limit)
      .getRawMany();
  }
}
