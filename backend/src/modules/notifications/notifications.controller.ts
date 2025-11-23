import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationType } from './entities/notification.entity';

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all notifications for current user' })
  @ApiQuery({ name: 'unreadOnly', required: false, type: Boolean })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'offset', required: false, type: Number })
  @ApiQuery({ name: 'type', required: false, enum: NotificationType })
  @ApiResponse({
    status: 200,
    description: 'Returns notifications list',
  })
  async findAll(
    @Request() req,
    @Query('unreadOnly') unreadOnly?: boolean,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('type') type?: NotificationType,
  ) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    return await this.notificationsService.findAll(userId, tenantId, {
      unreadOnly: unreadOnly === true,
      limit: limit ? parseInt(String(limit)) : undefined,
      offset: offset ? parseInt(String(offset)) : undefined,
      type,
    });
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notifications count' })
  @ApiResponse({
    status: 200,
    description: 'Returns unread count',
  })
  async getUnreadCount(@Request() req) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    const count = await this.notificationsService.getUnreadCount(
      userId,
      tenantId,
    );

    return { count };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single notification' })
  @ApiResponse({
    status: 200,
    description: 'Returns notification',
  })
  @ApiResponse({
    status: 404,
    description: 'Notification not found',
  })
  async findOne(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    return await this.notificationsService.findOne(id, userId, tenantId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new notification (admin only)' })
  @ApiResponse({
    status: 201,
    description: 'Notification created',
  })
  async create(
    @Body() createDto: CreateNotificationDto,
    @Request() req,
  ) {
    const tenantId = req.user.tenantId;

    return await this.notificationsService.create(createDto, tenantId);
  }

  @Post(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  @ApiResponse({
    status: 200,
    description: 'Notification marked as read',
  })
  async markAsRead(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    return await this.notificationsService.markAsRead(id, userId, tenantId);
  }

  @Post('read-all')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({
    status: 200,
    description: 'All notifications marked as read',
  })
  async markAllAsRead(@Request() req) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    await this.notificationsService.markAllAsRead(userId, tenantId);

    return { success: true };
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a notification' })
  @ApiResponse({
    status: 200,
    description: 'Notification deleted',
  })
  async remove(@Param('id') id: string, @Request() req) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    await this.notificationsService.remove(id, userId, tenantId);

    return { success: true };
  }

  @Delete()
  @ApiOperation({ summary: 'Delete all notifications' })
  @ApiResponse({
    status: 200,
    description: 'All notifications deleted',
  })
  async removeAll(@Request() req) {
    const userId = req.user.id;
    const tenantId = req.user.tenantId;

    await this.notificationsService.removeAll(userId, tenantId);

    return { success: true };
  }
}
