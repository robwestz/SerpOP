import {
  Controller,
  Get,
  UseGuards,
  Request,
  Query,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ApiUsageService } from './api-usage.service';

@ApiTags('api-usage')
@ApiBearerAuth()
@Controller('api-usage')
@UseGuards(JwtAuthGuard)
export class ApiUsageController {
  constructor(private readonly apiUsageService: ApiUsageService) {}

  @Get('quota')
  @ApiOperation({ summary: 'Get current API quota' })
  @ApiResponse({
    status: 200,
    description: 'Returns quota information',
  })
  async getQuota(@Request() req) {
    const userId = req.user.id;
    const tier = req.user.subscription?.tier || 'free';

    return await this.apiUsageService.getQuota(userId, tier);
  }

  @Get('by-endpoint')
  @ApiOperation({ summary: 'Get usage breakdown by endpoint' })
  @ApiResponse({
    status: 200,
    description: 'Returns usage by endpoint',
  })
  async getUsageByEndpoint(@Request() req) {
    const userId = req.user.id;

    return await this.apiUsageService.getUsageByEndpoint(userId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get usage history' })
  @ApiResponse({
    status: 200,
    description: 'Returns usage history',
  })
  async getUsageHistory(
    @Request() req,
    @Query('days') days?: number,
  ) {
    const userId = req.user.id;
    const daysNum = days ? parseInt(String(days)) : 30;

    return await this.apiUsageService.getUsageHistory(userId, daysNum);
  }
}
