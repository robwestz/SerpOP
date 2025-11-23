/**
 * Google Ads API Service
 *
 * Handles all Google Ads API interactions including:
 * - OAuth authentication flow
 * - Connection management
 * - Campaign data fetching
 * - Keyword and ad group operations
 * - Performance metrics retrieval
 * - Quality score tracking
 * - PPC vs Organic data comparison
 * - Report generation and export
 */

import axios, { AxiosInstance } from 'axios';
import { withRetry, RetryStrategies } from '@/lib/api/retry';
import type {
  GoogleAdsConnection,
  GoogleAdsConnectionConfig,
  GoogleAdsCampaign,
  GoogleAdsAdGroup,
  GoogleAdsKeyword,
  GoogleAd,
  GoogleAdsApiRequest,
  GoogleAdsApiResponse,
  GoogleAdsReport,
  GoogleAdsReportType,
  DateRangeConfig,
  GoogleAdsFilter,
  ConversionAction,
  PPCOrganicComparison,
  CampaignMetrics,
  QualityScore,
} from '../types';

// ============================================================================
// API Client Configuration
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const GOOGLE_ADS_API_VERSION = 'v15';

class GoogleAdsApiService {
  private client: AxiosInstance;
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = `${API_BASE_URL}/api/integrations/google-ads`;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  // ============================================================================
  // Interceptors Setup
  // ============================================================================

