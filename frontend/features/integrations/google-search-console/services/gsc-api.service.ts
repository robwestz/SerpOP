/**
 * Google Search Console API Service
 *
 * Comprehensive API service for interacting with GSC backend endpoints.
 * Handles authentication, data fetching, and error handling.
 *
 * Features:
 * - Connection management
 * - Performance data fetching
 * - Index status monitoring
 * - Query analysis
 * - Sitemap management
 * - Mobile usability checks
 * - Structured data validation
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import { withRetry, RetryStrategies } from '@/lib/api/retry';
import type {
  GSCConnection,
  GSCConnectionConfig,
  GSCPerformanceData,
  GSCPerformanceMetrics,
  GSCIndexStatus,
  GSCQueryAnalysis,
  GSCSitemap,
  GSCRobotsTxt,
  GSCMobileUsability,
  GSCStructuredData,
  GSCApiRequest,
  GSCApiResponse,
  GSCSyncJob,
  GSCFilter,
  GSCDimension,
} from '../types';

// ============================================================================
// API Client Configuration
// ============================================================================

class GSCApiService {
  private client: AxiosInstance;
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
    this.client = axios.create({
      baseURL: `${this.baseUrl}/integrations/gsc`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for auth tokens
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

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        return Promise.reject(this.handleError(error));
      }
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  private handleError(error: AxiosError): Error {
    if (error.response) {
      const message = (error.response.data as any)?.message || error.message;
      return new Error(`GSC API Error: ${message}`);
    } else if (error.request) {
      return new Error('GSC API: No response from server');
    } else {
      return new Error(`GSC API: ${error.message}`);
    }
  }

  // ==========================================================================
  // Connection Management
  // ==========================================================================

  /**
   * Get all GSC connections for the current tenant
   * With retry logic for transient failures
   */
  async getConnections(): Promise<GSCConnection[]> {
    return withRetry(
      async () => {
        const response = await this.client.get<GSCConnection[]>('/connections');
        return response.data;
      },
      RetryStrategies.standard
    );
  }

  /**
   * Get a specific GSC connection by ID
   */
  async getConnection(connectionId: string): Promise<GSCConnection> {
    const response = await this.client.get<GSCConnection>(`/connections/${connectionId}`);
    return response.data;
  }

  /**
   * Initiate OAuth flow for GSC connection
   * Returns the OAuth authorization URL
   */
  async initiateOAuthFlow(config: GSCConnectionConfig): Promise<{ authUrl: string }> {
    const response = await this.client.post<{ authUrl: string }>('/oauth/authorize', config);
    return response.data;
  }

  /**
   * Complete OAuth flow with authorization code
   */
  async completeOAuthFlow(code: string, state: string): Promise<GSCConnection> {
    const response = await this.client.post<GSCConnection>('/oauth/callback', {
      code,
      state,
    });
    return response.data;
  }

  /**
   * Create a new GSC connection (manual setup)
   */
  async createConnection(config: GSCConnectionConfig): Promise<GSCConnection> {
    const response = await this.client.post<GSCConnection>('/connections', config);
    return response.data;
  }

  /**
   * Update GSC connection configuration
   */
  async updateConnection(
    connectionId: string,
    updates: Partial<GSCConnectionConfig>
  ): Promise<GSCConnection> {
    const response = await this.client.patch<GSCConnection>(
      `/connections/${connectionId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete a GSC connection
   */
  async deleteConnection(connectionId: string): Promise<void> {
    await this.client.delete(`/connections/${connectionId}`);
  }

  /**
   * Test GSC connection health
   */
  async testConnection(connectionId: string): Promise<{ healthy: boolean; message?: string }> {
    const response = await this.client.post<{ healthy: boolean; message?: string }>(
      `/connections/${connectionId}/test`
    );
    return response.data;
  }

  /**
   * Trigger manual sync for a connection
   * With aggressive retry for critical sync operations
   */
  async triggerSync(connectionId: string, dateRange?: { start: string; end: string }): Promise<GSCSyncJob> {
    return withRetry(
      async () => {
        const response = await this.client.post<GSCSyncJob>(
          `/connections/${connectionId}/sync`,
          { dateRange }
        );
        return response.data;
      },
      RetryStrategies.aggressive
    );
  }

  /**
   * Get sync job status
   */
  async getSyncJobStatus(jobId: string): Promise<GSCSyncJob> {
    const response = await this.client.get<GSCSyncJob>(`/sync-jobs/${jobId}`);
    return response.data;
  }

  // ==========================================================================
  // Performance Data
  // ==========================================================================

  /**
   * Get performance metrics for a site
   * With retry logic and rate limit handling
   */
  async getPerformanceMetrics(
    connectionId: string,
    request: GSCApiRequest
  ): Promise<GSCPerformanceMetrics> {
    return withRetry(
      async () => {
        const response = await this.client.post<GSCPerformanceMetrics>(
          `/connections/${connectionId}/performance`,
          request
        );
        return response.data;
      },
      {
        ...RetryStrategies.rateLimit,
        onRetry: (error, attempt, delay) => {
          console.log(`[GSC] Retrying performance metrics (attempt ${attempt}) after ${delay}ms`);
        },
      }
    );
  }

  /**
   * Get raw performance data
   */
  async getPerformanceData(
    connectionId: string,
    request: GSCApiRequest
  ): Promise<GSCPerformanceData[]> {
    const response = await this.client.post<GSCApiResponse>(
      `/connections/${connectionId}/performance/raw`,
      request
    );
    return response.data.rows;
  }

  /**
   * Get top queries for a site
   */
  async getTopQueries(
    connectionId: string,
    dateRange: { start: string; end: string },
    limit: number = 100,
    filters?: GSCFilter[]
  ): Promise<GSCPerformanceData[]> {
    const request: GSCApiRequest = {
      siteUrl: '',
      startDate: dateRange.start,
      endDate: dateRange.end,
      dimensions: ['query'],
      rowLimit: limit,
      filters,
    };
    return this.getPerformanceData(connectionId, request);
  }

  /**
   * Get top pages for a site
   */
  async getTopPages(
    connectionId: string,
    dateRange: { start: string; end: string },
    limit: number = 100,
    filters?: GSCFilter[]
  ): Promise<GSCPerformanceData[]> {
    const request: GSCApiRequest = {
      siteUrl: '',
      startDate: dateRange.start,
      endDate: dateRange.end,
      dimensions: ['page'],
      rowLimit: limit,
      filters,
    };
    return this.getPerformanceData(connectionId, request);
  }

  /**
   * Get device breakdown
   */
  async getDeviceBreakdown(
    connectionId: string,
    dateRange: { start: string; end: string }
  ): Promise<GSCPerformanceData[]> {
    const request: GSCApiRequest = {
      siteUrl: '',
      startDate: dateRange.start,
      endDate: dateRange.end,
      dimensions: ['device'],
    };
    return this.getPerformanceData(connectionId, request);
  }

  /**
   * Get country breakdown
   */
  async getCountryBreakdown(
    connectionId: string,
    dateRange: { start: string; end: string },
    limit: number = 50
  ): Promise<GSCPerformanceData[]> {
    const request: GSCApiRequest = {
      siteUrl: '',
      startDate: dateRange.start,
      endDate: dateRange.end,
      dimensions: ['country'],
      rowLimit: limit,
    };
    return this.getPerformanceData(connectionId, request);
  }

  /**
   * Get performance comparison between two date ranges
   */
  async getPerformanceComparison(
    connectionId: string,
    currentRange: { start: string; end: string },
    previousRange: { start: string; end: string },
    dimensions?: GSCDimension[]
  ): Promise<{
    current: GSCPerformanceMetrics;
    previous: GSCPerformanceMetrics;
    change: {
      clicks: number;
      impressions: number;
      ctr: number;
      position: number;
    };
  }> {
    const response = await this.client.post(
      `/connections/${connectionId}/performance/comparison`,
      {
        currentRange,
        previousRange,
        dimensions,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Index Status & Coverage
  // ==========================================================================

  /**
   * Get index status for a site
   */
  async getIndexStatus(connectionId: string): Promise<GSCIndexStatus> {
    const response = await this.client.get<GSCIndexStatus>(
      `/connections/${connectionId}/index-status`
    );
    return response.data;
  }

  /**
   * Request indexing for specific URLs
   */
  async requestIndexing(connectionId: string, urls: string[]): Promise<{
    success: number;
    failed: number;
    errors: Array<{ url: string; error: string }>;
  }> {
    const response = await this.client.post(
      `/connections/${connectionId}/request-indexing`,
      { urls }
    );
    return response.data;
  }

  /**
   * Get inspection results for a URL
   */
  async inspectUrl(connectionId: string, url: string): Promise<{
    inspectionResult: any;
    indexStatus: string;
    lastCrawled: string;
    issues: Array<{ type: string; severity: string; description: string }>;
  }> {
    const response = await this.client.post(
      `/connections/${connectionId}/inspect-url`,
      { url }
    );
    return response.data;
  }

  // ==========================================================================
  // Query Analysis
  // ==========================================================================

  /**
   * Get detailed analysis for a specific query
   */
  async analyzeQuery(
    connectionId: string,
    query: string,
    dateRange: { start: string; end: string }
  ): Promise<GSCQueryAnalysis> {
    const response = await this.client.post<GSCQueryAnalysis>(
      `/connections/${connectionId}/analyze-query`,
      {
        query,
        dateRange,
      }
    );
    return response.data;
  }

  /**
   * Get related queries
   */
  async getRelatedQueries(
    connectionId: string,
    query: string,
    limit: number = 20
  ): Promise<Array<{ query: string; similarity: number }>> {
    const response = await this.client.post(
      `/connections/${connectionId}/related-queries`,
      {
        query,
        limit,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Sitemaps & Robots.txt
  // ==========================================================================

  /**
   * Get all sitemaps for a site
   */
  async getSitemaps(connectionId: string): Promise<GSCSitemap[]> {
    const response = await this.client.get<GSCSitemap[]>(
      `/connections/${connectionId}/sitemaps`
    );
    return response.data;
  }

  /**
   * Submit a new sitemap
   */
  async submitSitemap(connectionId: string, sitemapUrl: string): Promise<GSCSitemap> {
    const response = await this.client.post<GSCSitemap>(
      `/connections/${connectionId}/sitemaps`,
      { sitemapUrl }
    );
    return response.data;
  }

  /**
   * Delete a sitemap
   */
  async deleteSitemap(connectionId: string, sitemapUrl: string): Promise<void> {
    await this.client.delete(`/connections/${connectionId}/sitemaps`, {
      data: { sitemapUrl },
    });
  }

  /**
   * Get robots.txt information
   */
  async getRobotsTxt(connectionId: string): Promise<GSCRobotsTxt> {
    const response = await this.client.get<GSCRobotsTxt>(
      `/connections/${connectionId}/robots-txt`
    );
    return response.data;
  }

  /**
   * Test robots.txt for specific URLs
   */
  async testRobotsTxt(
    connectionId: string,
    urls: string[],
    userAgent: string = 'Googlebot'
  ): Promise<Array<{ url: string; allowed: boolean; reason?: string }>> {
    const response = await this.client.post(
      `/connections/${connectionId}/test-robots-txt`,
      {
        urls,
        userAgent,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Mobile Usability
  // ==========================================================================

  /**
   * Get mobile usability issues
   */
  async getMobileUsability(connectionId: string): Promise<GSCMobileUsability> {
    const response = await this.client.get<GSCMobileUsability>(
      `/connections/${connectionId}/mobile-usability`
    );
    return response.data;
  }

  // ==========================================================================
  // Structured Data
  // ==========================================================================

  /**
   * Get structured data validation results
   */
  async getStructuredData(connectionId: string): Promise<GSCStructuredData> {
    const response = await this.client.get<GSCStructuredData>(
      `/connections/${connectionId}/structured-data`
    );
    return response.data;
  }

  // ==========================================================================
  // Export Functions
  // ==========================================================================

  /**
   * Export performance data to CSV
   */
  async exportPerformanceData(
    connectionId: string,
    request: GSCApiRequest,
    format: 'csv' | 'xlsx' | 'json' = 'csv'
  ): Promise<Blob> {
    const response = await this.client.post(
      `/connections/${connectionId}/export`,
      request,
      {
        params: { format },
        responseType: 'blob',
      }
    );
    return response.data;
  }

  // ==========================================================================
  // Utility Functions
  // ==========================================================================

  /**
   * Calculate date range for relative dates
   */
  calculateDateRange(preset: string): { start: string; end: string } {
    const end = new Date();
    const start = new Date();

    switch (preset) {
      case 'last_7_days':
        start.setDate(end.getDate() - 7);
        break;
      case 'last_28_days':
        start.setDate(end.getDate() - 28);
        break;
      case 'last_3_months':
        start.setMonth(end.getMonth() - 3);
        break;
      case 'last_6_months':
        start.setMonth(end.getMonth() - 6);
        break;
      case 'last_12_months':
        start.setMonth(end.getMonth() - 12);
        break;
      case 'last_16_months':
        start.setMonth(end.getMonth() - 16);
        break;
      default:
        start.setDate(end.getDate() - 28);
    }

    return {
      start: start.toISOString().split('T')[0],
      end: end.toISOString().split('T')[0],
    };
  }

  /**
   * Format number with locale
   */
  formatNumber(value: number, type: 'number' | 'percent' | 'decimal' = 'number'): string {
    if (type === 'percent') {
      return `${(value * 100).toFixed(2)}%`;
    } else if (type === 'decimal') {
      return value.toFixed(2);
    } else {
      return new Intl.NumberFormat('en-US').format(Math.round(value));
    }
  }
}

// Export singleton instance
export const gscApiService = new GSCApiService();
export default gscApiService;
