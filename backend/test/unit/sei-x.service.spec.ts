import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { SeiXService } from '../../src/modules/sei-x/sei-x.service';
import { of, throwError } from 'rxjs';
import { HttpException, HttpStatus } from '@nestjs/common';

describe('SeiXService', () => {
  let service: SeiXService;
  let httpService: HttpService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn((key: string, defaultValue?: any) => {
      const config = {
        'seix.apiUrl': 'http://localhost:8000',
        'seix.timeout': 30000,
        'seix.maxRetries': 3,
        'seix.enabled': true,
      };
      return config[key] || defaultValue;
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
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: HttpService,
          useValue: mockHttpService,
        },
      ],
    }).compile();

    service = module.get<SeiXService>(SeiXService);
    httpService = module.get<HttpService>(HttpService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('extractKeywords', () => {
    it('should extract keywords successfully', async () => {
      const mockResponse = {
        data: {
          keywords: [
            { keyword: 'SEO', confidence: 0.95, category: 'technical' },
            { keyword: 'optimization', confidence: 0.87, category: 'general' },
          ],
          tokens_processed: 150,
        },
      };

      mockHttpService.post.mockReturnValue(of(mockResponse));

      const result = await service.extractKeywords({
        text: 'SEO optimization guide',
        transformer: 'seo',
        language: 'en',
        minConfidence: 0.5,
        maxKeywords: 10,
      });

      expect(result.keywords).toHaveLength(2);
      expect(result.keywords[0].keyword).toBe('SEO');
      expect(result.metadata).toBeDefined();
      expect(result.metadata.language).toBe('en');
    });

    it('should throw error when SEI-X is disabled', async () => {
      mockConfigService.get.mockImplementation((key: string) => {
        if (key === 'seix.enabled') return false;
        return 'http://localhost:8000';
      });

      const newService = new SeiXService(
        configService as ConfigService,
        httpService as HttpService,
      );

      await expect(
        newService.extractKeywords({
          text: 'test',
        }),
      ).rejects.toThrow(HttpException);
    });

    it('should handle API errors gracefully', async () => {
      mockHttpService.post.mockReturnValue(
        throwError(() => new Error('Network error')),
      );

      await expect(
        service.extractKeywords({
          text: 'test content',
        }),
      ).rejects.toThrow();
    });
  });

  describe('hybridAnalysis', () => {
    it('should perform hybrid analysis successfully', async () => {
      const mockResponse = {
        data: {
          keywords: [
            { keyword: 'SEO', confidence: 0.92 },
            { keyword: 'content marketing', confidence: 0.88 },
          ],
          relationships: [
            { source: 'SEO', target: 'content marketing', type: 'related_to', weight: 0.75 },
          ],
          tokens_processed: 200,
        },
      };

      mockHttpService.post.mockReturnValue(of(mockResponse));

      const result = await service.hybridAnalysis({
        text: 'SEO and content marketing strategies',
        transformers: ['seo', 'marketing'],
        language: 'en',
      });

      expect(result.keywords).toHaveLength(2);
      expect(result.relationships).toBeDefined();
      expect(result.relationships).toHaveLength(1);
    });
  });

  describe('calculateSimilarity', () => {
    it('should calculate similarity score', async () => {
      const mockResponse = {
        data: {
          score: 0.87,
          model: 'sentence-transformers',
        },
      };

      mockHttpService.post.mockReturnValue(of(mockResponse));

      const result = await service.calculateSimilarity({
        text1: 'best SEO tools',
        text2: 'top SEO software',
        language: 'en',
      });

      expect(result.score).toBe(0.87);
      expect(result.metadata).toBeDefined();
      expect(result.metadata.model).toBe('sentence-transformers');
    });
  });

  describe('batchSimilarity', () => {
    it('should calculate batch similarity scores', async () => {
      const mockResponse = {
        data: {
          results: [
            { text: 'SEO tips', score: 0.92 },
            { text: 'SEO guide', score: 0.88 },
            { text: 'SEO tools', score: 0.85 },
          ],
          model: 'sentence-transformers',
        },
      };

      mockHttpService.post.mockReturnValue(of(mockResponse));

      const result = await service.batchSimilarity({
        query: 'SEO best practices',
        candidates: ['SEO tips', 'SEO guide', 'SEO tools'],
        threshold: 0.5,
      });

      expect(result).toHaveLength(3);
      expect(result[0].score).toBe(0.92);
      expect(result[0].text).toBe('SEO tips');
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status', async () => {
      const mockResponse = {
        data: {
          version: '3.0.0',
          uptime: 86400,
        },
      };

      mockHttpService.get.mockReturnValue(of(mockResponse));

      const result = await service.healthCheck();

      expect(result.status).toBe('healthy');
      expect(result.version).toBe('3.0.0');
    });

    it('should return unhealthy status on error', async () => {
      mockHttpService.get.mockReturnValue(
        throwError(() => new Error('Connection refused')),
      );

      const result = await service.healthCheck();

      expect(result.status).toBe('unhealthy');
    });
  });

  describe('getAvailableTransformers', () => {
    it('should return list of transformers', async () => {
      const mockResponse = {
        data: {
          transformers: ['seo', 'marketing', 'technical', 'content'],
        },
      };

      mockHttpService.get.mockReturnValue(of(mockResponse));

      const result = await service.getAvailableTransformers();

      expect(result).toContain('seo');
      expect(result).toContain('marketing');
      expect(result.length).toBeGreaterThan(0);
    });

    it('should return default transformers on error', async () => {
      mockHttpService.get.mockReturnValue(
        throwError(() => new Error('API error')),
      );

      const result = await service.getAvailableTransformers();

      expect(result).toContain('seo');
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
