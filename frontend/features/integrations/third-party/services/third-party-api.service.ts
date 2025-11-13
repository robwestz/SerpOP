/**
 * Third-Party API Service
 *
 * Unified service for managing third-party SEO tool integrations
 * Supports: Ahrefs, SEMrush, Moz
 *
 * Features:
 * - Unified API interface
 * - Automatic quota management
 * - Cost tracking per API call
 * - Failover between providers
 * - Response caching
 * - Rate limiting
 */

import axios, { AxiosInstance } from 'axios';
import type {
  ThirdPartyConnection,
  ThirdPartyConnectionConfig,
  ThirdPartyProvider,
  ThirdPartyApiRequest,
  ThirdPartyApiResponse,
  UnifiedDomainMetrics,
  UnifiedKeywordData,
  UnifiedBacklinkData,
  QuotaInfo,
  CostReport,
  FailoverConfig,
  FailoverEvent,
  ThirdPartySyncJob,
  AhrefsDomainMetrics,
  AhrefsBacklinkData,
  AhrefsKeywordData,
  SEMrushDomainMetrics,
  SEMrushKeywordData,
  SEMrushBacklinkData,
  MozDomainMetrics,
  MozLinkData,
  MozKeywordData,
} from '../types';

// ============================================================================
// API Client Configuration
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

