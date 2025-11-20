import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere, In } from 'typeorm';
import { Keyword, SearchIntent } from '../database/entities/Keyword.entity';
import { KeywordRanking } from '../database/entities/KeywordRanking.entity';
import { Project } from '../database/entities/Project.entity';

export interface CreateKeywordDto {
  projectId: string;
  keyword: string;
  targetUrl?: string;
  searchIntent?: SearchIntent;
  tags?: string[];
  groupId?: string;
}

export interface BulkImportDto {
  projectId: string;
  keywords: Array<{
    keyword: string;
    targetUrl?: string;
    tags?: string[];
  }>;
}

export interface KeywordFilters {
  projectId?: string;
  search?: string;
  searchIntent?: SearchIntent;
  tags?: string[];
  minPosition?: number;
  maxPosition?: number;
  minVolume?: number;
  maxVolume?: number;
  minDifficulty?: number;
  maxDifficulty?: number;
  groupId?: string;
  sortBy?: 'keyword' | 'searchVolume' | 'difficulty' | 'currentPosition' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface KeywordResearchResult {
  seedKeyword: string;
  suggestions: Array<{
    keyword: string;
    searchVolume: number;
    difficulty: number;
    cpc: number;
    competition: number;
    trend: 'up' | 'down' | 'stable';
  }>;
  questions: string[];
  related: string[];
  longtail: string[];
}

@Injectable()
export class KeywordService {
  constructor(
    @InjectRepository(Keyword)
    private keywordRepository: Repository<Keyword>,
    @InjectRepository(KeywordRanking)
    private rankingRepository: Repository<KeywordRanking>,
    @InjectRepository(Project)
    private projectRepository: Repository<Project>,
  ) {}

