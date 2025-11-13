import {
  Injectable,
  Logger,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuthService } from '../../oauth/oauth.service';
import { OAuthProvider } from '../../oauth/entities/oauth-connection.entity';
import { randomBytes } from 'crypto';
import axios from 'axios';

/**
 * Google Search Console OAuth Service
 * Handles OAuth 2.0 flow specifically for GSC
 */
@Injectable()
export class GSCOAuthService {
  private readonly logger = new Logger(GSCOAuthService.name);
  private readonly stateStore = new Map<
    string,
    {
      userId: string;
      tenantId: string;
      timestamp: number;
      redirectUrl?: string;
    }
  >();

  // GSC-specific scopes
  private readonly GSC_SCOPES = [
    'https://www.googleapis.com/auth/webmasters.readonly', // Read-only access
    'https://www.googleapis.com/auth/webmasters', // Full access
    'https://www.googleapis.com/auth/siteverification', // Site verification
  ];

  constructor(
    private oauthService: OAuthService,
    private configService: ConfigService,
  ) {
    // Clean up expired states every hour
    setInterval(() => this.cleanupExpiredStates(), 60 * 60 * 1000);
  }

  /**
   * Initiate OAuth flow for Google Search Console
   * Returns authorization URL for user to visit
   */
  async initiateOAuthFlow(
    userId: string,
    tenantId: string,
    config?: {
      scopes?: string[];
      redirectUrl?: string;
      state?: string;
    },
  ): Promise<{ authUrl: string; state: string }> {
    this.logger.log(`Initiating GSC OAuth flow for user: ${userId}`);

    // Generate state token
    const state = config?.state || randomBytes(32).toString('hex');

    // Store state with metadata
    this.stateStore.set(state, {
      userId,
      tenantId,
      timestamp: Date.now(),
      redirectUrl: config?.redirectUrl,
    });

    // Build authorization URL
    const scopes = config?.scopes || this.GSC_SCOPES;
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const redirectUri = this.getRedirectUri();

    const authUrl = this.buildAuthorizationUrl({
      clientId,
      redirectUri,
      scopes,
      state,
    });

    this.logger.log(`Generated auth URL for state: ${state}`);

    return { authUrl, state };
  }

  /**
   * Handle OAuth callback
   */
  async handleOAuthCallback(
    code: string,
    state: string,
  ): Promise<{
    connectionId: string;
    tenantId: string;
    userId: string;
    email?: string;
    scopes: string[];
  }> {
    this.logger.log(`Handling OAuth callback for state: ${state}`);

    // Validate state
    const stateData = this.stateStore.get(state);
    if (!stateData) {
      throw new UnauthorizedException('Invalid or expired state token');
    }

    // Check state expiry (30 minutes)
    const thirtyMinutesAgo = Date.now() - 30 * 60 * 1000;
    if (stateData.timestamp < thirtyMinutesAgo) {
      this.stateStore.delete(state);
      throw new UnauthorizedException('State token has expired');
    }

    // Clean up state
    this.stateStore.delete(state);

    try {
      // Exchange code for tokens using base OAuth service
      const connection = await this.oauthService.handleCallback(
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
        code,
        state,
        this.getRedirectUri(),
      );

      // Get user profile information
      const userInfo = await this.getUserInfo(connection.accessToken);

      this.logger.log(
        `OAuth callback successful for user: ${stateData.userId}`,
      );

      return {
        connectionId: connection.id,
        tenantId: stateData.tenantId,
        userId: stateData.userId,
        email: userInfo.email,
        scopes: connection.scopes,
      };
    } catch (error) {
      this.logger.error(
        `OAuth callback failed: ${error.message}`,
        error.stack,
      );
      throw new BadRequestException('Failed to complete OAuth flow');
    }
  }

