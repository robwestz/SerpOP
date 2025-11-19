import {
  Injectable,
  Logger,
  BadRequestException,
  UnauthorizedException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as crypto from 'crypto';
import { GA4Connection, GA4ConnectionStatus } from '../entities/ga4-connection.entity';
import {
  InitiateOAuthDto,
  OAuthCallbackDto,
  OAuthAuthorizationResponseDto,
  OAuthCallbackResponseDto,
} from '../dto/ga4-oauth.dto';

/**
 * GA4 OAuth Service
 * Handles OAuth 2.0 authentication flow for Google Analytics 4
 *
 * Features:
 * - Complete OAuth 2.0 authorization flow
 * - Automatic token refresh
 * - Multi-account support
 * - Scope management
 * - State validation for security
 */
@Injectable()
export class GA4OAuthService {
  private readonly logger = new Logger(GA4OAuthService.name);
  private readonly stateStore = new Map<string, { userId: string; tenantId: string; expiresAt: Date }>();

  // Google OAuth endpoints
  private readonly OAUTH_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
  private readonly OAUTH_TOKEN_URL = 'https://oauth2.googleapis.com/token';
  private readonly OAUTH_REVOKE_URL = 'https://oauth2.googleapis.com/revoke';

  // Required scopes for GA4
  private readonly DEFAULT_SCOPES = [
    'https://www.googleapis.com/auth/analytics.readonly',
    'https://www.googleapis.com/auth/analytics.edit',
    'https://www.googleapis.com/auth/analytics.manage.users.readonly',
  ];

  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;

  constructor(
    @InjectRepository(GA4Connection)
    private ga4ConnectionRepository: Repository<GA4Connection>,
    private configService: ConfigService,
  ) {
    this.clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    this.clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    this.redirectUri = this.configService.get<string>('GOOGLE_OAUTH_REDIRECT_URI');

    if (!this.clientId || !this.clientSecret) {
      this.logger.warn('Google OAuth credentials not configured');
    }

    // Cleanup expired states every hour
    setInterval(() => this.cleanupExpiredStates(), 60 * 60 * 1000);
  }

  /**
   * Initiate OAuth authorization flow
   */
  async initiateOAuthFlow(
    userId: string,
    tenantId: string,
    dto?: InitiateOAuthDto,
  ): Promise<OAuthAuthorizationResponseDto> {
    this.logger.log(`Initiating OAuth flow for user: ${userId}`);

    // Generate state token for CSRF protection
    const state = this.generateState(userId, tenantId);

    // Store state with expiration (10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    this.stateStore.set(state, { userId, tenantId, expiresAt });

    // Build authorization URL
    const scopes = dto?.scopes || this.DEFAULT_SCOPES;
    const redirectUri = dto?.redirectUri || this.redirectUri;

    const authUrl = new URL(this.OAUTH_AUTHORIZE_URL);
    authUrl.searchParams.append('client_id', this.clientId);
    authUrl.searchParams.append('redirect_uri', redirectUri);
    authUrl.searchParams.append('response_type', 'code');
    authUrl.searchParams.append('scope', scopes.join(' '));
    authUrl.searchParams.append('state', state);
    authUrl.searchParams.append('access_type', 'offline'); // Request refresh token
    authUrl.searchParams.append('prompt', 'consent'); // Force consent screen to get refresh token

    this.logger.log(`Generated OAuth URL for user: ${userId}`);

    return {
      authUrl: authUrl.toString(),
      state,
    };
  }

  /**
   * Handle OAuth callback and exchange code for tokens
   */
  async handleOAuthCallback(
    dto: OAuthCallbackDto,
  ): Promise<OAuthCallbackResponseDto> {
    this.logger.log(`Handling OAuth callback with state: ${dto.state}`);

    // Validate state
    const stateData = this.stateStore.get(dto.state);
    if (!stateData) {
      throw new BadRequestException('Invalid or expired state token');
    }

    if (stateData.expiresAt < new Date()) {
      this.stateStore.delete(dto.state);
      throw new BadRequestException('State token has expired');
    }

    const { userId, tenantId } = stateData;

    try {
      // Exchange authorization code for access token
      const tokens = await this.exchangeCodeForTokens(dto.code);

      // Fetch available properties
      const properties = await this.fetchUserProperties(tokens.access_token);

      // Create connections for each property (or let user choose later)
      // For now, we'll return the properties and let the user create connections manually

      // Clean up state
      this.stateStore.delete(dto.state);

      this.logger.log(`OAuth callback successful for user: ${userId}`);

      return {
        success: true,
        message: 'OAuth authentication successful',
        properties: properties.map(p => ({
          id: p.id,
          name: p.displayName,
          accountId: p.accountId,
          accountName: p.accountName,
        })),
      };
    } catch (error) {
      this.logger.error(`OAuth callback failed: ${error.message}`, error.stack);
      this.stateStore.delete(dto.state);

      return {
        success: false,
        message: error.message || 'OAuth authentication failed',
      };
    }
  }

  /**
   * Exchange authorization code for access and refresh tokens
   */
  private async exchangeCodeForTokens(code: string): Promise<{
    access_token: string;
    refresh_token: string;
    expires_in: number;
    scope: string;
    token_type: string;
  }> {
    this.logger.log('Exchanging authorization code for tokens');

    try {
      const response = await axios.post(
        this.OAUTH_TOKEN_URL,
        new URLSearchParams({
          code,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          redirect_uri: this.redirectUri,
          grant_type: 'authorization_code',
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      return response.data;
    } catch (error) {
      this.logger.error(
        `Failed to exchange code for tokens: ${error.response?.data?.error_description || error.message}`,
      );
      throw new BadRequestException(
        error.response?.data?.error_description || 'Failed to obtain access token',
      );
    }
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(
    connectionId: string,
    tenantId: string,
  ): Promise<{ accessToken: string; expiresAt: Date }> {
    this.logger.log(`Refreshing access token for connection: ${connectionId}`);

    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    if (!connection.refreshToken) {
      throw new BadRequestException(
        'No refresh token available. Please re-authenticate.',
      );
    }

    try {
      const response = await axios.post(
        this.OAUTH_TOKEN_URL,
        new URLSearchParams({
          refresh_token: connection.refreshToken,
          client_id: this.clientId,
          client_secret: this.clientSecret,
          grant_type: 'refresh_token',
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      const { access_token, expires_in } = response.data;
      const expiresAt = new Date(Date.now() + expires_in * 1000);

      // Update connection with new token
      connection.accessToken = access_token;
      connection.tokenExpiresAt = expiresAt;
      connection.status = GA4ConnectionStatus.ACTIVE;
      connection.healthy = true;

      await this.ga4ConnectionRepository.save(connection);

      this.logger.log(`Access token refreshed successfully for connection: ${connectionId}`);

      return {
        accessToken: access_token,
        expiresAt,
      };
    } catch (error) {
      this.logger.error(
        `Failed to refresh access token: ${error.response?.data?.error_description || error.message}`,
      );

      // Mark connection as expired
      connection.status = GA4ConnectionStatus.EXPIRED;
      connection.healthy = false;
      connection.lastError = 'Failed to refresh access token';
      await this.ga4ConnectionRepository.save(connection);

      throw new UnauthorizedException(
        'Failed to refresh access token. Please re-authenticate.',
      );
    }
  }

  /**
   * Revoke OAuth access for a connection
   */
  async revokeAccess(connectionId: string, tenantId: string): Promise<void> {
    this.logger.log(`Revoking OAuth access for connection: ${connectionId}`);

    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    try {
      // Revoke the access token
      await axios.post(
        this.OAUTH_REVOKE_URL,
        new URLSearchParams({
          token: connection.accessToken,
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      // Update connection status
      connection.status = GA4ConnectionStatus.INACTIVE;
      connection.healthy = false;
      connection.accessToken = null;
      connection.refreshToken = null;
      connection.tokenExpiresAt = null;

      await this.ga4ConnectionRepository.save(connection);

      this.logger.log(`OAuth access revoked successfully for connection: ${connectionId}`);
    } catch (error) {
      this.logger.error(
        `Failed to revoke OAuth access: ${error.response?.data?.error || error.message}`,
      );
      // Continue even if revocation fails
    }
  }

  /**
   * Fetch user's GA4 properties
   */
  private async fetchUserProperties(accessToken: string): Promise<Array<{
    id: string;
    displayName: string;
    accountId: string;
    accountName: string;
    websiteUrl?: string;
    timeZone: string;
    currency: string;
  }>> {
    this.logger.log('Fetching user GA4 properties');

    try {
      const client = axios.create({
        baseURL: 'https://analyticsadmin.googleapis.com/v1beta',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      const response = await client.get('/accountSummaries');
      const accountSummaries = response.data.accountSummaries || [];

      const properties = [];

      for (const account of accountSummaries) {
        for (const propertySummary of account.propertySummaries || []) {
          const propertyId = propertySummary.property.split('/').pop();

          // Fetch detailed property information
          try {
            const propertyResponse = await client.get(`/properties/${propertyId}`);
            const property = propertyResponse.data;

            properties.push({
              id: propertyId,
              displayName: property.displayName,
              accountId: account.account.split('/').pop(),
              accountName: account.displayName,
              websiteUrl: property.websiteUrl,
              timeZone: property.timeZone,
              currency: property.currencyCode,
            });
          } catch (error) {
            this.logger.warn(`Failed to fetch details for property ${propertyId}`);
          }
        }
      }

      return properties;
    } catch (error) {
      this.logger.error(`Failed to fetch user properties: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch Google Analytics properties');
    }
  }

  /**
   * Generate secure state token
   */
  private generateState(userId: string, tenantId: string): string {
    const randomBytes = crypto.randomBytes(32).toString('hex');
    const payload = `${userId}:${tenantId}:${randomBytes}`;
    return Buffer.from(payload).toString('base64url');
  }

  /**
   * Cleanup expired state tokens
   */
  private cleanupExpiredStates(): void {
    const now = new Date();
    let cleanedCount = 0;

    for (const [state, data] of this.stateStore.entries()) {
      if (data.expiresAt < now) {
        this.stateStore.delete(state);
        cleanedCount++;
      }
    }

    if (cleanedCount > 0) {
      this.logger.log(`Cleaned up ${cleanedCount} expired state tokens`);
    }
  }

  /**
   * Check if connection needs token refresh and refresh if needed
   */
  async ensureValidToken(connectionId: string, tenantId: string): Promise<string> {
    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    // Check if token needs refresh
    if (connection.needsTokenRefresh() || connection.isTokenExpired()) {
      const { accessToken } = await this.refreshAccessToken(connectionId, tenantId);
      return accessToken;
    }

    return connection.accessToken;
  }

  /**
   * Validate OAuth scopes for a connection
   */
  async validateScopes(
    connectionId: string,
    tenantId: string,
    requiredScopes: string[],
  ): Promise<boolean> {
    const connection = await this.ga4ConnectionRepository.findOne({
      where: { id: connectionId, tenantId },
    });

    if (!connection) {
      throw new BadRequestException('Connection not found');
    }

    const connectionScopes = connection.scopes || [];

    // Check if all required scopes are present
    return requiredScopes.every(scope => connectionScopes.includes(scope));
  }
}
