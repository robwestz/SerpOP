import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SemanticKeywordService } from './semantic-keyword.service';
import { Keyword } from './entities/keyword.entity';
import { SeiXService } from '../sei-x/sei-x.service';
import { Neo4jService } from '../sei-x/neo4j.service';

describe('SemanticKeywordService', () => {
  let service: SemanticKeywordService;
  let keywordRepository: jest.Mocked<Repository<Keyword>>;
  let seiXService: jest.Mocked<SeiXService>;
  let neo4jService: jest.Mocked<Neo4jService>;

  const mockKeywordRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const mockSeiXService = {
    extractKeywords: jest.fn(),
    calculateSimilarity: jest.fn(),
    batchSimilarity: jest.fn(),
  };

  const mockNeo4jService = {
    storeKeywordWithRelationships: jest.fn(),
    getKeywordClusters: jest.fn(),
    findSimilarKeywords: jest.fn(),
    getKeywordGraph: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SemanticKeywordService,
        {
          provide: getRepositoryToken(Keyword),
          useValue: mockKeywordRepository,
        },
        {
          provide: SeiXService,
          useValue: mockSeiXService,
        },
        {
          provide: Neo4jService,
          useValue: mockNeo4jService,
        },
      ],
    }).compile();

    service = module.get<SemanticKeywordService>(SemanticKeywordService);
    keywordRepository = module.get(getRepositoryToken(Keyword));
    seiXService = module.get(SeiXService);
    neo4jService = module.get(Neo4jService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('analyzeContent', () => {
    const projectId = 'project-123';
    const content = 'Best SEO practices for content optimization in 2024';

    it('should extract keywords and store relationships in Neo4j', async () => {
      const extractionResult = {
        keywords: [
          { keyword: 'SEO practices', confidence: 0.9, category: 'seo' },
          { keyword: 'content optimization', confidence: 0.85, category: 'content' },
        ],
        relationships: [
          {
            source: 'SEO practices',
            target: 'content optimization',
            type: 'related',
            weight: 0.8,
          },
        ],
        metadata: { language: 'en', processingTime: 120 },
      };

      mockSeiXService.extractKeywords.mockResolvedValue(extractionResult);
      mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

      const result = await service.analyzeContent(projectId, content);

      expect(mockSeiXService.extractKeywords).toHaveBeenCalledWith({
        text: content,
        transformer: 'seo',
        language: 'en',
        minConfidence: 0.5,
        maxKeywords: 50,
      });

      expect(mockNeo4jService.storeKeywordWithRelationships).toHaveBeenCalledTimes(2);
      expect(result.keywords).toHaveLength(2);
      expect(result.keywords[0].keyword).toBe('SEO practices');
      expect(result.keywords[0].confidence).toBe(0.9);
      expect(result.keywords[0].searchIntent).toBeDefined();
      expect(result.relationships).toHaveLength(1);
      expect(result.metadata).toEqual(extractionResult.metadata);
    });

    it('should use custom options when provided', async () => {
      mockSeiXService.extractKeywords.mockResolvedValue({
        keywords: [],
        relationships: [],
        metadata: {},
      });

      await service.analyzeContent(projectId, content, {
        transformer: 'legal',
        language: 'sv',
        minConfidence: 0.7,
        maxKeywords: 100,
      });

      expect(mockSeiXService.extractKeywords).toHaveBeenCalledWith({
        text: content,
        transformer: 'legal',
        language: 'sv',
        minConfidence: 0.7,
        maxKeywords: 100,
      });
    });

    it('should infer search intent correctly', async () => {
      const extractionResult = {
        keywords: [
          { keyword: 'buy SEO tools', confidence: 0.9, category: 'product' },
          { keyword: 'best SEO software', confidence: 0.85, category: 'comparison' },
          { keyword: 'how to do SEO', confidence: 0.8, category: 'tutorial' },
          { keyword: 'semrush login', confidence: 0.75, category: 'brand' },
        ],
        relationships: [],
        metadata: {},
      };

      mockSeiXService.extractKeywords.mockResolvedValue(extractionResult);
      mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

      const result = await service.analyzeContent(projectId, content);

      expect(result.keywords[0].searchIntent).toBe('transactional'); // "buy"
      expect(result.keywords[1].searchIntent).toBe('commercial'); // "best"
      expect(result.keywords[2].searchIntent).toBe('informational'); // default
      expect(result.keywords[3].searchIntent).toBe('navigational'); // "login"
    });
  });

  describe('getSemanticClusters', () => {
    const projectId = 'project-123';

    it('should return semantic clusters from Neo4j', async () => {
      const mockClusters = [
        {
          cluster: ['SEO optimization', 'search engine optimization', 'SEO best practices'],
          centrality: 0.85,
        },
        {
          cluster: ['content marketing', 'content strategy', 'content creation'],
          centrality: 0.75,
        },
      ];

      mockNeo4jService.getKeywordClusters.mockResolvedValue(mockClusters);

      const result = await service.getSemanticClusters(projectId);

      expect(mockNeo4jService.getKeywordClusters).toHaveBeenCalledWith(projectId, 0.5);
      expect(result).toHaveLength(2);
      expect(result[0].cluster).toHaveLength(3);
      expect(result[0].topKeyword).toBe('SEO optimization');
      expect(result[0].centrality).toBe(0.85);
    });

    it('should use custom minWeight threshold', async () => {
      mockNeo4jService.getKeywordClusters.mockResolvedValue([]);

      await service.getSemanticClusters(projectId, 0.7);

      expect(mockNeo4jService.getKeywordClusters).toHaveBeenCalledWith(projectId, 0.7);
    });

    it('should handle empty clusters', async () => {
      mockNeo4jService.getKeywordClusters.mockResolvedValue([]);

      const result = await service.getSemanticClusters(projectId);

      expect(result).toEqual([]);
    });

    it('should handle clusters with empty arrays', async () => {
      mockNeo4jService.getKeywordClusters.mockResolvedValue([
        { cluster: [], centrality: 0.5 },
      ]);

      const result = await service.getSemanticClusters(projectId);

      expect(result[0].topKeyword).toBe('');
    });
  });

  describe('findSimilarKeywords', () => {
    const keyword = 'SEO optimization';
    const projectId = 'project-123';

    it('should return similar keywords from Neo4j graph when available', async () => {
      const graphSimilar = [
        { keyword: 'search engine optimization', similarity: 0.95, category: 'seo' },
        { keyword: 'SEO best practices', similarity: 0.85, category: 'seo' },
      ];

      mockNeo4jService.findSimilarKeywords.mockResolvedValue(graphSimilar);

      const result = await service.findSimilarKeywords(keyword, projectId);

      expect(mockNeo4jService.findSimilarKeywords).toHaveBeenCalledWith(keyword, 10);
      expect(result).toEqual(graphSimilar);
      expect(mockSeiXService.batchSimilarity).not.toHaveBeenCalled();
    });

    it('should fall back to SEI-X batch similarity when no graph data', async () => {
      mockNeo4jService.findSimilarKeywords.mockResolvedValue([]);

      const existingKeywords = [
        { keyword: 'search engine optimization', id: '1' },
        { keyword: 'content marketing', id: '2' },
        { keyword: 'link building', id: '3' },
      ];

      mockKeywordRepository.find.mockResolvedValue(existingKeywords as Keyword[]);

      const similarities = [
        { text: 'search engine optimization', score: 0.95 },
        { text: 'link building', score: 0.7 },
      ];

      mockSeiXService.batchSimilarity.mockResolvedValue(similarities);

      const result = await service.findSimilarKeywords(keyword, projectId);

      expect(mockKeywordRepository.find).toHaveBeenCalledWith({
        where: { projectId },
        select: ['keyword'],
        take: 100,
      });

      expect(mockSeiXService.batchSimilarity).toHaveBeenCalledWith({
        query: keyword,
        candidates: ['search engine optimization', 'content marketing', 'link building'],
        threshold: 0.5,
        maxResults: 10,
      });

      expect(result).toHaveLength(2);
      expect(result[0].keyword).toBe('search engine optimization');
      expect(result[0].similarity).toBe(0.95);
    });

    it('should return empty array when no project keywords exist', async () => {
      mockNeo4jService.findSimilarKeywords.mockResolvedValue([]);
      mockKeywordRepository.find.mockResolvedValue([]);

      const result = await service.findSimilarKeywords(keyword, projectId);

      expect(result).toEqual([]);
    });

    it('should work without projectId (no fallback to SEI-X)', async () => {
      mockNeo4jService.findSimilarKeywords.mockResolvedValue([]);

      const result = await service.findSimilarKeywords(keyword);

      expect(result).toEqual([]);
      expect(mockKeywordRepository.find).not.toHaveBeenCalled();
    });

    it('should use custom limit parameter', async () => {
      mockNeo4jService.findSimilarKeywords.mockResolvedValue([]);
      mockKeywordRepository.find.mockResolvedValue([]);

      await service.findSimilarKeywords(keyword, projectId, 25);

      expect(mockNeo4jService.findSimilarKeywords).toHaveBeenCalledWith(keyword, 25);
    });
  });

  describe('getKeywordGraph', () => {
    const projectId = 'project-123';

    it('should return keyword graph with enhanced node sizes', async () => {
      const mockGraph = {
        nodes: [
          { id: '1', label: 'SEO', confidence: 0.9, category: 'seo' },
          { id: '2', label: 'content', confidence: 0.6, category: 'content' },
          { id: '3', label: 'marketing', confidence: 0.3, category: 'marketing' },
        ],
        edges: [
          { source: '1', target: '2', weight: 0.8, type: 'related' },
          { source: '2', target: '3', weight: 0.7, type: 'related' },
        ],
      };

      mockNeo4jService.getKeywordGraph.mockResolvedValue(mockGraph);

      const result = await service.getKeywordGraph(projectId);

      expect(mockNeo4jService.getKeywordGraph).toHaveBeenCalledWith(projectId, 50);
      expect(result.nodes).toHaveLength(3);
      expect(result.nodes[0].size).toBe(45); // 0.9 * 50
      expect(result.nodes[1].size).toBe(30); // 0.6 * 50
      expect(result.nodes[2].size).toBe(15); // 0.3 * 50, but capped at min 10
      expect(result.edges).toEqual(mockGraph.edges);
    });

    it('should enforce minimum node size of 10', async () => {
      const mockGraph = {
        nodes: [
          { id: '1', label: 'test', confidence: 0.05, category: 'test' }, // Would be 2.5
        ],
        edges: [],
      };

      mockNeo4jService.getKeywordGraph.mockResolvedValue(mockGraph);

      const result = await service.getKeywordGraph(projectId);

      expect(result.nodes[0].size).toBe(10); // Minimum size
    });

    it('should use custom maxNodes parameter', async () => {
      mockNeo4jService.getKeywordGraph.mockResolvedValue({ nodes: [], edges: [] });

      await service.getKeywordGraph(projectId, 100);

      expect(mockNeo4jService.getKeywordGraph).toHaveBeenCalledWith(projectId, 100);
    });

    it('should handle empty graphs', async () => {
      mockNeo4jService.getKeywordGraph.mockResolvedValue({ nodes: [], edges: [] });

      const result = await service.getKeywordGraph(projectId);

      expect(result.nodes).toEqual([]);
      expect(result.edges).toEqual([]);
    });
  });

  describe('calculateKeywordSimilarity', () => {
    it('should calculate similarity between two keywords', async () => {
      const keyword1 = 'SEO optimization';
      const keyword2 = 'search engine optimization';

      mockSeiXService.calculateSimilarity.mockResolvedValue({ score: 0.95 });

      const result = await service.calculateKeywordSimilarity(keyword1, keyword2);

      expect(mockSeiXService.calculateSimilarity).toHaveBeenCalledWith({
        text1: keyword1,
        text2: keyword2,
      });
      expect(result).toBe(0.95);
    });

    it('should handle low similarity scores', async () => {
      mockSeiXService.calculateSimilarity.mockResolvedValue({ score: 0.1 });

      const result = await service.calculateKeywordSimilarity('SEO', 'cooking recipes');

      expect(result).toBe(0.1);
    });
  });

  describe('groupKeywordsBySemantic', () => {
    const projectId = 'project-123';

    it('should group keywords by semantic similarity', async () => {
      const keywords = [
        { id: '1', keyword: 'SEO optimization', projectId },
        { id: '2', keyword: 'search engine optimization', projectId },
        { id: '3', keyword: 'content marketing', projectId },
        { id: '4', keyword: 'content strategy', projectId },
      ];

      mockKeywordRepository.find.mockResolvedValue(keywords as Keyword[]);

      // Mock high similarity for SEO-related keywords
      mockSeiXService.calculateSimilarity
        .mockResolvedValueOnce({ score: 0.95 }) // SEO optimization vs SEO optimization (same)
        .mockResolvedValueOnce({ score: 0.85 }) // search engine optimization vs SEO optimization
        .mockResolvedValueOnce({ score: 0.3 })  // content marketing vs SEO optimization
        .mockResolvedValueOnce({ score: 0.9 })  // content strategy vs content marketing
        .mockResolvedValueOnce({ score: 0.4 }); // content strategy vs SEO optimization

      const result = await service.groupKeywordsBySemantic(projectId, 0.7);

      expect(mockKeywordRepository.find).toHaveBeenCalledWith({
        where: { projectId },
        select: ['keyword', 'id'],
        take: 200,
      });

      expect(result.length).toBeGreaterThan(0);
      // Should have at least 2 groups: SEO-related and content-related
      expect(result.some(g => g.keywords.includes('SEO optimization'))).toBe(true);
    });

    it('should return empty array when no keywords exist', async () => {
      mockKeywordRepository.find.mockResolvedValue([]);

      const result = await service.groupKeywordsBySemantic(projectId);

      expect(result).toEqual([]);
    });

    it('should use custom threshold', async () => {
      const keywords = [
        { id: '1', keyword: 'test1', projectId },
        { id: '2', keyword: 'test2', projectId },
      ];

      mockKeywordRepository.find.mockResolvedValue(keywords as Keyword[]);
      mockSeiXService.calculateSimilarity.mockResolvedValue({ score: 0.5 });

      await service.groupKeywordsBySemantic(projectId, 0.9);

      // With high threshold, each keyword should be its own group
      const result = await service.groupKeywordsBySemantic(projectId, 0.9);
      expect(mockKeywordRepository.find).toHaveBeenCalled();
    });

    it('should handle single keyword', async () => {
      const keywords = [{ id: '1', keyword: 'single keyword', projectId }];

      mockKeywordRepository.find.mockResolvedValue(keywords as Keyword[]);

      const result = await service.groupKeywordsBySemantic(projectId);

      expect(result).toHaveLength(1);
      expect(result[0].keywords).toEqual(['single keyword']);
      expect(result[0].avgConfidence).toBe(1.0);
    });
  });

  describe('syncKeywordsToGraph', () => {
    const projectId = 'project-123';

    it('should sync keywords to Neo4j graph database', async () => {
      const keywords = [
        {
          id: '1',
          keyword: 'SEO optimization',
          projectId,
          searchVolume: 1000,
          difficulty: 45,
        },
        {
          id: '2',
          keyword: 'content marketing',
          projectId,
          searchVolume: 800,
          difficulty: 50,
        },
      ];

      mockKeywordRepository.find.mockResolvedValue(keywords as Keyword[]);
      mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

      const result = await service.syncKeywordsToGraph(projectId);

      expect(mockKeywordRepository.find).toHaveBeenCalledWith({
        where: { projectId },
        take: 1000,
      });

      expect(mockNeo4jService.storeKeywordWithRelationships).toHaveBeenCalledTimes(2);
      expect(result.synced).toBe(2);
    });

    it('should handle empty keyword list', async () => {
      mockKeywordRepository.find.mockResolvedValue([]);

      const result = await service.syncKeywordsToGraph(projectId);

      expect(result.synced).toBe(0);
      expect(mockNeo4jService.storeKeywordWithRelationships).not.toHaveBeenCalled();
    });

    it('should limit to 1000 keywords', async () => {
      mockKeywordRepository.find.mockResolvedValue([]);

      await service.syncKeywordsToGraph(projectId);

      expect(mockKeywordRepository.find).toHaveBeenCalledWith(
        expect.objectContaining({ take: 1000 }),
      );
    });
  });

  describe('Search Intent Classification', () => {
    it('should classify transactional intent correctly', async () => {
      const transactionalKeywords = [
        'buy SEO tools',
        'SEO software price',
        'purchase backlink package',
        'order SEO audit',
        'shop for SEO services',
      ];

      for (const kw of transactionalKeywords) {
        mockSeiXService.extractKeywords.mockResolvedValue({
          keywords: [{ keyword: kw, confidence: 0.9, category: 'product' }],
          relationships: [],
          metadata: {},
        });
        mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

        const result = await service.analyzeContent('project-123', kw);

        expect(result.keywords[0].searchIntent).toBe('transactional');
      }
    });

    it('should classify commercial intent correctly', async () => {
      const commercialKeywords = [
        'best SEO tools',
        'top SEO software',
        'SEO tool review',
        'compare SEO platforms',
        'Semrush vs Ahrefs',
      ];

      for (const kw of commercialKeywords) {
        mockSeiXService.extractKeywords.mockResolvedValue({
          keywords: [{ keyword: kw, confidence: 0.9, category: 'comparison' }],
          relationships: [],
          metadata: {},
        });
        mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

        const result = await service.analyzeContent('project-123', kw);

        expect(result.keywords[0].searchIntent).toBe('commercial');
      }
    });

    it('should classify navigational intent correctly', async () => {
      const navigationalKeywords = [
        'Semrush login',
        'Google Analytics website',
        'Ahrefs official site',
      ];

      for (const kw of navigationalKeywords) {
        mockSeiXService.extractKeywords.mockResolvedValue({
          keywords: [{ keyword: kw, confidence: 0.9, category: 'brand' }],
          relationships: [],
          metadata: {},
        });
        mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

        const result = await service.analyzeContent('project-123', kw);

        expect(result.keywords[0].searchIntent).toBe('navigational');
      }
    });

    it('should default to informational intent', async () => {
      mockSeiXService.extractKeywords.mockResolvedValue({
        keywords: [
          { keyword: 'what is SEO', confidence: 0.9, category: 'informational' },
        ],
        relationships: [],
        metadata: {},
      });
      mockNeo4jService.storeKeywordWithRelationships.mockResolvedValue(undefined);

      const result = await service.analyzeContent('project-123', 'what is SEO');

      expect(result.keywords[0].searchIntent).toBe('informational');
    });
  });

  describe('Error Handling', () => {
    it('should handle SEI-X service errors gracefully', async () => {
      mockSeiXService.extractKeywords.mockRejectedValue(
        new Error('SEI-X service unavailable'),
      );

      await expect(
        service.analyzeContent('project-123', 'test content'),
      ).rejects.toThrow('SEI-X service unavailable');
    });

    it('should handle Neo4j errors gracefully', async () => {
      mockNeo4jService.getKeywordClusters.mockRejectedValue(
        new Error('Neo4j connection failed'),
      );

      await expect(service.getSemanticClusters('project-123')).rejects.toThrow(
        'Neo4j connection failed',
      );
    });

    it('should handle repository errors gracefully', async () => {
      mockKeywordRepository.find.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        service.groupKeywordsBySemantic('project-123'),
      ).rejects.toThrow('Database connection failed');
    });
  });
});
