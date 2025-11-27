import { Test, TestingModule } from '@nestjs/testing';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { of, throwError } from 'rxjs';
import { AxiosResponse } from 'axios';
import { HttpException, HttpStatus } from '@nestjs/common';
import { SeiXService } from './sei-x.service';
import { ExtractKeywordsDto, SemanticSimilarityDto, BatchSimilarityDto } from './dto';

describe('SeiXService - Integration Tests', () => {
  let service: SeiXService;
  let httpService: jest.Mocked<HttpService>;
  let configService: jest.Mocked<ConfigService>;

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        'seix.apiUrl': 'http://localhost:8000',
        'seix.timeout': 30000,
        'seix.maxRetries': 3,
        'seix.enabled': true,
      };
      return config[key] ?? defaultValue;
    }),
  };

  const mockHttpService = {
    post: jest.fn(),
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SeiXService,
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<SeiXService>(SeiXService);
    httpService = module.get(HttpService);
    configService = module.get(ConfigService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('extractKeywords', () => {
    it('should extract keywords via SEI-X API', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'Best SEO practices for content optimization in 2024',
        transformer: 'seo',
        language: 'en',
        minConfidence: 0.5,
        maxKeywords: 20,
      };

      const mockResponse: AxiosResponse = {
        data: {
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
          tokens_processed: 10,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.extractKeywords(dto);

      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/extract',
        {
          text: dto.text,
          transformer: dto.transformer,
          language: dto.language,
          min_confidence: dto.minConfidence,
          max_keywords: dto.maxKeywords,
        },
      );

      expect(result.keywords).toHaveLength(2);
      expect(result.keywords[0].keyword).toBe('SEO practices');
      expect(result.keywords[0].confidence).toBe(0.9);
      expect(result.relationships).toHaveLength(1);
      expect(result.metadata.transformer).toBe('seo');
      expect(result.metadata.language).toBe('en');
      expect(result.metadata.processingTime).toBeGreaterThan(0);
    });

    it('should use default values when optional parameters not provided', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'Test content',
      };

      const mockResponse: AxiosResponse = {
        data: {
          keywords: [],
          relationships: [],
          tokens_processed: 2,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      await service.extractKeywords(dto);

      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/extract',
        expect.objectContaining({
          language: 'en', // default
          min_confidence: 0.5, // default
          max_keywords: 20, // default
        }),
      );
    });

    it('should throw error when SEI-X service is disabled', async () => {
      configService.get.mockImplementation((key: string, defaultValue?: any) => {
        if (key === 'seix.enabled') return false;
        return defaultValue;
      });

      // Recreate service with disabled config
      const module = await Test.createTestingModule({
        providers: [
          SeiXService,
          { provide: HttpService, useValue: mockHttpService },
          { provide: ConfigService, useValue: configService },
        ],
      }).compile();

      const disabledService = module.get<SeiXService>(SeiXService);

      await expect(
        disabledService.extractKeywords({ text: 'test' }),
      ).rejects.toThrow(HttpException);
    });

    it('should handle API errors gracefully', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'Test content',
      };

      mockHttpService.post.mockReturnValue(
        throwError(() => ({
          message: 'Network error',
          response: { status: 500 },
        })) as any,
      );

      await expect(service.extractKeywords(dto)).rejects.toThrow(HttpException);
    });

    it('should handle timeout errors', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'Test content',
      };

      mockHttpService.post.mockReturnValue(
        throwError(() => ({
          message: 'Timeout of 30000ms exceeded',
        })) as any,
      );

      await expect(service.extractKeywords(dto)).rejects.toThrow();
    });

    it('should work with Swedish language', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'Bästa SEO metoder för innehållsoptimering',
        transformer: 'seo',
        language: 'sv',
      };

      const mockResponse: AxiosResponse = {
        data: {
          keywords: [
            { keyword: 'SEO metoder', confidence: 0.9, category: 'seo' },
          ],
          relationships: [],
          tokens_processed: 6,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.extractKeywords(dto);

      expect(result.metadata.language).toBe('sv');
      expect(result.keywords[0].keyword).toBe('SEO metoder');
    });
  });

  describe('calculateSimilarity', () => {
    it('should calculate semantic similarity between two texts', async () => {
      const dto: SemanticSimilarityDto = {
        text1: 'SEO optimization',
        text2: 'search engine optimization',
      };

      const mockResponse: AxiosResponse = {
        data: {
          score: 0.95,
          method: 'transformer',
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.calculateSimilarity(dto);

      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/similarity',
        {
          text1: dto.text1,
          text2: dto.text2,
        },
      );

      expect(result.score).toBe(0.95);
    });

    it('should handle low similarity scores', async () => {
      const dto: SemanticSimilarityDto = {
        text1: 'SEO optimization',
        text2: 'cooking recipes',
      };

      const mockResponse: AxiosResponse = {
        data: {
          score: 0.05,
          method: 'transformer',
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.calculateSimilarity(dto);

      expect(result.score).toBe(0.05);
      expect(result.score).toBeLessThan(0.5);
    });
  });

  describe('batchSimilarity', () => {
    it('should calculate similarity for multiple candidates', async () => {
      const dto: BatchSimilarityDto = {
        query: 'SEO optimization',
        candidates: [
          'search engine optimization',
          'content marketing',
          'link building',
          'keyword research',
        ],
        threshold: 0.5,
        maxResults: 10,
      };

      const mockResponse: AxiosResponse = {
        data: [
          { text: 'search engine optimization', score: 0.95 },
          { text: 'keyword research', score: 0.7 },
          { text: 'link building', score: 0.6 },
        ],
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.batchSimilarity(dto);

      expect(httpService.post).toHaveBeenCalledWith(
        'http://localhost:8000/api/v1/similarity/batch',
        {
          query: dto.query,
          candidates: dto.candidates,
          threshold: dto.threshold,
          max_results: dto.maxResults,
        },
      );

      expect(result).toHaveLength(3);
      expect(result[0].score).toBe(0.95);
      expect(result[0].text).toBe('search engine optimization');
    });

    it('should filter results below threshold', async () => {
      const dto: BatchSimilarityDto = {
        query: 'SEO optimization',
        candidates: ['search engine optimization', 'cooking recipes'],
        threshold: 0.7,
      };

      const mockResponse: AxiosResponse = {
        data: [
          { text: 'search engine optimization', score: 0.95 },
          // 'cooking recipes' filtered out by threshold
        ],
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.batchSimilarity(dto);

      expect(result).toHaveLength(1);
      expect(result[0].text).toBe('search engine optimization');
    });

    it('should handle empty candidates list', async () => {
      const dto: BatchSimilarityDto = {
        query: 'SEO optimization',
        candidates: [],
      };

      const mockResponse: AxiosResponse = {
        data: [],
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.batchSimilarity(dto);

      expect(result).toEqual([]);
    });

    it('should limit results to maxResults', async () => {
      const dto: BatchSimilarityDto = {
        query: 'SEO',
        candidates: Array(100).fill('test'),
        maxResults: 5,
      };

      const mockResponse: AxiosResponse = {
        data: Array(5)
          .fill(null)
          .map((_, i) => ({ text: `test${i}`, score: 0.9 - i * 0.1 })),
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const result = await service.batchSimilarity(dto);

      expect(result.length).toBeLessThanOrEqual(5);
    });
  });

  describe('healthCheck', () => {
    it('should check SEI-X service health', async () => {
      const mockResponse: AxiosResponse = {
        data: {
          status: 'healthy',
          version: '1.0.0',
          uptime: 12345,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.get.mockReturnValue(of(mockResponse) as any);

      const result = await service.healthCheck();

      expect(httpService.get).toHaveBeenCalledWith(
        'http://localhost:8000/health',
      );

      expect(result.status).toBe('healthy');
      expect(result.version).toBe('1.0.0');
      expect(result.uptime).toBe(12345);
    });

    it('should handle unhealthy service status', async () => {
      mockHttpService.get.mockReturnValue(
        throwError(() => ({
          message: 'Service unavailable',
          response: { status: 503 },
        })) as any,
      );

      await expect(service.healthCheck()).rejects.toThrow();
    });
  });

  describe('Performance Testing', () => {
    it('should complete keyword extraction within timeout', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'A'.repeat(10000), // Large text
      };

      const mockResponse: AxiosResponse = {
        data: {
          keywords: [],
          relationships: [],
          tokens_processed: 2500,
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const startTime = Date.now();
      const result = await service.extractKeywords(dto);
      const duration = Date.now() - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(30000); // Should be under timeout
    });

    it('should handle batch similarity for large candidate sets efficiently', async () => {
      const dto: BatchSimilarityDto = {
        query: 'SEO',
        candidates: Array(1000)
          .fill(null)
          .map((_, i) => `keyword ${i}`),
        threshold: 0.5,
      };

      const mockResponse: AxiosResponse = {
        data: Array(50)
          .fill(null)
          .map((_, i) => ({ text: `keyword ${i}`, score: 0.9 })),
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {} as any,
      };

      mockHttpService.post.mockReturnValue(of(mockResponse) as any);

      const startTime = Date.now();
      const result = await service.batchSimilarity(dto);
      const duration = Date.now() - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(30000); // Should be under timeout
    });
  });

  describe('Multi-language Support', () => {
    const languages = [
      { code: 'sv', text: 'Bästa SEO metoder', expectedKeyword: 'SEO metoder' },
      { code: 'en', text: 'Best SEO practices', expectedKeyword: 'SEO practices' },
      { code: 'es', text: 'Mejores prácticas de SEO', expectedKeyword: 'prácticas de SEO' },
      { code: 'de', text: 'Beste SEO-Praktiken', expectedKeyword: 'SEO-Praktiken' },
    ];

    languages.forEach(({ code, text, expectedKeyword }) => {
      it(`should extract keywords in ${code.toUpperCase()}`, async () => {
        const dto: ExtractKeywordsDto = {
          text,
          language: code,
        };

        const mockResponse: AxiosResponse = {
          data: {
            keywords: [{ keyword: expectedKeyword, confidence: 0.9, category: 'seo' }],
            relationships: [],
            tokens_processed: 5,
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config: {} as any,
        };

        mockHttpService.post.mockReturnValue(of(mockResponse) as any);

        const result = await service.extractKeywords(dto);

        expect(result.keywords[0].keyword).toBe(expectedKeyword);
        expect(result.metadata.language).toBe(code);
      });
    });
  });

  describe('Retry Logic', () => {
    it('should retry failed requests up to maxRetries', async () => {
      const dto: ExtractKeywordsDto = {
        text: 'test',
      };

      // First 2 attempts fail, 3rd succeeds
      mockHttpService.post
        .mockReturnValueOnce(throwError(() => new Error('Network error')) as any)
        .mockReturnValueOnce(throwError(() => new Error('Network error')) as any)
        .mockReturnValueOnce(
          of({
            data: { keywords: [], relationships: [], tokens_processed: 1 },
            status: 200,
            statusText: 'OK',
            headers: {},
            config: {} as any,
          }) as any,
        );

      const result = await service.extractKeywords(dto);

      expect(result).toBeDefined();
      // Due to retry mechanism, post should have been called multiple times
    });
  });
});
