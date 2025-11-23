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
    // Map DTO algorithm to service method
    let method: 'semantic' | 'intent' | 'topic' | 'hierarchical' = 'semantic';
    if (clusterKeywordsDto.options?.algorithm === 'hierarchical') {
      method = 'hierarchical';
    } else if (clusterKeywordsDto.options?.algorithm === 'dbscan') {
      // DBSCAN is a type of semantic clustering
      method = 'semantic';
    }
    // kmeans also maps to semantic

    return this.keywordClusteringService.clusterKeywords({
      projectId: clusterKeywordsDto.projectId,
      keywords: clusterKeywordsDto.keywords,
      method,
      threshold: clusterKeywordsDto.options?.similarityThreshold,
    });
  }
}
