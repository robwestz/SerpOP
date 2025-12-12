/**
 * @fileoverview SERP Client Service
 * 
 * Fetches Search Engine Results Page data for:
 * - Competitor analysis
 * - Keyword ranking tracking
 * - SERP feature detection
 * 
 * Supports multiple SERP API providers with automatic failover.
 */

import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom, timeout, catchError, throwError } from 'rxjs';
import { AxiosError } from 'axios';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export interface SerpResult {
  position: number;
  url: string;
  title: string;
  description: string;
  domain: string;
  featured?: boolean;
}

export interface SerpFeatures {
  featuredSnippet?: {
    type: 'paragraph' | 'list' | 'table';
    content: string;
    url: string;
  };
  peopleAlsoAsk?: Array<{
    question: string;
    answer?: string;
    url?: string;
  }>;
  localPack?: Array<{
    name: string;
    rating: number;
    reviews: number;
    address: string;
  }>;
  knowledgePanel?: {
    title: string;
    type: string;
    description: string;
    image?: string;
  };
  sitelinks?: Array<{
    title: string;
    url: string;
  }>;
  imageCarousel?: boolean;
  videoCarousel?: boolean;
  newsCarousel?: boolean;
  shoppingAds?: boolean;
}

export interface SerpResponse {
  keyword: string;
  searchEngine: 'google' | 'bing';
  location: string;
  language: string;
  device: 'desktop' | 'mobile';
  totalResults: number;
  results: SerpResult[];
  features: SerpFeatures;
  relatedSearches: string[];
  timestamp: Date;
}

export interface SerpSearchOptions {
  location?: string;
  language?: string;
  device?: 'desktop' | 'mobile';
  searchEngine?: 'google' | 'bing';
  limit?: number;
  includeFeatures?: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class SerpClientService {
  private readonly logger = new Logger(SerpClientService.name);
  
  // API providers in order of preference
  private readonly providers: Array<{
    name: string;
    apiKey: string;
    baseUrl: string;
    enabled: boolean;
  }>;

  private readonly defaultTimeout = 30000;
  
  // Simple cache
  private cache = new Map<string, { data: SerpResponse; expires: Date }>();
  private readonly cacheTtlMs = 60 * 60 * 1000; // 1 hour

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    // Initialize providers
    this.providers = [
      {
        name: 'serpapi',
        apiKey: this.configService.get<string>('SERPAPI_KEY', ''),
        baseUrl: 'https://serpapi.com/search',
        enabled: !!this.configService.get<string>('SERPAPI_KEY'),
      },
      {
        name: 'valueserp',
        apiKey: this.configService.get<string>('VALUESERP_KEY', ''),
        baseUrl: 'https://api.valueserp.com/search',
        enabled: !!this.configService.get<string>('VALUESERP_KEY'),
      },
      {
        name: 'scaleserp',
        apiKey: this.configService.get<string>('SCALESERP_KEY', ''),
        baseUrl: 'https://api.scaleserp.com/search',
        enabled: !!this.configService.get<string>('SCALESERP_KEY'),
      },
    ];

    const enabledProviders = this.providers.filter(p => p.enabled);
    this.logger.log(`SERP providers enabled: ${enabledProviders.map(p => p.name).join(', ') || 'none'}`);
  }

  /**
   * Search SERP for a keyword
   */
  async search(
    keyword: string,
    options: SerpSearchOptions = {},
  ): Promise<SerpResult[]> {
    const response = await this.getFullSerpData(keyword, options);
    return response.results.slice(0, options.limit || 10);
  }

  /**
   * Get full SERP data including features
   */
  async getFullSerpData(
    keyword: string,
    options: SerpSearchOptions = {},
  ): Promise<SerpResponse> {
    const cacheKey = this.getCacheKey(keyword, options);
    
    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expires > new Date()) {
      this.logger.debug(`SERP cache hit for "${keyword}"`);
      return cached.data;
    }

    this.logger.debug(`Fetching SERP for "${keyword}"`);

    // Try each provider until one succeeds
    let lastError: Error | null = null;
    
    for (const provider of this.providers.filter(p => p.enabled)) {
      try {
        const response = await this.fetchFromProvider(provider, keyword, options);
        
        // Cache result
        this.cache.set(cacheKey, {
          data: response,
          expires: new Date(Date.now() + this.cacheTtlMs),
        });

        return response;
      } catch (error) {
        this.logger.warn(`${provider.name} failed: ${error.message}`);
        lastError = error;
      }
    }

