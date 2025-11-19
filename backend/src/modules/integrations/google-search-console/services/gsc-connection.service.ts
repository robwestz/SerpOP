import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';
import { GSCConnection, GSCConnectionStatus } from '../entities/gsc-connection.entity';
import { GSCSyncJob, GSCSyncJobStatus, GSCSyncJobType } from '../entities/gsc-sync-job.entity';
import {
  CreateGSCConnectionDto,
  UpdateGSCConnectionDto,
  TestConnectionResponseDto,
  TriggerSyncDto,
} from '../dto/gsc-connection.dto';
import { OAuthService } from '../../oauth/oauth.service';
import { OAuthProvider } from '../../oauth/entities/oauth-connection.entity';
import axios from 'axios';

/**
 * Google Search Console Connection Service
 * Handles CRUD operations for GSC connections, testing, and sync management
 */
@Injectable()
export class GSCConnectionService {
  private readonly logger = new Logger(GSCConnectionService.name);
  private readonly GSC_API_BASE = 'https://searchconsole.googleapis.com/v1';
  private readonly WEBMASTERS_API = 'https://www.googleapis.com/webmasters/v3';

  constructor(
    @InjectRepository(GSCConnection)
    private connectionRepository: Repository<GSCConnection>,
    @InjectRepository(GSCSyncJob)
    private syncJobRepository: Repository<GSCSyncJob>,
    private oauthService: OAuthService,
  ) {}

