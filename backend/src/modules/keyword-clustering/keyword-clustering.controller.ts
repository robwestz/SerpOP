import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { KeywordClusteringService } from './keyword-clustering.service';
import { ClusterKeywordsDto } from './dto/cluster-keywords.dto';

/**
 * Keyword Clustering Controller
 * Handles keyword clustering and grouping requests
 */
@ApiTags('Keyword Clustering')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('keyword-clustering')
export class KeywordClusteringController {
  constructor(
    private readonly keywordClusteringService: KeywordClusteringService,
  ) {}

  @Post('cluster')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cluster keywords into semantic groups' })
  @ApiResponse({
    status: 200,
    description: 'Keywords successfully clustered',
  })
  async clusterKeywords(@Body() clusterKeywordsDto: ClusterKeywordsDto) {
    return this.keywordClusteringService.clusterKeywords(
      clusterKeywordsDto.keywords,
      clusterKeywordsDto.options,
    );
  }

  @Post('analyze-clusters')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analyze existing keyword clusters' })
  @ApiResponse({
    status: 200,
    description: 'Cluster analysis completed',
  })
  async analyzeClusters(@Body() body: { clusterIds: string[] }) {
    return this.keywordClusteringService.analyzeClusters(body.clusterIds);
  }
}
