import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { InvitationService } from '../services/invitation.service';
import {
  CreateInvitationDto,
  BulkCreateInvitationsDto,
  AcceptInvitationDto,
  ResendInvitationDto,
  RevokeInvitationDto,
} from '../dto/invitation.dto';

/**
 * Invitation Controller
 * Handles team invitation endpoints
 */
@Controller('api/v1')
export class InvitationController {
  constructor(private readonly invitationService: InvitationService) {}

  /**
   * GET /api/v1/teams/:teamId/invitations
   * Get all team invitations
   */
  @Get('teams/:teamId/invitations')
  @UseGuards(JwtAuthGuard)
  async getInvitations(@Param('teamId') teamId: string, @Query() filters: any) {
    return this.invitationService.getInvitations(teamId, filters);
  }

  /**
   * POST /api/v1/teams/:teamId/invitations
   * Create invitation
   */
  @Post('teams/:teamId/invitations')
  @UseGuards(JwtAuthGuard)
  async createInvitation(
    @Param('teamId') teamId: string,
    @Request() req,
    @Body() dto: CreateInvitationDto,
  ) {
    return this.invitationService.createInvitation(teamId, req.user.id, dto);
  }

  /**
   * POST /api/v1/teams/:teamId/invitations/bulk
   * Bulk create invitations
   */
  @Post('teams/:teamId/invitations/bulk')
  @UseGuards(JwtAuthGuard)
  async bulkCreateInvitations(
    @Param('teamId') teamId: string,
    @Request() req,
    @Body() dto: BulkCreateInvitationsDto,
  ) {
    return this.invitationService.bulkCreateInvitations(teamId, req.user.id, dto.invitations);
  }

  /**
   * GET /api/v1/invitations/:token
   * Get invitation by token (public)
   */
  @Get('invitations/:token')
  async getInvitationByToken(@Param('token') token: string) {
    return this.invitationService.getInvitationByToken(token);
  }

  /**
   * POST /api/v1/invitations/accept
   * Accept invitation
   */
  @Post('invitations/accept')
  @UseGuards(JwtAuthGuard)
  async acceptInvitation(@Request() req, @Body() dto: AcceptInvitationDto) {
    return this.invitationService.acceptInvitation(dto, req.user.id);
  }

  /**
   * POST /api/v1/invitations/decline
   * Decline invitation
   */
  @Post('invitations/decline')
  async declineInvitation(@Body() body: { token: string }) {
    await this.invitationService.declineInvitation(body.token);
    return { message: 'Invitation declined' };
  }

  /**
   * POST /api/v1/teams/:teamId/invitations/:invitationId/resend
   * Resend invitation
   */
  @Post('teams/:teamId/invitations/:invitationId/resend')
  @UseGuards(JwtAuthGuard)
  async resendInvitation(
    @Param('teamId') teamId: string,
    @Param('invitationId') invitationId: string,
    @Request() req,
    @Body() dto: ResendInvitationDto,
  ) {
    return this.invitationService.resendInvitation(teamId, invitationId, req.user.id, dto);
  }

  /**
   * POST /api/v1/teams/:teamId/invitations/:invitationId/revoke
   * Revoke invitation
   */
  @Post('teams/:teamId/invitations/:invitationId/revoke')
  @UseGuards(JwtAuthGuard)
  async revokeInvitation(
    @Param('teamId') teamId: string,
    @Param('invitationId') invitationId: string,
    @Request() req,
    @Body() dto: RevokeInvitationDto,
  ) {
    await this.invitationService.revokeInvitation(teamId, invitationId, req.user.id, dto);
    return { message: 'Invitation revoked' };
  }

  /**
   * GET /api/v1/teams/:teamId/invitations/:invitationId/link
   * Get invitation link
   */
  @Get('teams/:teamId/invitations/:invitationId/link')
  @UseGuards(JwtAuthGuard)
  async getInvitationLink(@Param('invitationId') invitationId: string) {
    const link = await this.invitationService.getInvitationLink(invitationId);
    return { link };
  }

  /**
   * GET /api/v1/invitations/:token/validate
   * Validate invitation token
   */
  @Get('invitations/:token/validate')
  async validateToken(@Param('token') token: string) {
    const valid = await this.invitationService.validateToken(token);
    return { valid };
  }
}
