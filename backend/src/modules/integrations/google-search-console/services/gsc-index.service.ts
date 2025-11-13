import {
  Injectable,
  Logger,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GSCConnection } from '../entities/gsc-connection.entity';
import { OAuthService } from '../../oauth/oauth.service';
import { OAuthProvider } from '../../oauth/entities/oauth-connection.entity';
import axios from 'axios';

/**
 * GSC Index Service
 * Handles index status, URL inspection, and sitemap management
 */
@Injectable()
export class GSCIndexService {
  private readonly logger = new Logger(GSCIndexService.name);
  private readonly WEBMASTERS_API = 'https://www.googleapis.com/webmasters/v3';
  private readonly INDEXING_API = 'https://indexing.googleapis.com/v3';

  constructor(
    @InjectRepository(GSCConnection)
    private connectionRepository: Repository<GSCConnection>,
    private oauthService: OAuthService,
  ) {}

  /**
   * Get index status for a site
   */
  async getIndexStatus(
    connectionId: string,
    tenantId: string,
    userId: string,
  ): Promise<{
    indexed: number;
    excluded: number;
    errors: number;
    warnings: number;
    valid: number;
    coverage: any[];
  }> {
    this.logger.log(`Fetching index status for connection: ${connectionId}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      // Note: Search Console API v3 doesn't have a direct index coverage endpoint
      // This is a placeholder that would need the actual coverage report endpoint
      // In practice, you'd use the URL Inspection API or Coverage report

      // For now, return structure based on sitemaps data
      const sitemaps = await this.getSitemaps(connectionId, tenantId, userId);

      let indexed = 0;
      let warnings = 0;
      let errors = 0;

      sitemaps.forEach((sitemap: any) => {
        if (sitemap.contents) {
          sitemap.contents.forEach((content: any) => {
            indexed += content.indexed || 0;
            warnings += content.warnings || 0;
          });
        }
      });

      return {
        indexed,
        excluded: 0,
        errors,
        warnings,
        valid: indexed,
        coverage: sitemaps,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch index status: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch index status');
    }
  }

  /**
   * Inspect a specific URL
   */
  async inspectUrl(
    connectionId: string,
    tenantId: string,
    userId: string,
    url: string,
  ): Promise<{
    inspectionResult: any;
    indexStatus: string;
    lastCrawled?: string;
    issues: Array<{
      type: string;
      severity: string;
      description: string;
    }>;
  }> {
    this.logger.log(`Inspecting URL: ${url}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      const response = await axios.post(
        `${this.INDEXING_API}/urlInspection/index:inspect`,
        {
          siteUrl: connection.siteUrl,
          inspectionUrl: url,
        },
        {
          headers: {
            Authorization: `Bearer ${oauthConnection.accessToken}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const result = response.data.inspectionResult || {};
      const issues: any[] = [];

      // Parse issues from inspection result
      if (result.indexStatusResult) {
        const indexStatus = result.indexStatusResult;
        if (indexStatus.verdict === 'FAIL') {
          issues.push({
            type: 'indexing',
            severity: 'high',
            description: indexStatus.coverageState || 'URL is not indexed',
          });
        }
      }

      if (result.mobileUsabilityResult) {
        const mobileResult = result.mobileUsabilityResult;
        if (mobileResult.verdict === 'FAIL' && mobileResult.issues) {
          mobileResult.issues.forEach((issue: any) => {
            issues.push({
              type: 'mobile_usability',
              severity: issue.severity?.toLowerCase() || 'medium',
              description: issue.issueType,
            });
          });
        }
      }

      return {
        inspectionResult: result,
        indexStatus: result.indexStatusResult?.coverageState || 'unknown',
        lastCrawled: result.indexStatusResult?.lastCrawlTime,
        issues,
      };
    } catch (error) {
      this.logger.error(
        `Failed to inspect URL: ${error.message}`,
        error.stack,
      );

      // Return error structure
      return {
        inspectionResult: null,
        indexStatus: 'error',
        issues: [
          {
            type: 'api_error',
            severity: 'high',
            description: error.message,
          },
        ],
      };
    }
  }

  /**
   * Request indexing for URLs
   */
  async requestIndexing(
    connectionId: string,
    tenantId: string,
    userId: string,
    urls: string[],
  ): Promise<{
    success: number;
    failed: number;
    errors: Array<{ url: string; error: string }>;
  }> {
    this.logger.log(
      `Requesting indexing for ${urls.length} URLs on connection: ${connectionId}`,
    );

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      let success = 0;
      let failed = 0;
      const errors: Array<{ url: string; error: string }> = [];

      // Process each URL
      for (const url of urls) {
        try {
          await axios.post(
            `${this.INDEXING_API}/urlNotifications:publish`,
            {
              url,
              type: 'URL_UPDATED',
            },
            {
              headers: {
                Authorization: `Bearer ${oauthConnection.accessToken}`,
                'Content-Type': 'application/json',
              },
            },
          );

          success++;
        } catch (error) {
          failed++;
          errors.push({
            url,
            error: error.response?.data?.error?.message || error.message,
          });
        }

        // Rate limiting: wait 100ms between requests
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      this.logger.log(
        `Indexing request completed: ${success} success, ${failed} failed`,
      );

      return { success, failed, errors };
    } catch (error) {
      this.logger.error(
        `Failed to request indexing: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to request indexing');
    }
  }

  /**
   * Get all sitemaps for a site
   */
  async getSitemaps(
    connectionId: string,
    tenantId: string,
    userId: string,
  ): Promise<any[]> {
    this.logger.log(`Fetching sitemaps for connection: ${connectionId}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      const response = await axios.get(
        `${this.WEBMASTERS_API}/sites/${encodeURIComponent(connection.siteUrl)}/sitemaps`,
        {
          headers: {
            Authorization: `Bearer ${oauthConnection.accessToken}`,
          },
        },
      );

      return response.data.sitemap || [];
    } catch (error) {
      this.logger.error(
        `Failed to fetch sitemaps: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  /**
   * Submit a new sitemap
   */
  async submitSitemap(
    connectionId: string,
    tenantId: string,
    userId: string,
    sitemapUrl: string,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(`Submitting sitemap: ${sitemapUrl}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      await axios.put(
        `${this.WEBMASTERS_API}/sites/${encodeURIComponent(connection.siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${oauthConnection.accessToken}`,
          },
        },
      );

      return {
        success: true,
        message: 'Sitemap submitted successfully',
      };
    } catch (error) {
      this.logger.error(
        `Failed to submit sitemap: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to submit sitemap');
    }
  }

  /**
   * Delete a sitemap
   */
  async deleteSitemap(
    connectionId: string,
    tenantId: string,
    userId: string,
    sitemapUrl: string,
  ): Promise<{ success: boolean; message: string }> {
    this.logger.log(`Deleting sitemap: ${sitemapUrl}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      const oauthConnection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      await axios.delete(
        `${this.WEBMASTERS_API}/sites/${encodeURIComponent(connection.siteUrl)}/sitemaps/${encodeURIComponent(sitemapUrl)}`,
        {
          headers: {
            Authorization: `Bearer ${oauthConnection.accessToken}`,
          },
        },
      );

      return {
        success: true,
        message: 'Sitemap deleted successfully',
      };
    } catch (error) {
      this.logger.error(
        `Failed to delete sitemap: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to delete sitemap');
    }
  }

  /**
   * Get robots.txt information
   */
  async getRobotsTxt(
    connectionId: string,
    tenantId: string,
    userId: string,
  ): Promise<{ content: string; lastFetched: Date }> {
    this.logger.log(`Fetching robots.txt for connection: ${connectionId}`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      // Fetch robots.txt directly from the site
      const robotsUrl = new URL('/robots.txt', connection.siteUrl).toString();
      const response = await axios.get(robotsUrl, {
        timeout: 5000,
      });

      return {
        content: response.data,
        lastFetched: new Date(),
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch robots.txt: ${error.message}`,
        error.stack,
      );
      return {
        content: '',
        lastFetched: new Date(),
      };
    }
  }

  /**
   * Test robots.txt for URLs
   */
  async testRobotsTxt(
    connectionId: string,
    tenantId: string,
    userId: string,
    urls: string[],
    userAgent: string = 'Googlebot',
  ): Promise<Array<{ url: string; allowed: boolean; reason?: string }>> {
    this.logger.log(`Testing robots.txt for ${urls.length} URLs`);

    const connection = await this.connectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    // Note: This would require implementing a robots.txt parser
    // For now, return a simple structure
    return urls.map(url => ({
      url,
      allowed: true, // Default to allowed
      reason: 'Not implemented - robots.txt parsing',
    }));
  }
}
