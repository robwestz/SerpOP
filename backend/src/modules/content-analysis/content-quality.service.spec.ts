import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ContentQualityService } from './content-quality.service';
import { ContentAnalysis } from './entities/content-analysis.entity';

describe('ContentQualityService', () => {
  let service: ContentQualityService;
  let repository: Repository<ContentAnalysis>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContentQualityService,
        {
          provide: getRepositoryToken(ContentAnalysis),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<ContentQualityService>(ContentQualityService);
    repository = module.get<Repository<ContentAnalysis>>(
      getRepositoryToken(ContentAnalysis),
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('analyzeContent', () => {
    it('should analyze content and return comprehensive results', async () => {
      const content = `
        Search engine optimization (SEO) is essential for digital marketing.
        SEO helps improve website visibility in search results.
        Good SEO practices include keyword research, content optimization, and link building.
        Implementing proper SEO strategies can significantly increase organic traffic.
      `;

      const result = await service.analyzeContent({
        content,
        title: 'Complete Guide to SEO',
        metaDescription: 'Learn everything about search engine optimization',
        url: '/seo-guide',
        targetKeyword: 'SEO',
      });

      // Check structure
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('readability');
      expect(result).toHaveProperty('tfIdf');
      expect(result).toHaveProperty('structure');
      expect(result).toHaveProperty('lsi');
      expect(result).toHaveProperty('seo');
      expect(result).toHaveProperty('recommendations');

      // Check score components
      expect(result.score).toHaveProperty('overall');
      expect(result.score).toHaveProperty('readability');
      expect(result.score).toHaveProperty('seoOptimization');
      expect(result.score).toHaveProperty('structure');
      expect(result.score).toHaveProperty('uniqueness');
      expect(result.score).toHaveProperty('semanticRelevance');
      expect(result.score).toHaveProperty('engagement');
      expect(result.score).toHaveProperty('technicalSEO');

      // Scores should be 0-100
      expect(result.score.overall).toBeGreaterThanOrEqual(0);
      expect(result.score.overall).toBeLessThanOrEqual(100);
    });

    it('should handle content with HTML', async () => {
      const html = `
        <h1>SEO Guide</h1>
        <p>This is a comprehensive guide to search engine optimization.</p>
        <h2>Keyword Research</h2>
        <p>Keyword research is the foundation of SEO.</p>
        <img src="image.jpg" alt="SEO diagram">
        <a href="/related">Related article</a>
      `;

      const result = await service.analyzeContent({
        content: html,
        html,
        targetKeyword: 'SEO',
      });

      expect(result.structure.headings.h1).toBeGreaterThan(0);
      expect(result.structure.headings.h2).toBeGreaterThan(0);
      expect(result.structure.images).toBeGreaterThan(0);
      expect(result.structure.links.internal).toBeGreaterThan(0);
    });
  });

  describe('analyzeReadability', () => {
    it('should calculate readability metrics', async () => {
      const content = `
        This is a simple sentence.
        Here is another sentence that is a bit longer.
        Complex words like optimization and implementation increase difficulty.
      `;

      const result = await service.analyzeReadability(content);

      expect(result).toHaveProperty('fleschReadingEase');
      expect(result).toHaveProperty('fleschKincaidGrade');
      expect(result).toHaveProperty('smogIndex');
      expect(result).toHaveProperty('colemanLiauIndex');
      expect(result).toHaveProperty('automatedReadabilityIndex');
      expect(result).toHaveProperty('gunningFog');
      expect(result).toHaveProperty('averageGradeLevel');
      expect(result).toHaveProperty('readabilityLevel');

      // Flesch Reading Ease should be 0-100
      expect(result.fleschReadingEase).toBeGreaterThanOrEqual(0);
      expect(result.fleschReadingEase).toBeLessThanOrEqual(100);

      // Readability level should be valid
      expect(['very_easy', 'easy', 'medium', 'difficult', 'very_difficult']).toContain(
        result.readabilityLevel,
      );
    });

    it('should categorize very easy content correctly', async () => {
      const content = 'The cat sat. The dog ran. It was fun.';
      const result = await service.analyzeReadability(content);

      expect(result.averageGradeLevel).toBeLessThanOrEqual(6);
      expect(result.readabilityLevel).toBe('very_easy');
    });

    it('should categorize difficult content correctly', async () => {
      const content = `
        The implementation of sophisticated algorithmic methodologies
        necessitates comprehensive understanding of computational complexity
        and optimization techniques within distributed systems architecture.
      `;
      const result = await service.analyzeReadability(content);

      expect(result.averageGradeLevel).toBeGreaterThan(12);
      expect(['difficult', 'very_difficult']).toContain(result.readabilityLevel);
    });
  });

  describe('analyzeTfIdf', () => {
    it('should calculate TF-IDF scores', async () => {
      const content = `
        SEO is important. SEO helps with rankings.
        Good SEO practices improve visibility.
        Keyword research is key for SEO success.
      `;

      const result = await service.analyzeTfIdf(content, 'SEO');

      expect(result).toHaveProperty('topKeywords');
      expect(result).toHaveProperty('keywordDensity');
      expect(result).toHaveProperty('overOptimization');
      expect(result).toHaveProperty('warnings');

      expect(Array.isArray(result.topKeywords)).toBe(true);
      expect(result.topKeywords.length).toBeGreaterThan(0);

      // Each keyword should have required fields
      result.topKeywords.forEach((kw) => {
        expect(kw).toHaveProperty('term');
        expect(kw).toHaveProperty('tfIdf');
        expect(kw).toHaveProperty('frequency');
        expect(kw).toHaveProperty('relevance');
      });
    });

    it('should detect keyword stuffing', async () => {
      const content = 'SEO SEO SEO SEO SEO SEO SEO SEO SEO SEO is important'.repeat(10);

      const result = await service.analyzeTfIdf(content, 'SEO');

      expect(result.overOptimization).toBe(true);
      expect(result.warnings.length).toBeGreaterThan(0);
    });

    it('should filter stop words', async () => {
      const content = 'The quick brown fox jumps over the lazy dog';

      const result = await service.analyzeTfIdf(content);

      // Should not include stop words like "the", "over" in top keywords
      const stopWords = result.topKeywords.filter((kw) =>
        ['the', 'over', 'a', 'an'].includes(kw.term),
      );
      expect(stopWords.length).toBe(0);
    });
  });

  describe('analyzeStructure', () => {
    it('should analyze HTML structure', async () => {
      const html = `
        <h1>Main Title</h1>
        <h2>Section 1</h2>
        <p>Paragraph content here.</p>
        <h2>Section 2</h2>
        <h3>Subsection</h3>
        <p>More content.</p>
        <img src="image1.jpg" alt="Image 1">
        <img src="image2.jpg" alt="Image 2">
        <a href="/internal">Internal</a>
        <a href="https://external.com">External</a>
        <ul><li>Item</li></ul>
        <ol><li>Item</li></ol>
        <table><tr><td>Data</td></tr></table>
      `;

      const result = await service.analyzeStructure(html);

      expect(result.headings.h1).toBe(1);
      expect(result.headings.h2).toBe(2);
      expect(result.headings.h3).toBe(1);
      expect(result.images).toBe(2);
      expect(result.links.internal).toBeGreaterThan(0);
      expect(result.links.external).toBeGreaterThan(0);
      expect(result.lists.ordered).toBe(1);
      expect(result.lists.unordered).toBe(1);
      expect(result.tables).toBe(1);
    });

    it('should calculate average sentence and paragraph lengths', async () => {
      const html = `
        <p>First sentence. Second sentence.</p>
        <p>Third sentence is here. Fourth sentence follows.</p>
      `;

      const result = await service.analyzeStructure(html);

      expect(result.averageSentenceLength).toBeGreaterThan(0);
      expect(result.averageParagraphLength).toBeGreaterThan(0);
    });

    it('should calculate structure score', async () => {
      const html = `
        <h1>Title</h1>
        <h2>Section</h2>
        <h2>Another Section</h2>
        <p>${'Word '.repeat(500)}</p>
        <img src="img.jpg" alt="Image">
        <a href="/link">Link</a>
      `;

      const result = await service.analyzeStructure(html);

      expect(result.structureScore).toBeGreaterThanOrEqual(0);
      expect(result.structureScore).toBeLessThanOrEqual(100);
    });
  });

  describe('analyzeLsiKeywords', () => {
    it('should extract LSI keywords', async () => {
      const content = `
        SEO optimization is crucial for website visibility.
        Content marketing and SEO strategy work together.
        Keyword research helps with SEO planning.
      `;

      const result = await service.analyzeLsiKeywords(content, 'SEO');

      expect(result).toHaveProperty('primaryTopic');
      expect(result).toHaveProperty('relatedTerms');
      expect(result).toHaveProperty('topicCoverage');
      expect(result).toHaveProperty('semanticRichness');
      expect(result).toHaveProperty('missingTerms');

      expect(Array.isArray(result.relatedTerms)).toBe(true);
      expect(result.topicCoverage).toBeGreaterThanOrEqual(0);
      expect(result.topicCoverage).toBeLessThanOrEqual(100);
      expect(result.semanticRichness).toBeGreaterThanOrEqual(0);
      expect(result.semanticRichness).toBeLessThanOrEqual(100);
    });

    it('should extract bigrams and trigrams', async () => {
      const content = 'search engine optimization and content marketing strategy';

      const result = await service.analyzeLsiKeywords(content);

      // Should find phrases like "search engine", "engine optimization", etc.
      expect(result.relatedTerms.length).toBeGreaterThan(0);
    });
  });

  describe('analyzeSeoChecks', () => {
    it('should perform SEO checks', async () => {
      const params = {
        content: 'SEO is important. This is an article about SEO optimization.',
        title: 'SEO Guide - Complete SEO Tutorial',
        metaDescription: 'Learn everything you need to know about search engine optimization in this comprehensive SEO guide for beginners and experts alike.',
        url: '/seo-guide',
        targetKeyword: 'SEO',
        html: '<h1>SEO Guide</h1><p>SEO is important for your website.</p>',
      };

      const result = await service.analyzeSeoChecks(params);

      expect(result).toHaveProperty('hasH1');
      expect(result).toHaveProperty('h1Count');
      expect(result).toHaveProperty('titleLength');
      expect(result).toHaveProperty('metaDescriptionLength');
      expect(result).toHaveProperty('urlStructure');
      expect(result).toHaveProperty('keywordInTitle');
      expect(result).toHaveProperty('keywordInH1');
      expect(result).toHaveProperty('keywordInFirstParagraph');
      expect(result).toHaveProperty('score');
      expect(result).toHaveProperty('recommendations');

      expect(result.hasH1).toBe(true);
      expect(result.keywordInTitle).toBe(true);
      expect(result.keywordInH1).toBe(true);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should detect missing H1', async () => {
      const params = {
        content: 'Content without H1',
        html: '<p>Content without H1</p>',
      };

      const result = await service.analyzeSeoChecks(params);

      expect(result.hasH1).toBe(false);
      expect(result.recommendations).toContain('Add an H1 heading to your content');
    });

    it('should detect multiple H1s', async () => {
      const params = {
        content: 'Content',
        html: '<h1>First</h1><h1>Second</h1>',
      };

      const result = await service.analyzeSeoChecks(params);

      expect(result.h1Count).toBe(2);
      expect(result.recommendations).toContain('Use only one H1 heading per page');
    });

    it('should validate title length', async () => {
      const params = {
        content: 'Test',
        title: 'Short',
      };

      const result = await service.analyzeSeoChecks(params);

      expect(result.recommendations).toContain(
        'Title tag is too short. Aim for 50-60 characters',
      );
    });

    it('should validate URL structure', async () => {
      const goodUrl = '/seo/guide';
      const poorUrl = '/very/long/url/path/with/many/segments?param=1&other=2';

      const result1 = await service.analyzeSeoChecks({
        content: 'Test',
        url: goodUrl,
      });
      expect(result1.urlStructure).toBe('excellent');

      const result2 = await service.analyzeSeoChecks({
        content: 'Test',
        url: poorUrl,
      });
      expect(result2.urlStructure).toBe('poor');
    });
  });

  describe('recommendations generation', () => {
    it('should generate recommendations for low-quality content', async () => {
      const content = 'Short content.';
      const html = '<p>Short content.</p>';

      const result = await service.analyzeContent({
        content,
        html,
        targetKeyword: 'SEO',
      });

      expect(result.recommendations.length).toBeGreaterThan(0);

      // Should recommend expanding content
      expect(
        result.recommendations.some((r) => r.includes('Increase content length')),
      ).toBe(true);
    });

    it('should recommend adding headings', async () => {
      const content = 'Content without proper structure. '.repeat(100);
      const html = `<p>${content}</p>`;

      const result = await service.analyzeContent({
        content,
        html,
      });

      expect(
        result.recommendations.some((r) => r.includes('H2 headings')),
      ).toBe(true);
    });

    it('should recommend adding images', async () => {
      const content = 'Content without images. '.repeat(50);
      const html = `<p>${content}</p>`;

      const result = await service.analyzeContent({
        content,
        html,
      });

      expect(
        result.recommendations.some((r) => r.includes('images')),
      ).toBe(true);
    });
  });

  describe('overall score calculation', () => {
    it('should calculate weighted overall score', async () => {
      const content = `
        Search engine optimization is a comprehensive digital marketing strategy.
        SEO involves multiple techniques including keyword research, content optimization,
        and link building to improve website visibility in search engine results pages.
      `.repeat(10);

      const html = `
        <h1>SEO Guide</h1>
        <h2>Introduction</h2>
        <p>${content}</p>
        <h2>Keyword Research</h2>
        <p>${content}</p>
        <img src="img.jpg" alt="SEO Diagram">
        <a href="/related">Related Article</a>
      `;

      const result = await service.analyzeContent({
        content,
        html,
        title: 'Complete Guide to Search Engine Optimization',
        metaDescription: 'Learn SEO best practices, keyword research, on-page optimization, and link building strategies to improve your website rankings.',
        url: '/seo-guide',
        targetKeyword: 'SEO',
      });

      // Overall score should be weighted combination
      expect(result.score.overall).toBeGreaterThanOrEqual(0);
      expect(result.score.overall).toBeLessThanOrEqual(100);

      // Should be different from individual scores
      expect(result.score.overall).not.toBe(result.score.readability);
      expect(result.score.overall).not.toBe(result.score.seoOptimization);
    });
  });
});
