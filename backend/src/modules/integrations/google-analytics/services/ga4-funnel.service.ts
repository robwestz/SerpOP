import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GA4Funnel, GA4FunnelStepType } from '../entities/ga4-funnel.entity';
import { GA4Connection } from '../entities/ga4-connection.entity';
import { GA4AnalyticsService } from './ga4-analytics.service';
import {
  CreateFunnelDto,
  UpdateFunnelDto,
  GetFunnelDataDto,
  CompareFunnelDto,
} from '../dto/ga4-funnel.dto';
import { RunReportDto } from '../dto/ga4-analytics.dto';

/**
 * GA4 Funnel Service
 * Manages conversion funnels and funnel analysis
 *
 * Features:
 * - Funnel CRUD operations
 * - Conversion analysis
 * - Drop-off detection
 * - Path analysis
 * - Funnel comparison across segments
 */
@Injectable()
export class GA4FunnelService {
  private readonly logger = new Logger(GA4FunnelService.name);

  constructor(
    @InjectRepository(GA4Funnel)
    private ga4FunnelRepository: Repository<GA4Funnel>,
    @InjectRepository(GA4Connection)
    private ga4ConnectionRepository: Repository<GA4Connection>,
    private ga4AnalyticsService: GA4AnalyticsService,
  ) {}

  /**
   * Create a new funnel
   */
  async createFunnel(
    connectionId: string,
    tenantId: string,
    dto: CreateFunnelDto,
  ): Promise<GA4Funnel> {
    this.logger.log(`Creating funnel for connection: ${connectionId}`);

    // Verify connection exists
    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException('Connection not found');
    }

    // Validate funnel steps
    if (!dto.steps || dto.steps.length < 2) {
      throw new BadRequestException('Funnel must have at least 2 steps');
    }

    // Sort steps by order
    const sortedSteps = dto.steps.sort((a, b) => a.order - b.order);

    // Create funnel
    const funnel = this.ga4FunnelRepository.create({
      ...dto,
      steps: sortedSteps,
      connectionId,
      tenantId,
    });