  async create(tenantId: string, dto: CreateKeywordDto): Promise<Keyword> {
    // Verify project belongs to tenant
    const project = await this.projectRepository.findOne({
      where: { id: dto.projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // Check for duplicate keyword in project
    const existing = await this.keywordRepository.findOne({
      where: {
        projectId: dto.projectId,
        keyword: dto.keyword.toLowerCase().trim(),
        deletedAt: null,
      },
    });

    if (existing) {
      throw new BadRequestException('Keyword already exists in this project');
    }

    const keyword = this.keywordRepository.create({
      ...dto,
      keyword: dto.keyword.toLowerCase().trim(),
      tenantId,
    });

    return await this.keywordRepository.save(keyword);
  }

  async bulkImport(tenantId: string, dto: BulkImportDto): Promise<{ imported: number; duplicate: number; failed: number }> {
    // Verify project
    const project = await this.projectRepository.findOne({
      where: { id: dto.projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    let imported = 0;
    let duplicate = 0;
    let failed = 0;

    // Get existing keywords for this project
    const existingKeywords = await this.keywordRepository.find({
      where: { projectId: dto.projectId, deletedAt: null },
      select: ['keyword'],
    });

    const existingSet = new Set(existingKeywords.map(k => k.keyword.toLowerCase()));

    for (const item of dto.keywords) {
      try {
        const normalizedKeyword = item.keyword.toLowerCase().trim();

        if (existingSet.has(normalizedKeyword)) {
          duplicate++;
          continue;
        }

        const keyword = this.keywordRepository.create({
          projectId: dto.projectId,
          tenantId,
          keyword: normalizedKeyword,
          targetUrl: item.targetUrl,
          tags: item.tags,
        });

        await this.keywordRepository.save(keyword);
        existingSet.add(normalizedKeyword);
        imported++;
      } catch (error) {
        failed++;
      }
    }

    return { imported, duplicate, failed };
  }

  async findAll(tenantId: string, filters: KeywordFilters): Promise<{ keywords: Keyword[]; total: number }> {
    const {
      projectId,
      search,
      searchIntent,
      tags,
      minPosition,
      maxPosition,
      minVolume,
      maxVolume,
      minDifficulty,
      maxDifficulty,
      groupId,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 50,
    } = filters;

    const queryBuilder = this.keywordRepository.createQueryBuilder('keyword')
      .where('keyword.tenantId = :tenantId', { tenantId })
      .andWhere('keyword.deletedAt IS NULL');

    if (projectId) {
      queryBuilder.andWhere('keyword.projectId = :projectId', { projectId });
    }

    if (search) {
      queryBuilder.andWhere('keyword.keyword ILIKE :search', { search: `%${search}%` });
    }

    if (searchIntent) {
      queryBuilder.andWhere('keyword.searchIntent = :searchIntent', { searchIntent });
    }

    if (tags && tags.length > 0) {
      queryBuilder.andWhere('keyword.tags && :tags', { tags });
    }

    if (minPosition !== undefined) {
      queryBuilder.andWhere('keyword.currentPosition >= :minPosition', { minPosition });
    }

    if (maxPosition !== undefined) {
      queryBuilder.andWhere('keyword.currentPosition <= :maxPosition', { maxPosition });
    }

    if (minVolume !== undefined) {
      queryBuilder.andWhere('keyword.searchVolume >= :minVolume', { minVolume });
    }

    if (maxVolume !== undefined) {
      queryBuilder.andWhere('keyword.searchVolume <= :maxVolume', { maxVolume });
    }

    if (minDifficulty !== undefined) {
      queryBuilder.andWhere('keyword.difficulty >= :minDifficulty', { minDifficulty });
    }

    if (maxDifficulty !== undefined) {
      queryBuilder.andWhere('keyword.difficulty <= :maxDifficulty', { maxDifficulty });
    }

    if (groupId) {
      queryBuilder.andWhere('keyword.groupId = :groupId', { groupId });
    }

    // Sorting
    const orderDirection = sortOrder.toUpperCase() as 'ASC' | 'DESC';
    queryBuilder.orderBy(`keyword.${sortBy}`, orderDirection);

    // Pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [keywords, total] = await queryBuilder.getManyAndCount();

    return { keywords, total };
  }

  async findOne(id: string, tenantId: string): Promise<Keyword> {
    const keyword = await this.keywordRepository.findOne({
      where: { id, tenantId, deletedAt: null },
      relations: ['project', 'rankings'],
    });

    if (!keyword) {
      throw new NotFoundException('Keyword not found');
    }

    return keyword;
  }

  async update(id: string, tenantId: string, updates: Partial<CreateKeywordDto>): Promise<Keyword> {
    const keyword = await this.findOne(id, tenantId);

    // Check for duplicate if keyword text is being changed
    if (updates.keyword && updates.keyword !== keyword.keyword) {
      const existing = await this.keywordRepository.findOne({
        where: {
          projectId: keyword.projectId,
          keyword: updates.keyword.toLowerCase().trim(),
          deletedAt: null,
        },
      });

      if (existing && existing.id !== id) {
        throw new BadRequestException('Keyword already exists in this project');
      }
    }

    Object.assign(keyword, updates);
    if (updates.keyword) {
      keyword.keyword = updates.keyword.toLowerCase().trim();
    }

    return await this.keywordRepository.save(keyword);
  }

  async delete(id: string, tenantId: string): Promise<void> {
    const keyword = await this.findOne(id, tenantId);
    keyword.deletedAt = new Date();
    await this.keywordRepository.save(keyword);
  }

  async bulkDelete(ids: string[], tenantId: string): Promise<number> {
    const keywords = await this.keywordRepository.find({
      where: { id: In(ids), tenantId, deletedAt: null },
    });

    const now = new Date();
    keywords.forEach(k => k.deletedAt = now);
    await this.keywordRepository.save(keywords);

    return keywords.length;
  }

  async getRankingHistory(
    id: string,
    tenantId: string,
    period: '7d' | '30d' | '90d' | '1y' = '30d'
  ): Promise<any> {
    const keyword = await this.findOne(id, tenantId);

    const daysAgo = period === '7d' ? 7 : period === '30d' ? 30 : period === '90d' ? 90 : 365;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    const rankings = await this.rankingRepository.find({
      where: { keywordId: id },
      order: { checkedAt: 'ASC' },
    });

    const filtered = rankings.filter(r => r.checkedAt >= startDate);

    const positions = filtered.map(r => r.position);
    const bestPosition = positions.length > 0 ? Math.min(...positions) : null;
    const worstPosition = positions.length > 0 ? Math.max(...positions) : null;
    const avgPosition = positions.length > 0
      ? positions.reduce((sum, pos) => sum + pos, 0) / positions.length
      : null;

    return {
      keywordId: id,
      keyword: keyword.keyword,
      period,
      currentPosition: keyword.currentPosition,
      previousPosition: keyword.previousPosition,
      positionChange: keyword.currentPosition && keyword.previousPosition
        ? keyword.previousPosition - keyword.currentPosition
        : null,
      bestPosition,
      worstPosition,
      averagePosition: avgPosition ? Math.round(avgPosition) : null,
      history: filtered.map(r => ({
        position: r.position,
        url: r.url,
        checkedAt: r.checkedAt,
        searchEngine: r.searchEngine,
        deviceType: r.deviceType,
      })),
    };
  }

  async getSuggestions(id: string, tenantId: string, type: 'related' | 'questions' | 'longtail' = 'related'): Promise<string[]> {
    const keyword = await this.findOne(id, tenantId);

    // In a real implementation, this would call external APIs (Google Suggest, Answer The Public, etc.)
    // For now, return mock data structure
    return [];
  }

  async calculateDifficulty(id: string, tenantId: string): Promise<any> {
    const keyword = await this.findOne(id, tenantId);

    // Difficulty calculation based on multiple factors
    const factors = {
      searchVolume: this.calculateVolumeScore(keyword.searchVolume || 0),
      competition: keyword.competition || 0,
      domainAuthority: 0, // Would analyze SERP competitors
      contentQuality: 0, // Would analyze SERP content
      backlinkProfile: 0, // Would analyze SERP backlinks
    };

    const difficulty = Math.round(
      (factors.searchVolume * 0.2) +
      (factors.competition * 0.3) +
      (factors.domainAuthority * 0.2) +
      (factors.contentQuality * 0.15) +
      (factors.backlinkProfile * 0.15)
    );

    // Update keyword difficulty
    keyword.difficulty = difficulty;
    await this.keywordRepository.save(keyword);

    return {
      keywordId: id,
      keyword: keyword.keyword,
      difficulty,
      factors,
      recommendation: this.getDifficultyRecommendation(difficulty),
    };
  }

  async analyzeIntent(id: string, tenantId: string): Promise<any> {
    const keyword = await this.findOne(id, tenantId);

    // Intent analysis based on keyword patterns and SERP features
    const intent = this.detectSearchIntent(keyword.keyword);
    const confidence = this.calculateIntentConfidence(keyword.keyword, intent);

    // Update keyword intent
    keyword.searchIntent = intent;
    await this.keywordRepository.save(keyword);

    return {
      keywordId: id,
      keyword: keyword.keyword,
      intent,
      confidence,
      reasoning: this.getIntentReasoning(keyword.keyword, intent),
    };
  }

  async research(seedKeyword: string, tenantId: string): Promise<KeywordResearchResult> {
    // In a real implementation, this would call external APIs
    // (Google Keyword Planner, SEMrush, Ahrefs, etc.)

    const normalized = seedKeyword.toLowerCase().trim();

    return {
      seedKeyword: normalized,
      suggestions: [],
      questions: [],
      related: [],
      longtail: [],
    };
  }

  async createGroup(
    projectId: string,
    tenantId: string,
    name: string,
    keywordIds: string[]
  ): Promise<{ groupId: string; updated: number }> {
    // Verify project
    const project = await this.projectRepository.findOne({
      where: { id: projectId, tenantId, deletedAt: null },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const groupId = `group_${Date.now()}`;

    const keywords = await this.keywordRepository.find({
      where: { id: In(keywordIds), projectId, tenantId, deletedAt: null },
    });

    keywords.forEach(k => k.groupId = groupId);
    await this.keywordRepository.save(keywords);

    return { groupId, updated: keywords.length };
  }

  async addTags(ids: string[], tenantId: string, tags: string[]): Promise<number> {
    const keywords = await this.keywordRepository.find({
      where: { id: In(ids), tenantId, deletedAt: null },
    });

    keywords.forEach(k => {
      const existingTags = k.tags || [];
      k.tags = [...new Set([...existingTags, ...tags])];
    });

    await this.keywordRepository.save(keywords);
    return keywords.length;
  }

  async removeTags(ids: string[], tenantId: string, tags: string[]): Promise<number> {
    const keywords = await this.keywordRepository.find({
      where: { id: In(ids), tenantId, deletedAt: null },
    });

    keywords.forEach(k => {
      if (k.tags) {
        k.tags = k.tags.filter(t => !tags.includes(t));
      }
    });

    await this.keywordRepository.save(keywords);
    return keywords.length;
  }

  // Private helper methods

  private calculateVolumeScore(volume: number): number {
    if (volume === 0) return 0;
    if (volume < 100) return 20;
    if (volume < 500) return 40;
    if (volume < 1000) return 60;
    if (volume < 5000) return 80;
    return 100;
  }

  private getDifficultyRecommendation(difficulty: number): string {
    if (difficulty < 30) return 'Easy - Good opportunity for quick wins';
    if (difficulty < 50) return 'Medium - Moderate effort required';
    if (difficulty < 70) return 'Hard - Requires strong content and backlinks';
    return 'Very Hard - Highly competitive, long-term effort needed';
  }

  private detectSearchIntent(keyword: string): SearchIntent {
    const lower = keyword.toLowerCase();

    // Informational patterns
    if (/(what|how|why|when|where|who|guide|tutorial|learn)/i.test(lower)) {
      return 'informational';
    }

    // Transactional patterns
    if (/(buy|purchase|order|price|cheap|discount|deal|shop|store)/i.test(lower)) {
      return 'transactional';
    }

    // Commercial patterns
    if (/(best|top|review|compare|vs|versus|alternative)/i.test(lower)) {
      return 'commercial';
    }

    // Navigational patterns
    if (/(login|sign in|official|website|homepage)/i.test(lower)) {
      return 'navigational';
    }

    return 'informational'; // Default
  }

  private calculateIntentConfidence(keyword: string, intent: SearchIntent): number {
    // Simple confidence calculation based on pattern strength
    const patterns = {
      informational: /(what|how|why|when|where|who|guide|tutorial)/i,
      transactional: /(buy|purchase|order|price|cheap|discount)/i,
      commercial: /(best|top|review|compare|vs|versus)/i,
      navigational: /(login|sign in|official|website)/i,
    };

    const matches = keyword.match(patterns[intent]);
    return matches ? Math.min(95, 70 + (matches.length * 10)) : 50;
  }

  private getIntentReasoning(keyword: string, intent: SearchIntent): string {
    const lower = keyword.toLowerCase();

    switch (intent) {
      case 'informational':
        if (lower.includes('how')) return 'Contains "how" - users seeking instructions';
        if (lower.includes('what')) return 'Contains "what" - users seeking definitions';
        return 'Likely seeking information or knowledge';

      case 'transactional':
        if (lower.includes('buy')) return 'Contains "buy" - high purchase intent';
        if (lower.includes('price')) return 'Contains "price" - ready to purchase';
        return 'Users ready to take action';

      case 'commercial':
        if (lower.includes('best')) return 'Contains "best" - comparing options';
        if (lower.includes('review')) return 'Contains "review" - researching products';
        return 'Users in research phase before purchase';

      case 'navigational':
        return 'Users looking for specific website or brand';

      default:
        return 'General search intent';
    }
  }
}