  /**
   * Refresh access token for a connection
   */
  async refreshAccessToken(
    userId: string,
    tenantId: string,
  ): Promise<{ accessToken: string; expiresAt: Date }> {
    this.logger.log(`Refreshing GSC access token for user: ${userId}`);

    try {
      const connection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      if (!connection.refreshToken) {
        throw new BadRequestException('No refresh token available');
      }

      const refreshed = await this.oauthService.refreshAccessToken(
        connection.id,
      );

      return {
        accessToken: refreshed.accessToken,
        expiresAt: refreshed.expiresAt,
      };
    } catch (error) {
      this.logger.error(
        `Failed to refresh access token: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Revoke OAuth access
   */
  async revokeAccess(userId: string, tenantId: string): Promise<void> {
    this.logger.log(`Revoking GSC OAuth access for user: ${userId}`);

    try {
      const connection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      // Revoke token with Google
      try {
        await axios.post(
          'https://oauth2.googleapis.com/revoke',
          `token=${connection.accessToken}`,
          {
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
            },
          },
        );
      } catch (error) {
        this.logger.warn(
          `Failed to revoke token with Google: ${error.message}`,
        );
        // Continue anyway to disconnect locally
      }

      // Disconnect locally
      await this.oauthService.disconnect(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      this.logger.log(`OAuth access revoked for user: ${userId}`);
    } catch (error) {
      this.logger.error(
        `Failed to revoke access: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  /**
   * Check if user has valid OAuth connection
   */
  async hasValidConnection(
    userId: string,
    tenantId: string,
  ): Promise<boolean> {
    try {
      const connection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );
      return connection.active && !connection.isExpired();
    } catch {
      return false;
    }
  }

  /**
   * Get connection status
   */
  async getConnectionStatus(
    userId: string,
    tenantId: string,
  ): Promise<{
    connected: boolean;
    email?: string;
    scopes?: string[];
    expiresAt?: Date;
    needsRefresh?: boolean;
  }> {
    try {
      const connection = await this.oauthService.getConnection(
        userId,
        tenantId,
        OAuthProvider.GOOGLE_SEARCH_CONSOLE,
      );

      const userInfo = connection.active
        ? await this.getUserInfo(connection.accessToken)
        : null;

      return {
        connected: connection.active,
        email: userInfo?.email,
        scopes: connection.scopes,
        expiresAt: connection.expiresAt,
        needsRefresh: connection.needsRefresh(),
      };
    } catch {
      return {
        connected: false,
      };
    }
  }

  /**
   * Build authorization URL
   */
  private buildAuthorizationUrl(params: {
    clientId: string;
    redirectUri: string;
    scopes: string[];
    state: string;
  }): string {
    const queryParams = new URLSearchParams({
      client_id: params.clientId,
      redirect_uri: params.redirectUri,
      response_type: 'code',
      scope: params.scopes.join(' '),
      state: params.state,
      access_type: 'offline', // Request refresh token
      prompt: 'consent', // Force consent screen to get refresh token
      include_granted_scopes: 'true', // Incremental authorization
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${queryParams.toString()}`;
  }

  /**
   * Get redirect URI
   */
  private getRedirectUri(): string {
    const baseUri =
      this.configService.get<string>('OAUTH_REDIRECT_URI') ||
      this.configService.get<string>('API_URL') + '/oauth/callback';
    return `${baseUri}/google_search_console`;
  }

  /**
   * Get user info from Google
   */
  private async getUserInfo(
    accessToken: string,
  ): Promise<{ email: string; name: string; picture?: string }> {
    try {
      const response = await axios.get(
        'https://www.googleapis.com/oauth2/v2/userinfo',
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      return {
        email: response.data.email,
        name: response.data.name,
        picture: response.data.picture,
      };
    } catch (error) {
      this.logger.error(
        `Failed to fetch user info: ${error.message}`,
        error.stack,
      );
      return { email: '', name: '' };
    }
  }

  /**
   * Clean up expired states
   */
  private cleanupExpiredStates(): void {
    const thirtyMinutesAgo = Date.now() - 30 * 60 * 1000;
    for (const [state, data] of this.stateStore.entries()) {
      if (data.timestamp < thirtyMinutesAgo) {
        this.stateStore.delete(state);
      }
    }
    this.logger.debug(`Cleaned up expired OAuth states`);
  }

  /**
   * Validate scopes
   */
  validateScopes(requestedScopes: string[]): boolean {
    return requestedScopes.every(scope => this.GSC_SCOPES.includes(scope));
  }

  /**
   * Get required scopes for operation
   */
  getRequiredScopes(operation: 'read' | 'write' | 'admin'): string[] {
    switch (operation) {
      case 'read':
        return ['https://www.googleapis.com/auth/webmasters.readonly'];
      case 'write':
      case 'admin':
        return ['https://www.googleapis.com/auth/webmasters'];
      default:
        return this.GSC_SCOPES;
    }
  }
}
