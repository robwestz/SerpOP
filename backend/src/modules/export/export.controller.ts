import {
  Controller,
  Post,
  Body,
  Res,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ExportService, ExportFormat, ExportType } from './export.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';

export class ExportDataDto {
  format: ExportFormat;
  type: ExportType;
  title: string;
  data: any;
  metadata?: {
    tenant?: string;
    project?: string;
    dateRange?: { from: Date; to: Date };
  };
}

@ApiTags('export')
@ApiBearerAuth()
@Controller('export')
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(private readonly exportService: ExportService) {}

  @Post()
  @ApiOperation({ summary: 'Export data to PDF or Excel' })
  @ApiResponse({
    status: 200,
    description: 'File exported successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid request parameters',
  })
  async exportData(
    @Body() exportDto: ExportDataDto,
    @Res() res: Response,
  ): Promise<void> {
    try {
      const buffer = await this.exportService.exportData({
        format: exportDto.format,
        type: exportDto.type,
        title: exportDto.title,
        data: exportDto.data,
        metadata: exportDto.metadata,
      });

      // Set appropriate headers based on format
      const contentType =
        exportDto.format === 'pdf'
          ? 'application/pdf'
          : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

      const extension = exportDto.format === 'pdf' ? 'pdf' : 'xlsx';
      const filename = `${exportDto.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${extension}`;

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', buffer.length.toString());

      res.status(HttpStatus.OK).send(buffer);
    } catch (error) {
      console.error('Export error:', error);
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Failed to export data',
        error: error.message,
      });
    }
  }

  @Post('keywords')
  @ApiOperation({ summary: 'Export keywords report' })
  async exportKeywords(
    @Body() body: { format: ExportFormat; keywords: any[]; metadata?: any },
    @Res() res: Response,
  ): Promise<void> {
    return this.exportData(
      {
        format: body.format,
        type: 'keywords',
        title: 'Keywords Report',
        data: {
          keywords: body.keywords,
          summary: this.calculateKeywordsSummary(body.keywords),
        },
        metadata: body.metadata,
      },
      res,
    );
  }

  @Post('rankings')
  @ApiOperation({ summary: 'Export rankings report' })
  async exportRankings(
    @Body() body: { format: ExportFormat; rankings: any[]; metadata?: any },
    @Res() res: Response,
  ): Promise<void> {
    return this.exportData(
      {
        format: body.format,
        type: 'rankings',
        title: 'Rankings Report',
        data: {
          rankings: body.rankings,
          summary: this.calculateRankingsSummary(body.rankings),
        },
        metadata: body.metadata,
      },
      res,
    );
  }

  @Post('analytics')
  @ApiOperation({ summary: 'Export analytics report' })
  async exportAnalytics(
    @Body() body: { format: ExportFormat; data: any; metadata?: any },
    @Res() res: Response,
  ): Promise<void> {
    return this.exportData(
      {
        format: body.format,
        type: 'analytics',
        title: 'Analytics Report',
        data: body.data,
        metadata: body.metadata,
      },
      res,
    );
  }

  /**
   * Calculate summary statistics for keywords
   */
  private calculateKeywordsSummary(keywords: any[]): any {
    if (!keywords || keywords.length === 0) {
      return {
        total: 0,
        avgSearchVolume: 0,
        avgDifficulty: 0,
        totalSearches: 0,
      };
    }

    const total = keywords.length;
    const totalSearchVolume = keywords.reduce(
      (sum, kw) => sum + (kw.searchVolume || kw.search_volume || 0),
      0,
    );
    const totalDifficulty = keywords.reduce(
      (sum, kw) => sum + (kw.difficulty || 0),
      0,
    );

    return {
      total,
      avgSearchVolume: Math.round(totalSearchVolume / total),
      avgDifficulty: Math.round(totalDifficulty / total),
      totalSearches: totalSearchVolume,
    };
  }

  /**
   * Calculate summary statistics for rankings
   */
  private calculateRankingsSummary(rankings: any[]): any {
    if (!rankings || rankings.length === 0) {
      return {
        total: 0,
        avgPosition: 0,
        top3: 0,
        top10: 0,
        improved: 0,
        declined: 0,
      };
    }

    const total = rankings.length;
    const positions = rankings.map(
      (r) => r.position || r.current_position || 0,
    );
    const avgPosition =
      positions.reduce((sum, pos) => sum + pos, 0) / total;

    const top3 = rankings.filter(
      (r) => (r.position || r.current_position || 0) <= 3,
    ).length;
    const top10 = rankings.filter(
      (r) => (r.position || r.current_position || 0) <= 10,
    ).length;

    const improved = rankings.filter(
      (r) => (r.change || r.position_change || 0) < 0,
    ).length;
    const declined = rankings.filter(
      (r) => (r.change || r.position_change || 0) > 0,
    ).length;

    return {
      total,
      avgPosition,
      top3,
      top10,
      improved,
      declined,
    };
  }
}
