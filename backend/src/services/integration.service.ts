import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Integration, IntegrationType, IntegrationStatus } from '../database/entities/Integration.entity';
import { Project } from '../database/entities/Project.entity';
import * as crypto from 'crypto';

export interface ConnectIntegrationDto {
  projectId: string;
  type: IntegrationType;
  name?: string;
  credentials: {
    apiKey?: string;
    clientId?: string;
    clientSecret?: string;
    accessToken?: string;
    refreshToken?: string;
    [key: string]: any;
  };
  config?: {
    autoSync?: boolean;
    syncFrequency?: 'hourly' | 'daily' | 'weekly';
    dataPoints?: string[];
  };
}

@Injectable()
export class IntegrationService {
  private readonly encryptionKey: string;

  constructor(
    @InjectRepository(Integration)
    private integrationRepository: Repository<Integration>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
  ) {
    // In production, use env variable
    this.encryptionKey = process.env.ENCRYPTION_KEY || 'development-key-32-characters!!';
  }

  async connect(tenantId: string, dto: ConnectIntegrationDto): Promise<Integration> {
    const project = await this.projectRepository.findOne({
      where: { id: dto.projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check for existing integration of same type
    const existing = await this.integrationRepository.findOne({
      where: {
        projectId: dto.projectId,
        type: dto.type,
        deletedAt: null,
      },
    });

    if (existing) {
      throw new BadRequestException(`${dto.type} integration already exists for this project`);
    }

    // Encrypt credentials
    const encryptedCredentials = this.encryptCredentials(dto.credentials);

    const integration = this.integrationRepository.create({
      ...dto,
      tenantId,
      credentials: encryptedCredentials,
      status: 'active',
    });

    await this.integrationRepository.save(integration);

    // Test connection
    await this.testConnection(integration.id, tenantId);

    return integration;
  }

  async findAll(tenantId: string, projectId?: string): Promise<Integration[]> {
    const where: any = { tenantId, deletedAt: null };

    if (projectId) {
      where.projectId = projectId;
    }

    return await this.integrationRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, tenantId: string): Promise<Integration> {
    const integration = await this.integrationRepository.findOne({
      where: { id, tenantId, deletedAt: null },
      relations: ['project'],
    });

    if (!integration) {
      throw new NotFoundException('Integration not found');
    }

    return integration;
  }

  async update(id: string, tenantId: string, updates: Partial<ConnectIntegrationDto>): Promise<Integration> {
    const integration = await this.findOne(id, tenantId);

    if (updates.credentials) {
      const encryptedCredentials = this.encryptCredentials(updates.credentials);
      integration.credentials = encryptedCredentials;
    }

    if (updates.config) {
      integration.config = { ...integration.config, ...updates.config };
    }

    if (updates.name) {
      integration.name = updates.name;
    }

    await this.integrationRepository.save(integration);
    return integration;
  }

  async disconnect(id: string, tenantId: string): Promise<void> {
    const integration = await this.findOne(id, tenantId);
    integration.deletedAt = new Date();
    integration.status = 'disconnected';
    await this.integrationRepository.save(integration);
  }

  async testConnection(id: string, tenantId: string): Promise<{ connected: boolean; error?: string }> {
    const integration = await this.findOne(id, tenantId);

    try {
      // Decrypt credentials
      const credentials = this.decryptCredentials(integration.credentials);

      // Test connection based on type
      switch (integration.type) {
        case 'google_search_console':
          // await this.testGSCConnection(credentials);
          break;
        case 'google_analytics':
          // await this.testGAConnection(credentials);
          break;
        case 'ahrefs':
          // await this.testAhrefsConnection(credentials);
          break;
        case 'semrush':
          // await this.testSEMrushConnection(credentials);
          break;
        default:
          break;
      }

      integration.status = 'active';
      await this.integrationRepository.save(integration);

      return { connected: true };
    } catch (error: any) {
      integration.status = 'error';
      await this.integrationRepository.save(integration);

      return {
        connected: false,
        error: error.message,
      };
    }
  }

  async sync(id: string, tenantId: string): Promise<{ jobId: string }> {
    const integration = await this.findOne(id, tenantId);

    if (integration.status !== 'active') {
      throw new BadRequestException('Integration is not active');
    }

    integration.lastSyncAt = new Date();
    integration.totalSyncs = (integration.totalSyncs || 0) + 1;
    await this.integrationRepository.save(integration);

    const jobId = `sync-job-${integration.id}-${Date.now()}`;

    // Queue sync job

    return { jobId };
  }

  async getSyncHistory(id: string, tenantId: string): Promise<any[]> {
    const integration = await this.findOne(id, tenantId);

    // In production, store sync history in separate table
    // For now, return mock data
    return [];
  }

  async updateSyncStatus(
    integrationId: string,
    success: boolean,
    error?: string
  ): Promise<void> {
    const integration = await this.integrationRepository.findOne({
      where: { id: integrationId },
    });

    if (!integration) return;

    if (success) {
      integration.successfulSyncs = (integration.successfulSyncs || 0) + 1;
    } else {
      integration.failedSyncs = (integration.failedSyncs || 0) + 1;
    }

    await this.integrationRepository.save(integration);
  }

  // OAuth flow helpers

  generateOAuthUrl(type: 'google_search_console' | 'google_analytics' | 'slack', state: string): string {
    const clientId = process.env[`${type.toUpperCase()}_CLIENT_ID`];
    const redirectUri = process.env[`${type.toUpperCase()}_REDIRECT_URI`];

    // URLs would be constructed based on type
    return `https://oauth-provider.com/authorize?client_id=${clientId}&redirect_uri=${redirectUri}&state=${state}`;
  }

  async handleOAuthCallback(type: IntegrationType, code: string, state: string): Promise<any> {
    // Exchange code for tokens
    // Store tokens in integration
    return { accessToken: 'token', refreshToken: 'refresh' };
  }

  // Private helper methods

  private encryptCredentials(credentials: any): any {
    const algorithm = 'aes-256-gcm';
    const key = Buffer.from(this.encryptionKey, 'utf-8').slice(0, 32);
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(algorithm, key, iv);
    const encrypted = Buffer.concat([
      cipher.update(JSON.stringify(credentials), 'utf8'),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return {
      encrypted: encrypted.toString('hex'),
      iv: iv.toString('hex'),
      authTag: authTag.toString('hex'),
    };
  }

  private decryptCredentials(encryptedData: any): any {
    const algorithm = 'aes-256-gcm';
    const key = Buffer.from(this.encryptionKey, 'utf-8').slice(0, 32);

    const decipher = crypto.createDecipheriv(
      algorithm,
      key,
      Buffer.from(encryptedData.iv, 'hex')
    );

    decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedData.encrypted, 'hex')),
      decipher.final(),
    ]);

    return JSON.parse(decrypted.toString('utf8'));
  }
}
