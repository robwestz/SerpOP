import { Test, TestingModule } from '@nestjs/testing';
import { KeywordResolver } from '../keyword.resolver';
import { KeywordService } from '../../../keywords/keyword.service';
import { KeywordClusteringService } from '../../../keyword-clustering/keyword-clustering.service';
import { SearchIntentClassifierService } from '../../../search-intent/search-intent-classifier.service';
import { ApiIntegrationsService } from '../../../api-integrations/api-integrations.service';
import { KeywordIntent, KeywordStatus } from '../../../keywords/entities/keyword.entity';

describe('KeywordResolver', () => {
  let resolver: KeywordResolver;
  let keywordService: jest.Mocked<KeywordService>;
  let clusteringService: jest.Mocked<KeywordClusteringService>;
  let intentClassifier: jest.Mocked<SearchIntentClassifierService>;
  let apiIntegrations: jest.Mocked<ApiIntegrationsService>;

  const mockKeyword = {
    id: 'keyword-1',
    keyword: 'seo tools',
    searchVolume: 1000,
    difficulty: 50,
    cpc: 2.5,
    intent: KeywordIntent.COMMERCIAL,
    status: KeywordStatus.ACTIVE,
    currentPosition: 5,
    positionChange: 2,
    relatedKeywords: ['seo software', 'seo platforms'],
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
    projectId: 'project-1',
    competition: 0.7,
    searchVolumeTrend: {},
    bestPosition: 3,
    worstPosition: 10,
    serpFeatures: [],
    metadata: {},
    notes: '',
    lastCheckedAt: null,
    lastRankedAt: new Date(),
    deletedAt: null,
    project: null,
    isRanking: true,
    isTopTen: true,
    difficultyLevel: 'Medium',
  };

  beforeEach(async () => {
    const mockKeywordService = {
      findAll: jest.fn(),
      findOne: jest.fn(),
      getStatistics: jest.fn(),
      researchKeywords: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    const mockClusteringService = {
      clusterKeywords: jest.fn(),
    };

    const mockIntentClassifier = {
      classifyIntent: jest.fn(),
    };

    const mockApiIntegrations = {
      getKeywordSuggestions: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        KeywordResolver,
        {
          provide: KeywordService,
          useValue: mockKeywordService,
        },
        {
          provide: KeywordClusteringService,
          useValue: mockClusteringService,
        },
        {
          provide: SearchIntentClassifierService,
          useValue: mockIntentClassifier,
        },
        {
          provide: ApiIntegrationsService,
          useValue: mockApiIntegrations,
        },
      ],
    }).compile();

    resolver = module.get<KeywordResolver>(KeywordResolver);
    keywordService = module.get(KeywordService);
    clusteringService = module.get(KeywordClusteringService);
    intentClassifier = module.get(SearchIntentClassifierService);
    apiIntegrations = module.get(ApiIntegrationsService);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  describe('getKeywords', () => {
    it('should return array of keywords', async () => {
      const mockResult = {
        data: [mockKeyword],
        total: 1,
        page: 1,
        limit: 50,
      };

      keywordService.findAll.mockResolvedValue(mockResult);

      const result = await resolver.getKeywords('project-1', 50, 0);

      expect(result).toHaveLength(1);
      expect(result[0].keyword).toBe('seo tools');
      expect(keywordService.findAll).toHaveBeenCalledWith('project-1', {
        limit: 50,
        offset: 0,
        sortBy: 'createdAt',
        sortOrder: 'DESC',
      });
    });

    it('should handle empty results', async () => {
      keywordService.findAll.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 50,
      });

      const result = await resolver.getKeywords('project-1');

      expect(result).toEqual([]);
    });

    it('should handle errors gracefully', async () => {
      keywordService.findAll.mockRejectedValue(new Error('Database error'));

      await expect(resolver.getKeywords('project-1')).rejects.toThrow(
        'Failed to fetch keywords',
      );
    });
  });

  describe('getKeyword', () => {
    it('should return a single keyword', async () => {
      keywordService.findOne.mockResolvedValue(mockKeyword);

      const result = await resolver.getKeyword('keyword-1', 'project-1');

      expect(result).toBeDefined();
      expect(result.keyword).toBe('seo tools');
      expect(keywordService.findOne).toHaveBeenCalledWith('keyword-1', 'project-1');
    });

    it('should return null if keyword not found', async () => {
      keywordService.findOne.mockRejectedValue(new Error('Keyword not found'));

      const result = await resolver.getKeyword('invalid-id', 'project-1');

      expect(result).toBeNull();
    });
  });

  describe('getKeywordClusters', () => {
    it('should return keyword clusters', async () => {
      const mockKeywords = {
        data: [mockKeyword],
        total: 1,
        page: 1,
        limit: 1000,
      };

      const mockClusters = [
        {
          id: 'cluster-1',
          name: 'SEO Tools',
          keywords: ['seo tools', 'seo software'],
          keywordCount: 2,
          averageDifficulty: 45,
          totalSearchVolume: 2000,
          coherenceScore: 0.85,
        },
      ];

      keywordService.findAll.mockResolvedValue(mockKeywords);
      clusteringService.clusterKeywords.mockResolvedValue(mockClusters);

      const result = await resolver.getKeywordClusters('project-1');

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('SEO Tools');
      expect(clusteringService.clusterKeywords).toHaveBeenCalledWith({
        projectId: 'project-1',
        keywords: ['seo tools'],
        method: 'semantic',
      });
    });
  });

  describe('getKeywordMetrics', () => {
    it('should return keyword metrics', async () => {
      const mockStats = {
        total: 100,
        ranking: 75,
        topTen: 25,
        byIntent: {
          informational: 40,
          navigational: 10,
          transactional: 30,
          commercial: 20,
        },
        byDifficulty: {
          easy: 20,
          medium: 50,
          hard: 25,
          veryHard: 5,
        },
        totalVolume: 50000,
        avgDifficulty: 45,
      };

      keywordService.getStatistics.mockResolvedValue(mockStats);

      const result = await resolver.getKeywordMetrics('project-1');

      expect(result.totalKeywords).toBe(100);
      expect(result.totalSearchVolume).toBe(50000);
      expect(result.averageDifficulty).toBe(45);
      expect(result.rankingKeywords).toBe(75);
      expect(result.top10Keywords).toBe(25);
    });
  });

  describe('getKeywordSuggestions', () => {
    it('should return keyword suggestions', async () => {
      const mockSuggestions = [
        {
          keyword: 'best seo tools',
          searchVolume: 1500,
          difficulty: 55,
          opportunityScore: 75,
          cpc: 3.0,
          intent: KeywordIntent.COMMERCIAL,
        },
      ];

      keywordService.researchKeywords.mockResolvedValue(mockSuggestions);

      const result = await resolver.getKeywordSuggestions(
        'project-1',
        'seo tools',
        50,
      );

      expect(result).toHaveLength(1);
      expect(result[0].keyword).toBe('best seo tools');
      expect(result[0].searchVolume).toBe(1500);
      expect(keywordService.researchKeywords).toHaveBeenCalledWith(
        'seo tools',
        'project-1',
        50,
      );
    });
  });

  describe('clusterKeywords', () => {
    it('should cluster keywords and return results', async () => {
      const mockKeywords = {
        data: [mockKeyword],
        total: 1,
        page: 1,
        limit: 1000,
      };

      const mockClusters = [
        {
          id: 'cluster-1',
          name: 'SEO Tools',
          keywords: ['seo tools'],
          keywordCount: 1,
          averageDifficulty: 50,
          totalSearchVolume: 1000,
          coherenceScore: 0.9,
        },
      ];

      keywordService.findAll.mockResolvedValue(mockKeywords);
      clusteringService.clusterKeywords.mockResolvedValue(mockClusters);

      const result = await resolver.clusterKeywords(
        'project-1',
        ['seo tools', 'seo software'],
        'semantic',
      );

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('SEO Tools');
      expect(clusteringService.clusterKeywords).toHaveBeenCalledWith({
        projectId: 'project-1',
        keywords: ['seo tools', 'seo software'],
        method: 'semantic',
      });
    });
  });

  describe('classifyKeywordIntent', () => {
    it('should classify keyword intent', async () => {
      const mockClassification = {
        id: 'intent-1',
        keyword: 'buy seo tools',
        intent: KeywordIntent.TRANSACTIONAL,
      };

      intentClassifier.classifyIntent.mockResolvedValue(mockClassification);

      const result = await resolver.classifyKeywordIntent(
        'project-1',
        'buy seo tools',
        1200,
      );

      expect(result.keyword).toBe('buy seo tools');
      expect(result.intent).toBe(KeywordIntent.TRANSACTIONAL);
      expect(intentClassifier.classifyIntent).toHaveBeenCalledWith(
        'project-1',
        'buy seo tools',
        { searchVolume: 1200 },
      );
    });
  });

  describe('getRelatedKeywords', () => {
    it('should return related keywords', async () => {
      const mockKeywordType = {
        id: 'keyword-1',
        keyword: 'seo tools',
        searchVolume: 1000,
        difficulty: 50,
        cpc: 2.5,
        intent: KeywordIntent.COMMERCIAL,
        currentRank: 5,
        rankChange: 2,
        relatedKeywords: ['seo software', 'seo platforms'],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await resolver.getRelatedKeywords(mockKeywordType);

      expect(result).toEqual(['seo software', 'seo platforms']);
    });

    it('should return empty array if no related keywords', async () => {
      const mockKeywordType = {
        id: 'keyword-1',
        keyword: 'seo tools',
        searchVolume: 1000,
        difficulty: 50,
        cpc: 2.5,
        intent: KeywordIntent.COMMERCIAL,
        currentRank: 5,
        rankChange: 2,
        relatedKeywords: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = await resolver.getRelatedKeywords(mockKeywordType);

      expect(result).toEqual([]);
    });
  });
});