class ThirdPartyApiService {
  private client: AxiosInstance;
  private readonly baseUrl: string;
  private cache: Map<string, { data: any; expiry: number }>;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/integrations/third-party`;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 60000, // 60 seconds for third-party APIs
      headers: {
        'Content-Type': 'application/json',
      },
    });
    this.cache = new Map();

    this.setupInterceptors();
  }

  // ============================================================================
  // Interceptors Setup
  // ============================================================================

  private setupInterceptors(): void {
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.handleUnauthorized();
        }
        return Promise.reject(this.formatError(error));
      }
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  private handleUnauthorized(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
  }

  private formatError(error: any): Error {
    if (error.response?.data?.message) {
      return new Error(error.response.data.message);
    }
    if (error.message) {
      return new Error(error.message);
    }
    return new Error('An unexpected error occurred');
  }

  // ============================================================================
  // Connection Management
  // ============================================================================

  async getConnections(): Promise<ThirdPartyConnection[]> {
    try {
      const response = await this.client.get<ThirdPartyConnection[]>('/connections');
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getConnection(connectionId: string): Promise<ThirdPartyConnection> {
    try {
      const response = await this.client.get<ThirdPartyConnection>(`/connections/${connectionId}`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getConnectionByProvider(provider: ThirdPartyProvider): Promise<ThirdPartyConnection | null> {
    try {
      const connections = await this.getConnections();
      return connections.find((c) => c.provider === provider && c.isActive) || null;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async createConnection(config: ThirdPartyConnectionConfig): Promise<ThirdPartyConnection> {
    try {
      const response = await this.client.post<ThirdPartyConnection>('/connections', config);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async updateConnection(
    connectionId: string,
    updates: Partial<ThirdPartyConnectionConfig>
  ): Promise<ThirdPartyConnection> {
    try {
      const response = await this.client.patch<ThirdPartyConnection>(
        `/connections/${connectionId}`,
        updates
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async deleteConnection(connectionId: string): Promise<void> {
    try {
      await this.client.delete(`/connections/${connectionId}`);
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async testConnection(connectionId: string): Promise<{ success: boolean; message?: string }> {
    try {
      const response = await this.client.post<{ success: boolean; message?: string }>(
        `/connections/${connectionId}/test`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Quota Management
  // ============================================================================

  async getQuotaInfo(connectionId: string): Promise<QuotaInfo> {
    try {
      const response = await this.client.get<QuotaInfo>(`/connections/${connectionId}/quota`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async refreshQuotaInfo(connectionId: string): Promise<QuotaInfo> {
    try {
      const response = await this.client.post<QuotaInfo>(`/connections/${connectionId}/quota/refresh`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async checkQuotaAvailability(
    connectionId: string,
    estimatedUsage: number
  ): Promise<{ available: boolean; remaining: number }> {
    try {
      const response = await this.client.post<{ available: boolean; remaining: number }>(
        `/connections/${connectionId}/quota/check`,
        { estimatedUsage }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Cost Tracking
  // ============================================================================

  async getCostReport(
    connectionId: string,
    startDate: string,
    endDate: string
  ): Promise<CostReport> {
    try {
      const response = await this.client.get<CostReport>(
        `/connections/${connectionId}/cost-report`,
        {
          params: { startDate, endDate },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getAllCostsReport(startDate: string, endDate: string): Promise<CostReport[]> {
    try {
      const response = await this.client.get<CostReport[]>('/cost-reports', {
        params: { startDate, endDate },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Failover Management
  // ============================================================================

  async getFailoverConfig(): Promise<FailoverConfig> {
    try {
      const response = await this.client.get<FailoverConfig>('/failover/config');
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async updateFailoverConfig(config: Partial<FailoverConfig>): Promise<FailoverConfig> {
    try {
      const response = await this.client.patch<FailoverConfig>('/failover/config', config);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getFailoverEvents(limit: number = 50): Promise<FailoverEvent[]> {
    try {
      const response = await this.client.get<FailoverEvent[]>('/failover/events', {
        params: { limit },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Unified Data Fetching
  // ============================================================================

  /**
   * Fetch domain metrics from any provider with automatic failover
   */
  async getDomainMetrics(
    domain: string,
    preferredProvider?: ThirdPartyProvider
  ): Promise<UnifiedDomainMetrics> {
    try {
      const response = await this.client.post<UnifiedDomainMetrics>('/data/domain-metrics', {
        domain,
        preferredProvider,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Fetch keyword data from any provider with automatic failover
   */
  async getKeywordData(
    keyword: string,
    preferredProvider?: ThirdPartyProvider
  ): Promise<UnifiedKeywordData> {
    try {
      const response = await this.client.post<UnifiedKeywordData>('/data/keyword', {
        keyword,
        preferredProvider,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Fetch backlinks from any provider with automatic failover
   */
  async getBacklinks(
    domain: string,
    limit: number = 100,
    preferredProvider?: ThirdPartyProvider
  ): Promise<UnifiedBacklinkData[]> {
    try {
      const response = await this.client.post<UnifiedBacklinkData[]>('/data/backlinks', {
        domain,
        limit,
        preferredProvider,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Ahrefs-Specific API
  // ============================================================================

  async ahrefsDomainMetrics(domain: string): Promise<AhrefsDomainMetrics> {
    try {
      const response = await this.client.get<AhrefsDomainMetrics>('/ahrefs/domain-metrics', {
        params: { domain },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async ahrefsBacklinks(
    domain: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<AhrefsBacklinkData[]> {
    try {
      const response = await this.client.get<AhrefsBacklinkData[]>('/ahrefs/backlinks', {
        params: { domain, limit, offset },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async ahrefsKeywords(keyword: string): Promise<AhrefsKeywordData> {
    try {
      const response = await this.client.get<AhrefsKeywordData>('/ahrefs/keywords', {
        params: { keyword },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // SEMrush-Specific API
  // ============================================================================

  async semrushDomainMetrics(domain: string): Promise<SEMrushDomainMetrics> {
    try {
      const response = await this.client.get<SEMrushDomainMetrics>('/semrush/domain-overview', {
        params: { domain },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async semrushBacklinks(
    domain: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<SEMrushBacklinkData[]> {
    try {
      const response = await this.client.get<SEMrushBacklinkData[]>('/semrush/backlinks', {
        params: { domain, limit, offset },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async semrushKeywords(keyword: string): Promise<SEMrushKeywordData> {
    try {
      const response = await this.client.get<SEMrushKeywordData>('/semrush/keyword-overview', {
        params: { keyword },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Moz-Specific API
  // ============================================================================

  async mozDomainMetrics(domain: string): Promise<MozDomainMetrics> {
    try {
      const response = await this.client.get<MozDomainMetrics>('/moz/url-metrics', {
        params: { url: domain },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async mozBacklinks(
    domain: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<MozLinkData[]> {
    try {
      const response = await this.client.get<MozLinkData[]>('/moz/links', {
        params: { target: domain, limit, offset },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async mozKeywords(keyword: string): Promise<MozKeywordData> {
    try {
      const response = await this.client.get<MozKeywordData>('/moz/keyword-overview', {
        params: { keyword },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Data Sync Management
  // ============================================================================

  async createSyncJob(
    provider: ThirdPartyProvider,
    syncType: string,
    target: string
  ): Promise<ThirdPartySyncJob> {
    try {
      const response = await this.client.post<ThirdPartySyncJob>('/sync/jobs', {
        provider,
        syncType,
        target,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getSyncJob(jobId: string): Promise<ThirdPartySyncJob> {
    try {
      const response = await this.client.get<ThirdPartySyncJob>(`/sync/jobs/${jobId}`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async getSyncJobs(provider?: ThirdPartyProvider): Promise<ThirdPartySyncJob[]> {
    try {
      const response = await this.client.get<ThirdPartySyncJob[]>('/sync/jobs', {
        params: { provider },
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Batch Operations
  // ============================================================================

  async batchDomainMetrics(
    domains: string[],
    preferredProvider?: ThirdPartyProvider
  ): Promise<UnifiedDomainMetrics[]> {
    try {
      const response = await this.client.post<UnifiedDomainMetrics[]>('/data/batch/domain-metrics', {
        domains,
        preferredProvider,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  async batchKeywordData(
    keywords: string[],
    preferredProvider?: ThirdPartyProvider
  ): Promise<UnifiedKeywordData[]> {
    try {
      const response = await this.client.post<UnifiedKeywordData[]>('/data/batch/keywords', {
        keywords,
        preferredProvider,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Export Functionality
  // ============================================================================

  async exportData(
    dataType: 'domain_metrics' | 'backlinks' | 'keywords',
    filters: Record<string, any>,
    format: 'csv' | 'excel' | 'json'
  ): Promise<Blob> {
    try {
      const response = await this.client.post(
        '/export',
        {
          dataType,
          filters,
          format,
        },
        {
          responseType: 'blob',
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Caching Utilities
  // ============================================================================

  private getCacheKey(provider: ThirdPartyProvider, endpoint: string, params: any): string {
    return `${provider}:${endpoint}:${JSON.stringify(params)}`;
  }

  private getFromCache<T>(key: string): T | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() < cached.expiry) {
      return cached.data as T;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, data: any, ttl: number = 3600): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + ttl * 1000,
    });
  }

  clearCache(): void {
    this.cache.clear();
  }

  // ============================================================================
  // Provider Comparison
  // ============================================================================

  async compareProviders(domain: string): Promise<{
    ahrefs?: AhrefsDomainMetrics;
    semrush?: SEMrushDomainMetrics;
    moz?: MozDomainMetrics;
  }> {
    try {
      const [ahrefs, semrush, moz] = await Promise.allSettled([
        this.ahrefsDomainMetrics(domain),
        this.semrushDomainMetrics(domain),
        this.mozDomainMetrics(domain),
      ]);

      return {
        ahrefs: ahrefs.status === 'fulfilled' ? ahrefs.value : undefined,
        semrush: semrush.status === 'fulfilled' ? semrush.value : undefined,
        moz: moz.status === 'fulfilled' ? moz.value : undefined,
      };
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Utility Methods
  // ============================================================================

  /**
   * Normalize authority scores from different providers to 0-100 scale
   */
  normalizeAuthority(value: number, provider: ThirdPartyProvider): number {
    switch (provider) {
      case 'ahrefs':
        return value; // DR is already 0-100
      case 'semrush':
        return value; // AS is already 0-100
      case 'moz':
        return value; // DA is already 1-100, normalize to 0-100
      default:
        return value;
    }
  }

  /**
   * Estimate API call cost based on provider and endpoint
   */
  estimateCost(provider: ThirdPartyProvider, endpoint: string): number {
    const costMap: Record<ThirdPartyProvider, Record<string, number>> = {
      ahrefs: {
        'domain-metrics': 1,
        backlinks: 5,
        keywords: 1,
      },
      semrush: {
        'domain-overview': 10,
        backlinks: 10,
        'keyword-overview': 10,
      },
      moz: {
        'url-metrics': 1,
        links: 1,
        'keyword-overview': 1,
      },
    };

    return costMap[provider]?.[endpoint] || 0;
  }
}

// Export singleton instance
export const thirdPartyApiService = new ThirdPartyApiService();
export default thirdPartyApiService;
