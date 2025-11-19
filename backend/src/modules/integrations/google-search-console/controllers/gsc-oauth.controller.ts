import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Logger,
  Redirect,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GSCOAuthService } from '../services/gsc-oauth.service';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';

/**
 * GSC OAuth Controller
 * Endpoints for OAuth 2.0 flow
 */
@ApiTags('GSC OAuth')
@Controller('integrations/gsc/oauth')
export class GSCOAuthController {
  private readonly logger = new Logger(GSCOAuthController.name);

  constructor(private readonly oauthService: GSCOAuthService) {}

  /**
   * Initiate OAuth flow
   * POST /integrations/gsc/oauth/authorize
   */
  @Post('authorize')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate OAuth flow for GSC' })
  @ApiResponse({
    status: 200,
    description: 'Authorization URL generated',
    schema: {
      properties: {
        authUrl: { type: 'string' },
        state: { type: 'string' },
      },
    },
  })
  async initiateOAuth(
    @CurrentUser('id') userId: string,
    @CurrentTenant('id') tenantId: string,
    @Body()
    config?: {
      scopes?: string[];
      redirectUrl?: string;
    },
  ): Promise<{ authUrl: string; state: string }> {
    this.logger.log(`Initiating OAuth flow for user: ${userId}`);
    return this.oauthService.initiateOAuthFlow(userId, tenantId, config);
  }

  /**
   * Handle OAuth callback
   * POST /integrations/gsc/oauth/callback
   */
  @Post('callback')
  @ApiOperation({ summary: 'Handle OAuth callback' })
  @ApiResponse({
    status: 200,
    description: 'OAuth flow completed',
    schema: {
      properties: {
        connectionId: { type: 'string' },
        tenantId: { type: 'string' },
        userId: { type: 'string' },
        email: { type: 'string' },
        scopes: { type: 'array', items: { type: 'string' } },
      },
    },
  })
  async handleCallback(
    @Body() body: { code: string; state: string },
  ): Promise<{
    connectionId: string;
    tenantId: string;
    userId: string;
    email?: string;
    scopes: string[];
  }> {
    this.logger.log(`Handling OAuth callback for state: ${body.state}`);
    return this.oauthService.handleOAuthCallback(body.code, body.state);
  }

  /**
   * Get OAuth callback (for redirects)
   * GET /integrations/gsc/oauth/callback
   */
  @Get('callback')
  @ApiOperation({ summary: 'Handle OAuth callback redirect' })
  async handleCallbackRedirect(
    @Query('code') code: string,
    @Query('state') state: string,
  ) {
    this.logger.log(`Handling OAuth callback redirect`);
    return this.oauthService.handleOAuthCallback(code, state);
  }

  /**
   * Get connection status
   * GET /integrations/gsc/oauth/status
   */
  @Get('status')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get OAuth connection status' })
  @ApiResponse({ status: 200, description: 'Connection status' })
  async getConnectionStatus(
    @CurrentUser('id') userId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Getting OAuth status for user: ${userId}`);
    return this.oauthService.getConnectionStatus(userId, tenantId);
  }

  /**
   * Refresh access token
   * POST /integrations/gsc/oauth/refresh
   */
  @Post('refresh')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh OAuth access token' })
  @ApiResponse({ status: 200, description: 'Token refreshed' })
  async refreshToken(
    @CurrentUser('id') userId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Refreshing OAuth token for user: ${userId}`);
    return this.oauthService.refreshAccessToken(userId, tenantId);
  }

  /**
   * Revoke OAuth access
   * POST /integrations/gsc/oauth/revoke
   */
  @Post('revoke')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke OAuth access' })
  @ApiResponse({ status: 200, description: 'Access revoked' })
  async revokeAccess(
    @CurrentUser('id') userId: string,
    @CurrentTenant('id') tenantId: string,
  ): Promise<{ success: boolean }> {
    this.logger.log(`Revoking OAuth access for user: ${userId}`);
    await this.oauthService.revokeAccess(userId, tenantId);
    return { success: true };
  }
}