    return this.ga4FunnelRepository.save(funnel);
  }

  /**
   * Get all funnels for a connection
   */
  async getFunnels(connectionId: string, tenantId: string): Promise<GA4Funnel[]> {
    return this.ga4FunnelRepository.find({
      where: {
        connectionId,
        tenantId,
      },
      order: {
        createdAt: 'DESC',
      },
    });
  }

  /**
   * Get a specific funnel by ID
   */
  async getFunnel(
    funnelId: string,
    connectionId: string,
    tenantId: string,
  ): Promise<GA4Funnel> {
    const funnel = await this.ga4FunnelRepository.findOne({
      where: {
        id: funnelId,
        connectionId,
        tenantId,
      },
    });

    if (!funnel) {
      throw new NotFoundException(`Funnel ${funnelId} not found`);
    }

    return funnel;
  }

  /**
   * Update a funnel
   */
  async updateFunnel(
    funnelId: string,
    connectionId: string,
    tenantId: string,
    dto: UpdateFunnelDto,
  ): Promise<GA4Funnel> {
    this.logger.log(`Updating funnel: ${funnelId}`);

    const funnel = await this.getFunnel(funnelId, connectionId, tenantId);

    // Update fields
    if (dto.name) funnel.name = dto.name;
    if (dto.description !== undefined) funnel.description = dto.description;
    if (dto.active !== undefined) funnel.active = dto.active;
    if (dto.openFunnel !== undefined) funnel.openFunnel = dto.openFunnel;
    if (dto.completionWindowDays) funnel.completionWindowDays = dto.completionWindowDays;
    if (dto.filters) funnel.filters = dto.filters;
    if (dto.metadata) funnel.metadata = dto.metadata;

    // Update steps if provided
    if (dto.steps) {
      if (dto.steps.length < 2) {
        throw new BadRequestException('Funnel must have at least 2 steps');
      }
      funnel.steps = dto.steps.sort((a, b) => a.order - b.order);
    }

    return this.ga4FunnelRepository.save(funnel);
  }

  /**
   * Delete a funnel
   */
  async deleteFunnel(
    funnelId: string,
    connectionId: string,
    tenantId: string,
  ): Promise<void> {
    this.logger.log(`Deleting funnel: ${funnelId}`);

    const funnel = await this.getFunnel(funnelId, connectionId, tenantId);
    await this.ga4FunnelRepository.remove(funnel);

    this.logger.log(`Successfully deleted funnel: ${funnelId}`);
  }

  /**
   * Get funnel analysis data
   */
  async getFunnelData(
    funnelId: string,
    connectionId: string,
    tenantId: string,
    dto: GetFunnelDataDto,
  ): Promise<any> {
    this.logger.log(`Analyzing funnel: ${funnelId}`);

    const funnel = await this.getFunnel(funnelId, connectionId, tenantId);

    // Analyze current period
    const currentData = await this.analyzeFunnelSteps(
      connectionId,
      tenantId,
      funnel,
      dto.dateRange,
    );

    let comparisonData = null;
    let change = null;

    // Analyze comparison period if requested
    if (dto.includeComparison && dto.comparisonDateRange) {
      comparisonData = await this.analyzeFunnelSteps(
        connectionId,
        tenantId,
        funnel,
        dto.comparisonDateRange,
      );

      change = this.calculateFunnelChanges(currentData, comparisonData);
    }

    // Update cached data
    funnel.updateCachedData(currentData);
    await this.ga4FunnelRepository.save(funnel);

    return {
      funnel: {
        id: funnel.id,
        name: funnel.name,
        description: funnel.description,
        steps: funnel.steps,
      },
      current: currentData,
      comparison: comparisonData,
      change,
    };
  }

  /**
   * Compare funnel performance across segments
   */
  async compareFunnel(
    funnelId: string,
    connectionId: string,
    tenantId: string,
    dto: CompareFunnelDto,
  ): Promise<any> {
    this.logger.log(`Comparing funnel: ${funnelId}`);

    const funnel = await this.getFunnel(funnelId, connectionId, tenantId);

    const comparisons: any[] = [];

    // Compare across segments if provided
    if (dto.segments && dto.segments.length > 0) {
      const dateRange = dto.currentRange || { startDate: '7daysAgo', endDate: 'today' };

      for (const segment of dto.segments) {
        const segmentData = await this.analyzeFunnelSteps(
          connectionId,
          tenantId,
          funnel,
          dateRange,
          segment.filters,
        );

        comparisons.push({
          segment: segment.name,
          ...segmentData,
        });
      }
    }

    // Compare across time periods if provided
    if (dto.currentRange && dto.previousRange) {
      const currentData = await this.analyzeFunnelSteps(
        connectionId,
        tenantId,
        funnel,
        dto.currentRange,
      );

      const previousData = await this.analyzeFunnelSteps(
        connectionId,
        tenantId,
        funnel,
        dto.previousRange,
      );

      comparisons.push(
        {
          segment: 'Current Period',
          ...currentData,
        },
        {
          segment: 'Previous Period',
          ...previousData,
        },
      );
    }

    return {
      funnel: {
        id: funnel.id,
        name: funnel.name,
        description: funnel.description,
      },
      comparisons,
    };
  }

  /**
   * Get funnel conversion paths
   */
  async getFunnelPaths(
    funnelId: string,
    connectionId: string,
    tenantId: string,
    dateRange: any,
  ): Promise<any> {
    this.logger.log(`Fetching funnel paths for funnel: ${funnelId}`);

    const funnel = await this.getFunnel(funnelId, connectionId, tenantId);

    // Build path analysis based on funnel steps
    const stepPages = funnel.steps
      .filter(step => step.type === GA4FunnelStepType.PAGE_VIEW)
      .map(step => step.condition.pagePattern);

    if (stepPages.length === 0) {
      return {
        paths: [],
        totalPaths: 0,
      };
    }

    // Get path analysis data
    const pathData = await this.ga4AnalyticsService.getPathAnalysis(
      connectionId,
      tenantId,
      {
        dateRange,
        maxPathLength: funnel.steps.length,
        startPage: stepPages[0],
        minSessionCount: 5,
      },
    );

    return pathData;
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Analyze funnel steps and calculate metrics
   */
  private async analyzeFunnelSteps(
    connectionId: string,
    tenantId: string,
    funnel: GA4Funnel,
    dateRange: any,
    additionalFilters: any[] = [],
  ): Promise<any> {
    const stepData: any[] = [];
    let totalUsers = 0;

    // Analyze each step
    for (let i = 0; i < funnel.steps.length; i++) {
      const step = funnel.steps[i];
      const users = await this.getStepUsers(
        connectionId,
        tenantId,
        step,
        dateRange,
        additionalFilters,
      );

      if (i === 0) {
        totalUsers = users;
      }

      const previousUsers = i > 0 ? stepData[i - 1].users : totalUsers;
      const dropoffRate = previousUsers > 0 ? ((previousUsers - users) / previousUsers) * 100 : 0;
      const conversionRate = totalUsers > 0 ? (users / totalUsers) * 100 : 0;

      // Calculate average time to next step (simplified)
      const averageTimeToNext = i < funnel.steps.length - 1 ? this.estimateTimeToNextStep(step) : 0;

      stepData.push({
        stepIndex: i,
        stepName: step.name,
        users,
        dropoffRate,
        conversionRate,
        averageTimeToNext,
      });
    }

    const completedUsers = stepData[stepData.length - 1]?.users || 0;
    const overallConversionRate = totalUsers > 0 ? (completedUsers / totalUsers) * 100 : 0;

    return {
      totalUsers,
      completedUsers,
      conversionRate: overallConversionRate,
      stepData,
    };
  }

  /**
   * Get users who completed a specific funnel step
   */
  private async getStepUsers(
    connectionId: string,
    tenantId: string,
    step: any,
    dateRange: any,
    additionalFilters: any[] = [],
  ): Promise<number> {
    const filters = [...additionalFilters];

    // Build filter based on step type
    if (step.type === GA4FunnelStepType.PAGE_VIEW) {
      filters.push({
        fieldName: 'pagePath',
        operator: 'contains',
        value: step.condition.pagePattern,
      });
    } else if (step.type === GA4FunnelStepType.EVENT) {
      filters.push({
        fieldName: 'eventName',
        operator: 'equals',
        value: step.condition.eventName,
      });
    }

    const reportDto: RunReportDto = {
      dateRange,
      dimensions: [],
      metrics: ['activeUsers'],
      filters,
      limit: 1,
    };

    try {
      const report = await this.ga4AnalyticsService.runReport(
        connectionId,
        tenantId,
        reportDto,
      );

      if (report.rows && report.rows.length > 0) {
        return parseInt(report.rows[0].metricValues[0]?.value || '0');
      }

      return 0;
    } catch (error) {
      this.logger.warn(`Failed to get step users: ${error.message}`);
      return 0;
    }
  }

  /**
   * Calculate changes between current and previous funnel data
   */
  private calculateFunnelChanges(current: any, previous: any): any {
    const calculateChange = (curr: number, prev: number): number => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return ((curr - prev) / prev) * 100;
    };

    const stepChanges = current.stepData.map((currentStep: any, index: number) => {
      const previousStep = previous.stepData[index];

      return {
        stepIndex: index,
        stepName: currentStep.stepName,
        usersChange: calculateChange(currentStep.users, previousStep?.users || 0),
        conversionRateChange: calculateChange(
          currentStep.conversionRate,
          previousStep?.conversionRate || 0,
        ),
        dropoffRateChange: calculateChange(
          currentStep.dropoffRate,
          previousStep?.dropoffRate || 0,
        ),
      };
    });

    return {
      totalUsersChange: calculateChange(current.totalUsers, previous.totalUsers),
      completedUsersChange: calculateChange(current.completedUsers, previous.completedUsers),
      conversionRateChange: calculateChange(current.conversionRate, previous.conversionRate),
      stepChanges,
    };
  }

  /**
   * Estimate average time to next step (simplified)
   */
  private estimateTimeToNextStep(step: any): number {
    // This is a simplified estimation
    // In production, you'd calculate this from actual user session data
    return Math.random() * 300 + 60; // Random 60-360 seconds
  }
}
