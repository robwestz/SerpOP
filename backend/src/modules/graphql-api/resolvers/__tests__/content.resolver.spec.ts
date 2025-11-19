import { Test, TestingModule } from '@nestjs/testing';
import { ContentResolver } from '../content.resolver';
import { ContentQualityService } from '../../../content-analysis/content-quality.service';
import { ContentGapAnalyzerService } from '../../../content-gap-analysis/content-gap-analyzer.service';
import { GapType, GapPriority } from '../../../content-gap-analysis/entities/content-gap.entity';

describe('ContentResolver', () => {
  let resolver: ContentResolver;
  let contentQualityService: jest.Mocked<ContentQualityService>;
  let gapAnalyzer: jest.Mocked<ContentGapAnalyzerService>;

  const mockContentAnalysis = {
    score: {
      overall: 85,
      readability: 80,
      seoOptimization: 90,
      structure: 85,
      uniqueness: 75,
      semanticRelevance: 88,
      engagement: 82,
      technicalSEO: 90,
    },
    readability: {
      fleschReadingEase: 65,
      fleschKincaidGrade: 8.5,
      smogIndex: 9.2,
      colemanLiauIndex: 9.0,
      automatedReadabilityIndex: 8.8,
      gunningFog: 9.5,
      averageGradeLevel: 9.0,
      readabilityLevel: 'medium' as const,
    },
    tfIdf: {
      topKeywords: [],
      keywordDensity: new Map(),
      overOptimization: false,
      warnings: [],
    },
    structure: {
      wordCount: 2000,
      sentenceCount: 100,
      paragraphCount: 20,
      headings: { h1: 1, h2: 5, h3: 10, h4: 0, h5: 0, h6: 0 },
      images: 5,
      links: { internal: 10, external: 5, nofollow: 0 },
      lists: { ordered: 2, unordered: 3 },
      codeBlocks: 0,
      tables: 1,
      averageSentenceLength: 20,
      averageParagraphLength: 100,
      structureScore: 85,
    },
    lsi: {
      primaryTopic: 'SEO',
      relatedTerms: [],
      topicCoverage: 85,
      semanticRichness: 88,
      missingTerms: [],
    },
    seo: {
      hasH1: true,
      h1Count: 1,
      titleLength: 55,
      metaDescriptionLength: 155,
      urlStructure: 'excellent' as const,
      keywordInTitle: true,
      keywordInH1: true,
      keywordInFirstParagraph: true,
      keywordInUrl: true,
      imageAltTags: 5,
      internalLinks: 10,
      externalLinks: 5,
      contentFreshness: 30,
      mobileOptimized: true,
      pageSpeed: 85,
      score: 90,
      recommendations: ['Add more internal links'],
    },
    recommendations: [
      'Improve readability',
      'Add more images',
      'Optimize meta description',
    ],
  };

  const mockContentGap = {
    id: 'gap-1',
    projectId: 'project-1',
    gapType: GapType.MISSING_TOPIC,
    topic: 'SEO Tools Comparison',
    description: 'Missing content on SEO tools comparison',
    missingKeywords: ['best seo tools', 'seo tools comparison'],
    competitorUrls: [
      {
        url: 'https://competitor.com/seo-tools',
        domain: 'competitor.com',
        wordCount: 2500,
        rank: 3,
      },
    ],
    estimatedSearchVolume: 5000,
    competitorCoverage: 75,
    yourCoverage: 0,
    opportunityScore: 85,
    recommendedWordCount: 2500,
    priority: GapPriority.HIGH,
    addressed: false,
    competitorAnalysis: {
      totalCompetitors: 3,
      averageWordCount: 2400,
      averageRank: 4,
      commonKeywords: ['seo tools', 'best seo'],
      contentAngles: ['comparison', 'review'],
    },
    recommendations: [],
    relatedContentId: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-15'),
  };

  beforeEach(async () => {
    const mockContentQualityService = {
      analyzeContent: jest.fn(),
    };

    const mockGapAnalyzer = {
      getGaps: jest.fn(),
      analyzeGaps: jest.fn(),
      generateContentStrategy: jest.fn(),
      markGapAddressed: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContentResolver,
        {
          provide: ContentQualityService,
          useValue: mockContentQualityService,
        },
        {
          provide: ContentGapAnalyzerService,
          useValue: mockGapAnalyzer,
        },
      ],
    }).compile();

    resolver = module.get<ContentResolver>(ContentResolver);
    contentQualityService = module.get(ContentQualityService);
    gapAnalyzer = module.get(ContentGapAnalyzerService);
  });

  it('should be defined', () => {
    expect(resolver).toBeDefined();
  });

  describe('analyzeContent', () => {
    it('should analyze content and return analysis results', async () => {
      contentQualityService.analyzeContent.mockResolvedValue(mockContentAnalysis);

      const result = await resolver.analyzeContent(
        'project-1',
        'https://example.com/article',
        '<h1>Test Article</h1><p>Content here...</p>',
        'seo tools',
      );

      expect(result).toBeDefined();
      expect(result.overallScore).toBe(85);
      expect(result.readabilityScore).toBe(80);
      expect(result.seoScore).toBe(90);
      expect(result.url).toBe('https://example.com/article');
      expect(contentQualityService.analyzeContent).toHaveBeenCalledWith({
        content: '<h1>Test Article</h1><p>Content here...</p>',
        url: 'https://example.com/article',
        targetKeyword: 'seo tools',
      });
    });

    it('should handle errors gracefully', async () => {
      contentQualityService.analyzeContent.mockRejectedValue(
        new Error('Analysis failed'),
      );

      await expect(
        resolver.analyzeContent(
          'project-1',
          'https://example.com/article',
          'content',
        ),
      ).rejects.toThrow('Failed to analyze content');
    });
  });

  describe('getContentGaps', () => {
    it('should return content gaps', async () => {
      gapAnalyzer.getGaps.mockResolvedValue([mockContentGap]);

      const result = await resolver.getContentGaps('project-1', 70);

      expect(result).toHaveLength(1);
      expect(result[0].topic).toBe('SEO Tools Comparison');
      expect(result[0].opportunityScore).toBe(85);
      expect(gapAnalyzer.getGaps).toHaveBeenCalledWith('project-1', {
        minOpportunityScore: 70,
      });
    });

    it('should return empty array when no gaps found', async () => {
      gapAnalyzer.getGaps.mockResolvedValue([]);

      const result = await resolver.getContentGaps('project-1');

      expect(result).toEqual([]);
    });
  });

  describe('analyzeContentGaps', () => {
    it('should analyze and return content gaps', async () => {
      const mockGapAnalysisResult = {
        totalGaps: 5,
        criticalGaps: 2,
        highPriorityGaps: 3,
        gaps: [mockContentGap],
        summary: {
          missingTopics: 2,
          thinContent: 1,
          keywordGaps: 1,
          competitorAdvantages: 1,
        },
        topOpportunities: [],
      };

      gapAnalyzer.analyzeGaps.mockResolvedValue(mockGapAnalysisResult);

      const result = await resolver.analyzeContentGaps(
        'project-1',
        ['competitor1.com', 'competitor2.com'],
        ['seo tools', 'content marketing'],
      );

      expect(result).toHaveLength(1);
      expect(result[0].topic).toBe('SEO Tools Comparison');
      expect(gapAnalyzer.analyzeGaps).toHaveBeenCalledWith({
        projectId: 'project-1',
        competitorDomains: ['competitor1.com', 'competitor2.com'],
        targetKeywords: ['seo tools', 'content marketing'],
      });
    });
  });

  describe('getContentStrategy', () => {
    it('should generate and return content strategy', async () => {
      const mockStrategies = [
        {
          strategy: 'Fill Critical Content Gaps',
          rationale: 'You have 5 critical gaps',
          priority: GapPriority.CRITICAL,
          estimatedImpact: {
            traffic: 10000,
            rankings: 5,
            conversions: 200,
          },
          actionItems: [
            {
              task: 'Create content for "SEO Tools Comparison"',
              effort: 'high' as const,
              timeline: '2-3 weeks',
            },
          ],
          contentTypes: ['guide', 'comparison'],
          targetKeywords: ['seo tools', 'best seo tools'],
        },
      ];

      gapAnalyzer.generateContentStrategy.mockResolvedValue(mockStrategies);

      const result = await resolver.getContentStrategy('project-1', [
        'competitor.com',
      ]);

      expect(result).toHaveLength(1);
      expect(result[0].strategy).toBe('Fill Critical Content Gaps');
      expect(result[0].estimatedImpact.traffic).toBe(10000);
      expect(gapAnalyzer.generateContentStrategy).toHaveBeenCalledWith(
        'project-1',
        ['competitor.com'],
      );
    });
  });

  describe('markGapAddressed', () => {
    it('should mark gap as addressed', async () => {
      const addressedGap = { ...mockContentGap, addressed: true };
      gapAnalyzer.markGapAddressed.mockResolvedValue(addressedGap);

      const result = await resolver.markGapAddressed('gap-1', 'content-1');

      expect(result.addressed).toBe(true);
      expect(result.id).toBe('gap-1');
      expect(gapAnalyzer.markGapAddressed).toHaveBeenCalledWith(
        'gap-1',
        'content-1',
      );
    });

    it('should mark gap as addressed without content ID', async () => {
      const addressedGap = { ...mockContentGap, addressed: true };
      gapAnalyzer.markGapAddressed.mockResolvedValue(addressedGap);

      const result = await resolver.markGapAddressed('gap-1');

      expect(result.addressed).toBe(true);
      expect(gapAnalyzer.markGapAddressed).toHaveBeenCalledWith('gap-1', undefined);
    });

    it('should handle errors when marking gap as addressed', async () => {
      gapAnalyzer.markGapAddressed.mockRejectedValue(
        new Error('Gap not found'),
      );

      await expect(resolver.markGapAddressed('invalid-id')).rejects.toThrow(
        'Failed to mark gap as addressed',
      );
    });
  });
});