    // All providers failed
    throw new ServiceUnavailableException(
      `All SERP providers failed. Last error: ${lastError?.message}`
    );
  }

  /**
   * Get ranking position for a specific URL
   */
  async getRankingPosition(
    keyword: string,
    targetUrl: string,
    options: SerpSearchOptions = {},
  ): Promise<{
    position: number | null;
    url: string | null;
    page: number | null;
    totalResults: number;
  }> {
    const response = await this.getFullSerpData(keyword, {
      ...options,
      limit: 100, // Check top 100
    });

    const targetDomain = new URL(targetUrl).hostname.replace('www.', '');
    
    const result = response.results.find(r => 
      r.domain.replace('www.', '') === targetDomain ||
      r.url === targetUrl
    );

    return {
      position: result?.position || null,
      url: result?.url || null,
      page: result ? Math.ceil(result.position / 10) : null,
      totalResults: response.totalResults,
    };
  }

  /**
   * Get SERP features for a keyword
   */
  async getSerpFeatures(
    keyword: string,
    options: SerpSearchOptions = {},
  ): Promise<SerpFeatures> {
    const response = await this.getFullSerpData(keyword, {
      ...options,
      includeFeatures: true,
    });
    return response.features;
  }

  /**
   * Batch search multiple keywords
   */
  async batchSearch(
    keywords: string[],
    options: SerpSearchOptions = {},
  ): Promise<Map<string, SerpResponse>> {
    const results = new Map<string, SerpResponse>();
    
    // Process in batches of 5 to avoid rate limits
    const batchSize = 5;
    
    for (let i = 0; i < keywords.length; i += batchSize) {
      const batch = keywords.slice(i, i + batchSize);
      
      const batchResults = await Promise.all(
        batch.map(async (keyword) => {
          try {
            const response = await this.getFullSerpData(keyword, options);
            return { keyword, response };
          } catch (error) {
            this.logger.error(`Failed to fetch SERP for "${keyword}": ${error.message}`);
            return { keyword, response: null };
          }
        })
      );

      for (const { keyword, response } of batchResults) {
        if (response) {
          results.set(keyword, response);
        }
      }

      // Rate limit delay between batches
      if (i + batchSize < keywords.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    return results;
  }

  /**
   * Get related searches
   */
  async getRelatedSearches(
    keyword: string,
    options: SerpSearchOptions = {},
  ): Promise<string[]> {
    const response = await this.getFullSerpData(keyword, options);
    return response.relatedSearches;
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Fetch from a specific provider
   */
  private async fetchFromProvider(
    provider: typeof this.providers[0],
    keyword: string,
    options: SerpSearchOptions,
  ): Promise<SerpResponse> {
    const params = this.buildProviderParams(provider.name, keyword, options, provider.apiKey);
    
    const response = await lastValueFrom(
      this.httpService.get(provider.baseUrl, {
        params,
        timeout: this.defaultTimeout,
      }).pipe(
        timeout(this.defaultTimeout),
        catchError((error: AxiosError) => {
          return throwError(() => new Error(
            `${provider.name}: ${error.response?.status || 'Network error'}`
          ));
        }),
      )
    );

    return this.normalizeResponse(provider.name, response.data, keyword, options);
  }

  /**
   * Build provider-specific parameters
   */
  private buildProviderParams(
    provider: string,
    keyword: string,
    options: SerpSearchOptions,
    apiKey: string,
  ): Record<string, any> {
    const base = {
      q: keyword,
      num: options.limit || 10,
      gl: options.location || 'se',
      hl: options.language || 'sv',
    };

    switch (provider) {
      case 'serpapi':
        return {
          ...base,
          api_key: apiKey,
          engine: options.searchEngine || 'google',
          device: options.device || 'desktop',
        };
      
      case 'valueserp':
        return {
          ...base,
          api_key: apiKey,
          search_type: 'web',
          device: options.device || 'desktop',
        };
      
      case 'scaleserp':
        return {
          ...base,
          api_key: apiKey,
          include_html: false,
        };
      
      default:
        return base;
    }
  }

  /**
   * Normalize response from different providers
   */
  private normalizeResponse(
    provider: string,
    data: any,
    keyword: string,
    options: SerpSearchOptions,
  ): SerpResponse {
    const response: SerpResponse = {
      keyword,
      searchEngine: options.searchEngine || 'google',
      location: options.location || 'se',
      language: options.language || 'sv',
      device: options.device || 'desktop',
      totalResults: 0,
      results: [],
      features: {},
      relatedSearches: [],
      timestamp: new Date(),
    };

    // Provider-specific normalization
    switch (provider) {
      case 'serpapi':
        response.totalResults = data.search_information?.total_results || 0;
        response.results = (data.organic_results || []).map((r: any, i: number) => ({
          position: r.position || i + 1,
          url: r.link,
          title: r.title,
          description: r.snippet,
          domain: r.displayed_link?.split('/')[0] || new URL(r.link).hostname,
          featured: !!r.featured_snippet,
        }));
        response.relatedSearches = (data.related_searches || []).map((r: any) => r.query);
        
        // Features
        if (data.answer_box) {
          response.features.featuredSnippet = {
            type: data.answer_box.type || 'paragraph',
            content: data.answer_box.snippet || data.answer_box.answer,
            url: data.answer_box.link,
          };
        }
        if (data.related_questions) {
          response.features.peopleAlsoAsk = data.related_questions.map((q: any) => ({
            question: q.question,
            answer: q.snippet,
            url: q.link,
          }));
        }
        break;

      case 'valueserp':
      case 'scaleserp':
        response.totalResults = data.search_information?.total_results || 0;
        response.results = (data.organic_results || []).map((r: any, i: number) => ({
          position: r.position || i + 1,
          url: r.link,
          title: r.title,
          description: r.snippet,
          domain: r.domain || new URL(r.link).hostname,
          featured: false,
        }));
        response.relatedSearches = (data.related_searches || []).map((r: any) => r.query || r);
        break;
    }

    return response;
  }

  /**
   * Generate cache key
   */
  private getCacheKey(keyword: string, options: SerpSearchOptions): string {
    return `${keyword}:${options.location || 'se'}:${options.language || 'sv'}:${options.device || 'desktop'}`;
  }

  /**
   * Clear expired cache entries
   */
  clearExpiredCache(): void {
    const now = new Date();
    for (const [key, value] of this.cache.entries()) {
      if (value.expires < now) {
        this.cache.delete(key);
      }
    }
  }
}