  private setupInterceptors(): void {
    // Request interceptor - add auth token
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

    // Response interceptor - handle errors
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
  // OAuth & Connection Management
  // ============================================================================

  /**
   * Initiate OAuth flow for Google Ads
   * Returns the authorization URL to redirect the user to
   */
  async initiateOAuth(redirectUri?: string): Promise<string> {
    try {
      const response = await this.client.post<{ authUrl: string }>('/oauth/initiate', {
        redirectUri: redirectUri || window.location.origin + '/integrations/google-ads/callback',
        scope: [
          'https://www.googleapis.com/auth/adwords',
          'https://www.googleapis.com/auth/userinfo.email',
        ],
      });
      return response.data.authUrl;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Handle OAuth callback and exchange code for tokens
   */
  async handleOAuthCallback(code: string, state: string): Promise<GoogleAdsConnection> {
    try {
      const response = await this.client.post<GoogleAdsConnection>('/oauth/callback', {
        code,
        state,
      });
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Create a new Google Ads connection
   */
  async createConnection(config: GoogleAdsConnectionConfig): Promise<GoogleAdsConnection> {
    try {
      const response = await this.client.post<GoogleAdsConnection>('/connections', config);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get all Google Ads connections for the current tenant
   */
  async getConnections(): Promise<GoogleAdsConnection[]> {
    try {
      const response = await this.client.get<GoogleAdsConnection[]>('/connections');
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get a specific connection by ID
   */
  async getConnection(connectionId: string): Promise<GoogleAdsConnection> {
    try {
      const response = await this.client.get<GoogleAdsConnection>(`/connections/${connectionId}`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Update connection configuration
   */
  async updateConnection(
    connectionId: string,
    updates: Partial<GoogleAdsConnectionConfig>
  ): Promise<GoogleAdsConnection> {
    try {
      const response = await this.client.patch<GoogleAdsConnection>(
        `/connections/${connectionId}`,
        updates
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Delete a connection
   */
  async deleteConnection(connectionId: string): Promise<void> {
    try {
      await this.client.delete(`/connections/${connectionId}`);
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Test connection health
   */
  async testConnection(connectionId: string): Promise<{ healthy: boolean; message?: string }> {
    try {
      const response = await this.client.post<{ healthy: boolean; message?: string }>(
        `/connections/${connectionId}/test`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Refresh connection data
   */
  async refreshConnection(connectionId: string): Promise<GoogleAdsConnection> {
    try {
      const response = await this.client.post<GoogleAdsConnection>(
        `/connections/${connectionId}/refresh`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Campaign Management
  // ============================================================================

  /**
   * Get all campaigns for a connection
   */
  async getCampaigns(
    connectionId: string,
    filters?: GoogleAdsFilter[],
    dateRange?: DateRangeConfig
  ): Promise<GoogleAdsCampaign[]> {
    try {
      const response = await this.client.get<GoogleAdsCampaign[]>(
        `/connections/${connectionId}/campaigns`,
        {
          params: {
            filters: filters ? JSON.stringify(filters) : undefined,
            dateRange: dateRange ? JSON.stringify(dateRange) : undefined,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get a specific campaign by ID
   */
  async getCampaign(connectionId: string, campaignId: string): Promise<GoogleAdsCampaign> {
    try {
      const response = await this.client.get<GoogleAdsCampaign>(
        `/connections/${connectionId}/campaigns/${campaignId}`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get campaign metrics for a date range
   */
  async getCampaignMetrics(
    connectionId: string,
    campaignId: string,
    dateRange: DateRangeConfig
  ): Promise<CampaignMetrics> {
    try {
      const response = await this.client.get<CampaignMetrics>(
        `/connections/${connectionId}/campaigns/${campaignId}/metrics`,
        {
          params: { dateRange: JSON.stringify(dateRange) },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Update campaign status
   */
  async updateCampaignStatus(
    connectionId: string,
    campaignId: string,
    status: 'enabled' | 'paused'
  ): Promise<GoogleAdsCampaign> {
    try {
      const response = await this.client.patch<GoogleAdsCampaign>(
        `/connections/${connectionId}/campaigns/${campaignId}/status`,
        { status }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Update campaign budget
   */
  async updateCampaignBudget(
    connectionId: string,
    campaignId: string,
    budgetAmountMicros: number
  ): Promise<GoogleAdsCampaign> {
    try {
      const response = await this.client.patch<GoogleAdsCampaign>(
        `/connections/${connectionId}/campaigns/${campaignId}/budget`,
        { budgetAmountMicros }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Ad Group Management
  // ============================================================================

  /**
   * Get ad groups for a campaign
   */
  async getAdGroups(
    connectionId: string,
    campaignId: string,
    dateRange?: DateRangeConfig
  ): Promise<GoogleAdsAdGroup[]> {
    try {
      const response = await this.client.get<GoogleAdsAdGroup[]>(
        `/connections/${connectionId}/campaigns/${campaignId}/ad-groups`,
        {
          params: { dateRange: dateRange ? JSON.stringify(dateRange) : undefined },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get a specific ad group
   */
  async getAdGroup(
    connectionId: string,
    campaignId: string,
    adGroupId: string
  ): Promise<GoogleAdsAdGroup> {
    try {
      const response = await this.client.get<GoogleAdsAdGroup>(
        `/connections/${connectionId}/campaigns/${campaignId}/ad-groups/${adGroupId}`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Keyword Management
  // ============================================================================

  /**
   * Get keywords for an ad group
   */
  async getKeywords(
    connectionId: string,
    campaignId: string,
    adGroupId: string,
    dateRange?: DateRangeConfig
  ): Promise<GoogleAdsKeyword[]> {
    try {
      const response = await this.client.get<GoogleAdsKeyword[]>(
        `/connections/${connectionId}/campaigns/${campaignId}/ad-groups/${adGroupId}/keywords`,
        {
          params: { dateRange: dateRange ? JSON.stringify(dateRange) : undefined },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get all keywords across all campaigns
   */
  async getAllKeywords(
    connectionId: string,
    filters?: GoogleAdsFilter[],
    dateRange?: DateRangeConfig
  ): Promise<GoogleAdsKeyword[]> {
    try {
      const response = await this.client.get<GoogleAdsKeyword[]>(
        `/connections/${connectionId}/keywords`,
        {
          params: {
            filters: filters ? JSON.stringify(filters) : undefined,
            dateRange: dateRange ? JSON.stringify(dateRange) : undefined,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Update keyword bid
   */
  async updateKeywordBid(
    connectionId: string,
    keywordId: string,
    cpcBidMicros: number
  ): Promise<GoogleAdsKeyword> {
    try {
      const response = await this.client.patch<GoogleAdsKeyword>(
        `/connections/${connectionId}/keywords/${keywordId}/bid`,
        { cpcBidMicros }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Quality Score Tracking
  // ============================================================================

  /**
   * Get quality scores for keywords
   */
  async getQualityScores(
    connectionId: string,
    keywordIds: string[]
  ): Promise<Record<string, QualityScore>> {
    try {
      const response = await this.client.post<Record<string, QualityScore>>(
        `/connections/${connectionId}/quality-scores`,
        { keywordIds }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get quality score history for a keyword
   */
  async getQualityScoreHistory(
    connectionId: string,
    keywordId: string,
    dateRange: DateRangeConfig
  ): Promise<QualityScore['historicalInfo']> {
    try {
      const response = await this.client.get<QualityScore['historicalInfo']>(
        `/connections/${connectionId}/keywords/${keywordId}/quality-score/history`,
        {
          params: { dateRange: JSON.stringify(dateRange) },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Ad Management
  // ============================================================================

  /**
   * Get ads for an ad group
   */
  async getAds(
    connectionId: string,
    campaignId: string,
    adGroupId: string,
    dateRange?: DateRangeConfig
  ): Promise<GoogleAd[]> {
    try {
      const response = await this.client.get<GoogleAd[]>(
        `/connections/${connectionId}/campaigns/${campaignId}/ad-groups/${adGroupId}/ads`,
        {
          params: { dateRange: dateRange ? JSON.stringify(dateRange) : undefined },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // PPC vs Organic Comparison
  // ============================================================================

  /**
   * Get PPC vs Organic comparison data
   * Requires both Google Ads and GSC connections
   */
  async getPPCOrganicComparison(
    googleAdsConnectionId: string,
    gscConnectionId: string,
    keywords?: string[],
    dateRange?: DateRangeConfig
  ): Promise<PPCOrganicComparison[]> {
    try {
      const response = await this.client.post<PPCOrganicComparison[]>(
        `/connections/${googleAdsConnectionId}/ppc-organic-comparison`,
        {
          gscConnectionId,
          keywords,
          dateRange,
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get PPC vs Organic comparison for a single keyword
   */
  async getKeywordComparison(
    googleAdsConnectionId: string,
    gscConnectionId: string,
    keyword: string,
    dateRange?: DateRangeConfig
  ): Promise<PPCOrganicComparison> {
    try {
      const response = await this.client.get<PPCOrganicComparison>(
        `/connections/${googleAdsConnectionId}/ppc-organic-comparison/${encodeURIComponent(keyword)}`,
        {
          params: {
            gscConnectionId,
            dateRange: dateRange ? JSON.stringify(dateRange) : undefined,
          },
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Conversion Tracking
  // ============================================================================

  /**
   * Get conversion actions for an account
   */
  async getConversionActions(connectionId: string): Promise<ConversionAction[]> {
    try {
      const response = await this.client.get<ConversionAction[]>(
        `/connections/${connectionId}/conversion-actions`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get conversion data for campaigns
   */
  async getConversionData(
    connectionId: string,
    campaignIds: string[],
    dateRange: DateRangeConfig
  ): Promise<any> {
    try {
      const response = await this.client.post(
        `/connections/${connectionId}/conversion-data`,
        {
          campaignIds,
          dateRange,
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  // ============================================================================
  // Reporting & Export
  // ============================================================================

  /**
   * Generate a report
   */
  async generateReport(
    connectionId: string,
    reportType: GoogleAdsReportType,
    dateRange: DateRangeConfig,
    filters?: GoogleAdsFilter[],
    format: 'csv' | 'excel' | 'pdf' | 'json' = 'excel'
  ): Promise<GoogleAdsReport> {
    try {
      const response = await this.client.post<GoogleAdsReport>(
        `/connections/${connectionId}/reports`,
        {
          reportType,
          dateRange,
          filters,
          format,
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get report by ID
   */
  async getReport(connectionId: string, reportId: string): Promise<GoogleAdsReport> {
    try {
      const response = await this.client.get<GoogleAdsReport>(
        `/connections/${connectionId}/reports/${reportId}`
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Download report
   */
  async downloadReport(connectionId: string, reportId: string): Promise<Blob> {
    try {
      const response = await this.client.get(
        `/connections/${connectionId}/reports/${reportId}/download`,
        {
          responseType: 'blob',
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Export campaign data
   */
  async exportCampaignData(
    connectionId: string,
    campaignIds: string[],
    dateRange: DateRangeConfig,
    format: 'csv' | 'excel' | 'json'
  ): Promise<Blob> {
    try {
      const response = await this.client.post(
        `/connections/${connectionId}/export/campaigns`,
        {
          campaignIds,
          dateRange,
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

  /**
   * Export keyword data
   */
  async exportKeywordData(
    connectionId: string,
    keywordIds: string[],
    dateRange: DateRangeConfig,
    format: 'csv' | 'excel' | 'json'
  ): Promise<Blob> {
    try {
      const response = await this.client.post(
        `/connections/${connectionId}/export/keywords`,
        {
          keywordIds,
          dateRange,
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

  /**
   * Export PPC vs Organic comparison data
   */
  async exportPPCOrganicComparison(
    googleAdsConnectionId: string,
    gscConnectionId: string,
    keywords: string[],
    dateRange: DateRangeConfig,
    format: 'csv' | 'excel'
  ): Promise<Blob> {
    try {
      const response = await this.client.post(
        `/connections/${googleAdsConnectionId}/export/ppc-organic-comparison`,
        {
          gscConnectionId,
          keywords,
          dateRange,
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
  // Utility Methods
  // ============================================================================

  /**
   * Execute a custom Google Ads query (GAQL)
   */
  async executeQuery<T = any>(
    connectionId: string,
    query: string,
    pageSize?: number
  ): Promise<GoogleAdsApiResponse<T>> {
    try {
      const response = await this.client.post<GoogleAdsApiResponse<T>>(
        `/connections/${connectionId}/query`,
        {
          query,
          pageSize: pageSize || 1000,
        }
      );
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Get account hierarchy (for manager accounts)
   */
  async getAccountHierarchy(connectionId: string): Promise<any> {
    try {
      const response = await this.client.get(`/connections/${connectionId}/hierarchy`);
      return response.data;
    } catch (error) {
      throw this.formatError(error);
    }
  }

  /**
   * Validate customer ID format
   */
  validateCustomerId(customerId: string): boolean {
    // Google Ads customer ID format: XXX-XXX-XXXX or XXXXXXXXXX
    const pattern = /^(\d{3}-\d{3}-\d{4}|\d{10})$/;
    return pattern.test(customerId);
  }

  /**
   * Format customer ID (add dashes if not present)
   */
  formatCustomerId(customerId: string): string {
    const cleaned = customerId.replace(/-/g, '');
    if (cleaned.length === 10) {
      return `${cleaned.slice(0, 3)}-${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return customerId;
  }

  /**
   * Convert micros to currency
   */
  microsToAmount(micros: number): number {
    return micros / 1000000;
  }

  /**
   * Convert currency to micros
   */
  amountToMicros(amount: number): number {
    return Math.round(amount * 1000000);
  }
}

// Export singleton instance
export const googleAdsApiService = new GoogleAdsApiService();
export default googleAdsApiService;
