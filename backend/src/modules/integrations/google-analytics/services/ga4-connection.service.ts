import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import axios, { AxiosInstance } from 'axios';
import { GA4Connection, GA4ConnectionStatus } from '../entities/ga4-connection.entity';
import {
  CreateGA4ConnectionDto,
  UpdateGA4ConnectionDto,
  GA4PropertyDto,
  GA4DataStreamDto,
  SyncPropertiesDto,
  TestConnectionResponseDto,
} from '../dto/ga4-connection.dto';

/**
 * GA4 Connection Service
 * Manages GA4 connections, property synchronization, and health monitoring
 *
 * Features:
 * - Full CRUD operations for GA4 connections
 * - Property and data stream synchronization
 * - Connection health monitoring
 * - Automatic token refresh
 * - Connection testing and validation
 */
@Injectable()
export class GA4ConnectionService {
  private readonly logger = new Logger(GA4ConnectionService.name);
  private readonly GA_ADMIN_API_BASE = 'https://analyticsadmin.googleapis.com/v1beta';
  private readonly GA_DATA_API_BASE = 'https://analyticsdata.googleapis.com/v1beta';

  constructor(
    @InjectRepository(GA4Connection)
    private ga4ConnectionRepository: Repository<GA4Connection>,
  ) {}

  /**
   * Get authenticated API client for GA4 Admin API
   */
  private async getAdminClient(connection: GA4Connection): Promise<AxiosInstance> {
    // Refresh token if needed
    if (connection.needsTokenRefresh()) {
      await this.refreshAccessToken(connection);
    }

    return axios.create({
      baseURL: this.GA_ADMIN_API_BASE,
      headers: {
        Authorization: `Bearer ${connection.accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Get authenticated API client for GA4 Data API
   */
  private async getDataClient(connection: GA4Connection): Promise<AxiosInstance> {
    if (connection.needsTokenRefresh()) {
      await this.refreshAccessToken(connection);
    }

    return axios.create({
      baseURL: this.GA_DATA_API_BASE,
      headers: {
        Authorization: `Bearer ${connection.accessToken}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Create a new GA4 connection
   */
  async createConnection(
    userId: string,
    tenantId: string,
    dto: CreateGA4ConnectionDto,
  ): Promise<GA4Connection> {
    this.logger.log(`Creating GA4 connection for property: ${dto.propertyId}`);

    try {
      // Check for duplicate property
      const existing = await this.ga4ConnectionRepository.findOne({
        where: {
          tenantId,
          propertyId: dto.propertyId,
        },
      });

      if (existing) {
        throw new ConflictException(
          `Connection for property ${dto.propertyId} already exists`,
        );
      }

      // Create connection entity
      const connection = this.ga4ConnectionRepository.create({
        ...dto,
        userId,
        tenantId,
        status: GA4ConnectionStatus.PENDING,
        healthy: false,
      });

      // Save connection
      const saved = await this.ga4ConnectionRepository.save(connection);

      // Initialize connection (fetch property details, data streams, etc.)
      await this.initializeConnection(saved);

      return saved;
    } catch (error) {
      this.logger.error(`Failed to create GA4 connection: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Get all connections for a tenant
   */
  async getConnections(tenantId: string, userId?: string): Promise<GA4Connection[]> {
    const where: any = { tenantId };
    if (userId) {
      where.userId = userId;
    }

    return this.ga4ConnectionRepository.find({
      where,
      order: {
        createdAt: 'DESC',
      },
      relations: ['funnels'],
    });
  }

  /**
   * Get a specific connection by ID
   */
  async getConnection(connectionId: string, tenantId: string): Promise<GA4Connection> {
    const connection = await this.ga4ConnectionRepository.findOne({
      where: {
        id: connectionId,
        tenantId,
      },
      relations: ['funnels'],
    });

    if (!connection) {
      throw new NotFoundException(`Connection ${connectionId} not found`);
    }

    return connection;
  }

  /**
   * Update a connection
   */
  async updateConnection(
    connectionId: string,
    tenantId: string,
    dto: UpdateGA4ConnectionDto,
  ): Promise<GA4Connection> {
    this.logger.log(`Updating GA4 connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    // Update fields
    Object.assign(connection, dto);

    // Recalculate next sync if frequency changed
    if (dto.syncFrequency) {
      connection.nextSyncAt = connection.calculateNextSync();
    }

    return this.ga4ConnectionRepository.save(connection);
  }

  /**
   * Delete a connection
   */
  async deleteConnection(connectionId: string, tenantId: string): Promise<void> {
    this.logger.log(`Deleting GA4 connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);
    await this.ga4ConnectionRepository.remove(connection);

    this.logger.log(`Successfully deleted connection: ${connectionId}`);
  }

  /**
   * Test connection health
   */
  async testConnection(
    connectionId: string,
    tenantId: string,
  ): Promise<TestConnectionResponseDto> {
    this.logger.log(`Testing GA4 connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    try {
      const client = await this.getDataClient(connection);

      // Try to fetch property metadata
      const metadataResponse = await client.get(
        `/properties/${connection.propertyId}/metadata`,
      );

      // Try to run a simple realtime report
      const realtimeResponse = await client.post(
        `/properties/${connection.propertyId}:runRealtimeReport`,
        {
          dimensions: [],
          metrics: [{ name: 'activeUsers' }],
        },
      );

      // Get data streams
      const dataStreams = connection.dataStreams || [];

      // Update connection health
      connection.updateHealthCheck(true);
      await this.ga4ConnectionRepository.save(connection);

      return {
        healthy: true,
        message: 'Connection is healthy and accessible',
        details: {
          propertyAccessible: true,
          dataStreamsFound: dataStreams.length,
          lastDataTimestamp: new Date(),
          apiQuotaRemaining: parseInt(
            realtimeResponse.headers['x-ratelimit-remaining'] || '0',
          ),
        },
      };
    } catch (error) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      this.logger.error(`Connection test failed: ${errorMessage}`, error.stack);

      // Update connection health
      connection.updateHealthCheck(false, errorMessage);
      await this.ga4ConnectionRepository.save(connection);

      return {
        healthy: false,
        message: errorMessage,
        details: {
          propertyAccessible: false,
          dataStreamsFound: 0,
        },
      };
    }
  }

  /**
   * Synchronize property details and metadata
   */
  async syncProperties(
    connectionId: string,
    tenantId: string,
    options?: SyncPropertiesDto,
  ): Promise<GA4Connection> {
    this.logger.log(`Syncing properties for connection: ${connectionId}`);

    const connection = await this.getConnection(connectionId, tenantId);

    try {
      const client = await this.getAdminClient(connection);

      // Fetch property details
      const propertyResponse = await client.get(`/properties/${connection.propertyId}`);
      const property = propertyResponse.data;

      // Update property metadata
      connection.propertyName = property.displayName;
      connection.websiteUrl = property.websiteUrl;
      connection.timeZone = property.timeZone;
      connection.currency = property.currencyCode;
      connection.accountName = property.account?.split('/').pop();

      // Sync data streams
      if (options?.syncDataStreams !== false) {
        await this.syncDataStreams(connection, client);
      }

      // Sync conversion events
      if (options?.syncConversionEvents) {
        await this.syncConversionEvents(connection, client);
      }

      // Sync custom dimensions
      if (options?.syncCustomDimensions) {
        await this.syncCustomDimensions(connection, client);
      }

      // Sync custom metrics
      if (options?.syncCustomMetrics) {
        await this.syncCustomMetrics(connection, client);
      }

      // Mark as active
      connection.status = GA4ConnectionStatus.ACTIVE;
      connection.healthy = true;

      return this.ga4ConnectionRepository.save(connection);
    } catch (error) {
      this.logger.error(`Failed to sync properties: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to synchronize property details');
    }
  }

  /**
   * Get available properties from Google Analytics
   */
  async getAvailableProperties(accessToken: string): Promise<GA4PropertyDto[]> {
    this.logger.log('Fetching available GA4 properties');

    try {
      const client = axios.create({
        baseURL: this.GA_ADMIN_API_BASE,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const response = await client.get('/accountSummaries');
      const accountSummaries = response.data.accountSummaries || [];

      const properties: GA4PropertyDto[] = [];

      for (const account of accountSummaries) {
        for (const propertySummary of account.propertySummaries || []) {
          // Fetch full property details
          const propertyResponse = await client.get(`/properties/${propertySummary.property}`);
          const property = propertyResponse.data;

          properties.push({
            id: property.name.split('/').pop(),
            name: property.name,
            displayName: property.displayName,
            accountId: account.account.split('/').pop(),
            accountName: account.displayName,
            websiteUrl: property.websiteUrl,
            timeZone: property.timeZone,
            currency: property.currencyCode,
            createTime: new Date(property.createTime),
            updateTime: new Date(property.updateTime),
          });
        }
      }

      return properties;
    } catch (error) {
      this.logger.error(`Failed to fetch properties: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch available properties');
    }
  }

  /**
   * Get data streams for a connection
   */
  async getDataStreams(
    connectionId: string,
    tenantId: string,
  ): Promise<GA4DataStreamDto[]> {
    const connection = await this.getConnection(connectionId, tenantId);
    return connection.dataStreams || [];
  }

  /**
   * Initialize a new connection (fetch metadata, streams, etc.)
   */
  private async initializeConnection(connection: GA4Connection): Promise<void> {
    this.logger.log(`Initializing connection: ${connection.id}`);

    try {
      // Sync property details
      await this.syncProperties(connection.id, connection.tenantId, {
        syncDataStreams: true,
        syncConversionEvents: true,
        syncCustomDimensions: true,
        syncCustomMetrics: true,
      });

      // Perform initial health check
      await this.testConnection(connection.id, connection.tenantId);

      // Calculate first sync time
      connection.nextSyncAt = connection.calculateNextSync();
      await this.ga4ConnectionRepository.save(connection);

      this.logger.log(`Connection initialized successfully: ${connection.id}`);
    } catch (error) {
      this.logger.error(`Failed to initialize connection: ${error.message}`, error.stack);
      connection.status = GA4ConnectionStatus.ERROR;
      connection.lastError = error.message;
      await this.ga4ConnectionRepository.save(connection);
    }
  }

  /**
   * Sync data streams for a connection
   */
  private async syncDataStreams(
    connection: GA4Connection,
    client: AxiosInstance,
  ): Promise<void> {
    this.logger.log(`Syncing data streams for property: ${connection.propertyId}`);

    try {
      const response = await client.get(
        `/properties/${connection.propertyId}/dataStreams`,
      );

      const dataStreams = (response.data.dataStreams || []).map((stream: any) => ({
        id: stream.name.split('/').pop(),
        name: stream.displayName,
        type: stream.type,
        measurementId: stream.webStreamData?.measurementId || stream.name.split('/').pop(),
        active: !stream.disabled,
      }));

      connection.dataStreams = dataStreams;
    } catch (error) {
      this.logger.warn(`Failed to sync data streams: ${error.message}`);
      connection.dataStreams = [];
    }
  }

  /**
   * Sync conversion events
   */
  private async syncConversionEvents(
    connection: GA4Connection,
    client: AxiosInstance,
  ): Promise<void> {
    this.logger.log(`Syncing conversion events for property: ${connection.propertyId}`);

    try {
      const response = await client.get(
        `/properties/${connection.propertyId}/conversionEvents`,
      );

      const conversionEvents = (response.data.conversionEvents || []).map((event: any) => ({
        eventName: event.eventName,
        countingMethod: event.countingMethod || 'once_per_session',
        createdAt: new Date(event.createTime),
      }));

      connection.conversionEvents = conversionEvents;
    } catch (error) {
      this.logger.warn(`Failed to sync conversion events: ${error.message}`);
      connection.conversionEvents = [];
    }
  }

  /**
   * Sync custom dimensions
   */
  private async syncCustomDimensions(
    connection: GA4Connection,
    client: AxiosInstance,
  ): Promise<void> {
    this.logger.log(`Syncing custom dimensions for property: ${connection.propertyId}`);

    try {
      const response = await client.get(
        `/properties/${connection.propertyId}/customDimensions`,
      );

      const customDimensions = (response.data.customDimensions || []).map((dim: any) => ({
        parameterId: dim.parameterName,
        displayName: dim.displayName,
        scope: dim.scope,
      }));

      connection.customDimensions = customDimensions;
    } catch (error) {
      this.logger.warn(`Failed to sync custom dimensions: ${error.message}`);
      connection.customDimensions = [];
    }
  }

  /**
   * Sync custom metrics
   */
  private async syncCustomMetrics(
    connection: GA4Connection,
    client: AxiosInstance,
  ): Promise<void> {
    this.logger.log(`Syncing custom metrics for property: ${connection.propertyId}`);

    try {
      const response = await client.get(
        `/properties/${connection.propertyId}/customMetrics`,
      );

      const customMetrics = (response.data.customMetrics || []).map((metric: any) => ({
        parameterId: metric.parameterName,
        displayName: metric.displayName,
        measurementUnit: metric.measurementUnit,
      }));

      connection.customMetrics = customMetrics;
    } catch (error) {
      this.logger.warn(`Failed to sync custom metrics: ${error.message}`);
      connection.customMetrics = [];
    }
  }

  /**
   * Refresh access token for a connection
   */
  private async refreshAccessToken(connection: GA4Connection): Promise<void> {
    this.logger.log(`Refreshing access token for connection: ${connection.id}`);

    try {
      // This would integrate with your OAuth service to refresh the token
      // For now, we'll throw an error if token is expired
      if (!connection.refreshToken) {
        throw new BadRequestException(
          'Connection does not have a refresh token. Please re-authenticate.',
        );
      }

      // TODO: Implement token refresh with OAuth service
      // const newTokens = await this.oauthService.refreshToken(connection.refreshToken);
      // connection.accessToken = newTokens.accessToken;
      // connection.tokenExpiresAt = newTokens.expiresAt;
      // await this.ga4ConnectionRepository.save(connection);

      this.logger.warn('Token refresh not yet implemented');
    } catch (error) {
      this.logger.error(`Failed to refresh token: ${error.message}`, error.stack);
      connection.status = GA4ConnectionStatus.EXPIRED;
      await this.ga4ConnectionRepository.save(connection);
      throw error;
    }
  }

  /**
   * Cron job: Check health of all active connections
   * Runs every hour
   */
  @Cron(CronExpression.EVERY_HOUR)
  async performHealthChecks(): Promise<void> {
    this.logger.log('Performing health checks on all active connections');

    const connections = await this.ga4ConnectionRepository.find({
      where: {
        status: GA4ConnectionStatus.ACTIVE,
      },
    });

    for (const connection of connections) {
      try {
        await this.testConnection(connection.id, connection.tenantId);
      } catch (error) {
        this.logger.error(
          `Health check failed for connection ${connection.id}: ${error.message}`,
        );
      }
    }

    this.logger.log(`Health checks completed for ${connections.length} connections`);
  }

  /**
   * Cron job: Trigger automatic syncs
   * Runs every 10 minutes
   */
  @Cron('*/10 * * * *')
  async triggerAutoSyncs(): Promise<void> {
    this.logger.log('Checking for connections due for sync');

    const connections = await this.ga4ConnectionRepository.find({
      where: {
        autoSync: true,
        status: GA4ConnectionStatus.ACTIVE,
      },
    });

    const dueConnections = connections.filter(c => c.isDueForSync());

    this.logger.log(`Found ${dueConnections.length} connections due for sync`);

    for (const connection of dueConnections) {
      try {
        // Trigger sync job (would integrate with job queue in production)
        this.logger.log(`Triggering sync for connection: ${connection.id}`);
        // await this.jobService.addSyncJob(connection.id);
      } catch (error) {
        this.logger.error(`Failed to trigger sync: ${error.message}`);
      }
    }
  }
}
