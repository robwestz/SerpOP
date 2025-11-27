import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { TransformService } from './transform.service';
import { TransformDataDto } from './dto/transform-data.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

/**
 * Transform Controller
 * Manages data transformation operations
 */
@ApiTags('transform')
@Controller('projects/:projectId/transform')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class TransformController {
  constructor(private readonly transformService: TransformService) {}

  /**
   * Transform data
   */
  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Transform data' })
  @ApiResponse({
    status: 200,
    description: 'Data transformed successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid transformation request' })
  async transformData(
    @Param('projectId') projectId: string,
    @Body() dto: TransformDataDto,
  ) {
    return this.transformService.transformData(dto);
  }

  /**
   * Get transformation status
   */
  @Get('status/:id')
  @ApiOperation({ summary: 'Get transformation status' })
  @ApiResponse({ status: 200, description: 'Status retrieved' })
  @ApiResponse({ status: 404, description: 'Transformation not found' })
  async getTransformStatus(
    @Param('projectId') projectId: string,
    @Param('id') id: string,
  ) {
    return this.transformService.getTransformStatus(id);
  }
}
