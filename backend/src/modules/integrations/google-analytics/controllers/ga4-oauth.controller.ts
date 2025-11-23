import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Delete,
  Param,
  Logger,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { GA4OAuthService } from '../services/ga4-oauth.service';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { CurrentTenant } from '../../../../common/decorators/current-tenant.decorator';
import { Public } from '../../../../common/decorators/public.decorator';
import { InitiateOAuthDto, OAuthCallbackDto } from '../dto/ga4-oauth.dto';

/**
 * GA4 OAuth Controller
 * Handles OAuth authentication flow for GA4
 */
@ApiTags('GA4 OAuth')
@Controller('integrations/ga4/oauth')
export class GA4OAuthController {
  private readonly logger = new Logger(GA4OAuthController.name);

  constructor(private readonly ga4OAuthService: GA4OAuthService) {}

  /**
   * Initiate OAuth authorization flow
   * POST /integrations/ga4/oauth/authorize
   */
  @Post('authorize')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Initiate OAuth flow for GA4' })
  @ApiResponse({ status: 200, description: 'Returns OAuth authorization URL' })
  async initiateOAuth(
    @Body() dto: InitiateOAuthDto,
    @CurrentUser('id') userId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Initiating OAuth flow for user: ${userId}`);

    const result = await this.ga4OAuthService.initiateOAuthFlow(
      userId,
      tenantId,
      dto,
    );

    return {
      success: true,
      ...result,
    };
  }

  /**
   * Handle OAuth callback
   * POST /integrations/ga4/oauth/callback
   */
  @Post('callback')
  @Public()
  @ApiOperation({ summary: 'Handle OAuth callback from Google' })
  @ApiResponse({ status: 200, description: 'OAuth callback processed' })
  async handleCallback(@Body() dto: OAuthCallbackDto) {
    this.logger.log(`Handling OAuth callback`);

    const result = await this.ga4OAuthService.handleOAuthCallback(dto);

    return result;
  }

  /**
   * Refresh access token
   * POST /integrations/ga4/oauth/refresh/:connectionId
   */
  @Post('refresh/:connectionId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refresh access token for a connection' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  async refreshToken(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Refreshing token for connection: ${connectionId}`);

    const result = await this.ga4OAuthService.refreshAccessToken(
      connectionId,
      tenantId,
    );

    return {
      success: true,
      message: 'Access token refreshed successfully',
      ...result,
    };
  }

  /**
   * Revoke OAuth access
   * DELETE /integrations/ga4/oauth/revoke/:connectionId
   */
  @Delete('revoke/:connectionId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Revoke OAuth access for a connection' })
  @ApiResponse({ status: 200, description: 'Access revoked successfully' })
  async revokeAccess(
    @Param('connectionId') connectionId: string,
    @CurrentTenant('id') tenantId: string,
  ) {
    this.logger.log(`Revoking OAuth access for connection: ${connectionId}`);

    await this.ga4OAuthService.revokeAccess(connectionId, tenantId);

    return {
      success: true,
      message: 'OAuth access revoked successfully',
    };
  }
}