  /**
   * Get all connections for a tenant
   */
  async getConnections(
    tenantId: string,
    userId?: string,
    includeInactive: boolean = false,
  ): Promise<GSCConnection[]> {
    this.logger.log(`Fetching GSC connections for tenant: ${tenantId}`);

    const where: FindOptionsWhere<GSCConnection> = { tenantId };

    if (userId) {
      where.userId = userId;
    }

    if (!includeInactive) {
      where.status = GSCConnectionStatus.ACTIVE;
    }

    const connections = await this.connectionRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });

    this.logger.log(`Found ${connections.length} GSC connections`);
    return connections;
  }

  /**
   * Get a specific connection by ID
   */
  async getConnection(
    connectionId: string,
    tenantId: string,
  ): Promise<GSCConnection> {
    this.logger.log(`Fetching GSC connection: ${connectionId}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new NotFoundException(`GSC connection not found: ${connectionId}`);
    }

    return connection;
  }

  /**
   * Create a new GSC connection
   */
  async createConnection(
    tenantId: string,
    userId: string,
    dto: CreateGSCConnectionDto,
  ): Promise<GSCConnection> {
    this.logger.log(`Creating GSC connection for site: ${dto.siteUrl}`);

    // Check for duplicate site URL
    const existing = await this.connectionRepository.findOne({
      where: {
        tenantId,
        siteUrl: dto.siteUrl,
        status: GSCConnectionStatus.ACTIVE,
      },
    });

    if (existing) {
      throw new ConflictException(
        `Active connection already exists for site: ${dto.siteUrl}`,
      );
    }

    // Verify OAuth connection if provided
    let oauthConnectionId = dto.oauthConnectionId;
    if (!oauthConnectionId) {
      try {
        const oauthConnection = await this.oauthService.getConnection(
          userId,
          tenantId,
          OAuthProvider.GOOGLE_SEARCH_CONSOLE,
        );
        oauthConnectionId = oauthConnection.id;
      } catch (error) {
        throw new BadRequestException(
          'No OAuth connection found. Please authenticate with Google first.',
        );
      }
    }

    // Create connection
    const connection = this.connectionRepository.create({
      tenantId,
      userId,
      name: dto.name || this.generateConnectionName(dto.siteUrl),
      siteUrl: dto.siteUrl,
      oauthConnectionId,
      autoSync: dto.autoSync || false,
      syncFrequency: dto.syncFrequency || 'daily',
      status: GSCConnectionStatus.PENDING,
      config: dto.config || {
        dimensions: ['query', 'page', 'date', 'country', 'device'],
        searchType: 'web',
        rowLimit: 25000,
        dataRetentionDays: 16 * 30, // 16 months
      },
      metadata: {},
    });

    const saved = await this.connectionRepository.save(connection);

    // Test connection automatically
    try {
      await this.testConnection(saved.id, tenantId, userId);
    } catch (error) {
      this.logger.warn(
        `Failed to test connection during creation: ${error.message}`,
      );
      // Don't fail creation, just log the warning
    }

    this.logger.log(`GSC connection created: ${saved.id}`);
    return saved;
  }

  /**
   * Update a GSC connection
   */
  async updateConnection(
    connectionId: string,
    tenantId: string,
    userId: string,
    dto: UpdateGSCConnectionDto,
  ): Promise<GSCConnection> {
    this.logger.log(`Updating GSC connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    // Verify ownership
    if (connection.userId !== userId) {
      throw new BadRequestException('You do not have permission to update this connection');
    }

    // Update fields
    if (dto.name !== undefined) connection.name = dto.name;
    if (dto.siteUrl !== undefined) connection.siteUrl = dto.siteUrl;
    if (dto.autoSync !== undefined) connection.autoSync = dto.autoSync;
    if (dto.syncFrequency !== undefined) connection.syncFrequency = dto.syncFrequency;
    if (dto.config !== undefined) {
      connection.config = { ...connection.config, ...dto.config };
    }
    if (dto.status !== undefined) {
      connection.status = dto.status as GSCConnectionStatus;
    }

    const updated = await this.connectionRepository.save(connection);

    this.logger.log(`GSC connection updated: ${connectionId}`);
    return updated;
  }

  /**
   * Delete a GSC connection
   */
  async deleteConnection(
    connectionId: string,
    tenantId: string,
    userId: string,
  ): Promise<void> {
    this.logger.log(`Deleting GSC connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    // Verify ownership
    if (connection.userId !== userId) {
      throw new BadRequestException('You do not have permission to delete this connection');
    }

    // Soft delete by setting status to inactive
    connection.status = GSCConnectionStatus.INACTIVE;
    await this.connectionRepository.save(connection);

    // Or hard delete if preferred
    // await this.connectionRepository.delete(connectionId);

    this.logger.log(`GSC connection deleted: ${connectionId}`);
  }

  /**
   * Test connection health
   */
  async testConnection(
    connectionId: string,
    tenantId: string,
    userId: string,
  ): Promise<TestConnectionResponseDto> {
    this.logger.log(`Testing GSC connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    try {
      // Get OAuth token
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      // Test 1: Verify site access
      const client = axios.create({
        baseURL: this.WEBMASTERS_API,
        headers: {
          Authorization: `Bearer ${oauthConnection.accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      // List sites to verify access
      const sitesResponse = await client.get('/sites');
      const sites = sitesResponse.data.siteEntry || [];

      // Find our site
      const siteEntry = sites.find(
        (s: any) =>
          s.siteUrl === connection.siteUrl ||
          s.siteUrl.replace(/\/$/, '') === connection.siteUrl.replace(/\/$/, ''),
      );

      if (!siteEntry) {
        throw new Error(
          `Site ${connection.siteUrl} not found in your Search Console account`,
        );
      }

      // Test 2: Verify permissions by attempting to fetch some data
      try {
        const testDate = new Date();
        testDate.setDate(testDate.getDate() - 7);
        const testStartDate = testDate.toISOString().split('T')[0];
        const testEndDate = new Date().toISOString().split('T')[0];

        await client.post(
          `/sites/${encodeURIComponent(connection.siteUrl)}/searchAnalytics/query`,
          {
            startDate: testStartDate,
            endDate: testEndDate,
            dimensions: ['query'],
            rowLimit: 1,
          },
        );
      } catch (error) {
        if (error.response?.status === 403) {
          throw new Error('Insufficient permissions for this site');
        }
        // Other errors are acceptable for testing
      }

      // Update connection status
      connection.status = GSCConnectionStatus.ACTIVE;
      connection.lastTestedAt = new Date();
      connection.lastError = null;
      connection.metadata = {
        ...connection.metadata,
        siteProperties: siteEntry,
        permissionLevel: siteEntry.permissionLevel,
        verifiedUrls: [connection.siteUrl],
        lastChecked: new Date(),
      };

      await this.connectionRepository.save(connection);

      this.logger.log(`GSC connection test successful: ${connectionId}`);

      return {
        healthy: true,
        message: 'Connection is healthy and accessible',
        details: {
          siteUrl: connection.siteUrl,
          accessible: true,
          permissionLevel: siteEntry.permissionLevel,
          verifiedUrls: [connection.siteUrl],
          lastChecked: new Date(),
        },
      };
    } catch (error) {
      this.logger.error(
        `GSC connection test failed: ${error.message}`,
        error.stack,
      );

      // Update connection status
      connection.status = GSCConnectionStatus.ERROR;
      connection.lastTestedAt = new Date();
      connection.lastError = error.message;
      await this.connectionRepository.save(connection);

      return {
        healthy: false,
        message: 'Connection test failed',
        error: error.message,
      };
    }
  }

  /**
   * Trigger a sync job for a connection
   */
  async triggerSync(
    connectionId: string,
    tenantId: string,
    userId: string,
    dto?: TriggerSyncDto,
  ): Promise<GSCSyncJob> {
    this.logger.log(`Triggering sync for GSC connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    // Verify ownership
    if (connection.userId !== userId) {
      throw new BadRequestException('You do not have permission to sync this connection');
    }

    // Verify connection is healthy
    if (connection.status !== GSCConnectionStatus.ACTIVE) {
      throw new BadRequestException(
        'Connection is not active. Please test the connection first.',
      );
    }

    // Check for existing running job
    const runningJob = await this.syncJobRepository.findOne({
      where: {
        connectionId,
        status: GSCSyncJobStatus.RUNNING,
      },
    });

    if (runningJob) {
      throw new ConflictException(
        'A sync job is already running for this connection',
      );
    }

    // Determine date range
    const endDate = dto?.endDate
      ? new Date(dto.endDate)
      : new Date();

    let startDate: Date;
    if (dto?.startDate) {
      startDate = new Date(dto.startDate);
    } else if (connection.lastSuccessfulSyncAt) {
      startDate = new Date(connection.lastSuccessfulSyncAt);
      startDate.setDate(startDate.getDate() + 1); // Start from next day
    } else {
      // Initial sync: get last 16 months
      startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 16);
    }

    // Create sync job
    const syncJob = this.syncJobRepository.create({
      tenantId,
      connectionId,
      type: dto?.type as GSCSyncJobType || GSCSyncJobType.MANUAL,
      status: GSCSyncJobStatus.PENDING,
      startDate,
      endDate,
      config: {
        dimensions: dto?.dimensions || connection.config?.dimensions || ['query', 'page', 'date'],
        searchType: connection.config?.searchType || 'web',
        rowLimit: connection.config?.rowLimit || 25000,
      },
      metadata: {
        triggeredBy: userId,
        batchCount: 0,
        currentBatch: 0,
        apiCalls: 0,
      },
    });

    const saved = await this.syncJobRepository.save(syncJob);

    this.logger.log(`Sync job created: ${saved.id}`);
    return saved;
  }

  /**
   * Get sync job status
   */
  async getSyncJob(
    jobId: string,
    tenantId: string,
  ): Promise<GSCSyncJob> {
    this.logger.log(`Fetching sync job: ${jobId}`);

    const job = await this.syncJobRepository.findOne({
      where: { id: jobId, tenantId },
      relations: ['connection'],
    });

    if (!job) {
      throw new NotFoundException(`Sync job not found: ${jobId}`);
    }

    return job;
  }

  /**
   * Get all sync jobs for a connection
   */
  async getConnectionSyncJobs(
    connectionId: string,
    tenantId: string,
    limit: number = 10,
  ): Promise<GSCSyncJob[]> {
    return this.syncJobRepository.find({
      where: { connectionId, tenantId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
  }

  /**
   * Get connection statistics
   */
  async getConnectionStats(
    connectionId: string,
    tenantId: string,
  ): Promise<{
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    averageDuration: number;
    lastSyncDate: Date | null;
    dataHealth: string;
    failureRate: number;
  }> {
    const connection = await this.getConnection(connectionId, tenantId);

    const jobs = await this.syncJobRepository.find({
      where: { connectionId },
      order: { createdAt: 'DESC' },
      take: 100,
    });

    const completedJobs = jobs.filter(j => j.status === GSCSyncJobStatus.COMPLETED);
    const failedJobs = jobs.filter(j => j.status === GSCSyncJobStatus.FAILED);

    const avgDuration = completedJobs.length > 0
      ? completedJobs.reduce((sum, j) => sum + j.getDuration(), 0) / completedJobs.length
      : 0;

    const failureRate = connection.getFailureRate();
    const dataHealth = this.calculateDataHealth(connection, completedJobs);

    return {
      totalSyncs: connection.totalSyncs,
      successfulSyncs: completedJobs.length,
      failedSyncs: failedJobs.length,
      averageDuration: Math.round(avgDuration),
      lastSyncDate: connection.lastSyncAt,
      dataHealth,
      failureRate,
    };
  }

  /**
   * Generate a connection name from site URL
   */
  private generateConnectionName(siteUrl: string): string {
    try {
      const url = new URL(siteUrl);
      return url.hostname.replace('www.', '');
    } catch {
      return siteUrl;
    }
  }

  /**
   * Calculate data health score
   */
  private calculateDataHealth(
    connection: GSCConnection,
    recentJobs: GSCSyncJob[],
  ): string {
    // Check if last sync was successful
    if (connection.status !== GSCConnectionStatus.ACTIVE) {
      return 'poor';
    }

    // Check last sync date
    if (!connection.lastSuccessfulSyncAt) {
      return 'no-data';
    }

    const daysSinceLastSync = Math.floor(
      (Date.now() - new Date(connection.lastSuccessfulSyncAt).getTime()) /
        (1000 * 60 * 60 * 24),
    );

    // Check failure rate
    const failureRate = connection.getFailureRate();

    if (daysSinceLastSync > 7 || failureRate > 50) {
      return 'poor';
    } else if (daysSinceLastSync > 3 || failureRate > 20) {
      return 'fair';
    } else if (daysSinceLastSync <= 2 && failureRate < 10) {
      return 'excellent';
    } else {
      return 'good';
    }
  }

  /**
   * Get available sites from GSC for a user
   */
  async getAvailableSites(
    userId: string,
    tenantId: string,
  ): Promise<Array<{ siteUrl: string; permissionLevel: string }>> {
    this.logger.log(`Fetching available GSC sites for user: ${userId}`);

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      const response = await axios.get(`${this.WEBMASTERS_API}/sites`, {
        headers: {
          Authorization: `Bearer ${oauthConnection.accessToken}`,
        },
      });

      return (response.data.siteEntry || []).map((site: any) => ({
        siteUrl: site.siteUrl,
        permissionLevel: site.permissionLevel,
      }));
    } catch (error) {
      this.logger.error(
        `Failed to fetch available sites: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch available sites');
    }
  }
}
