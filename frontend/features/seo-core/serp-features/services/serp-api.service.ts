/**
 * SERP Features API Service
 * API integration for SERP feature tracking and optimization
 */

import axios, { AxiosInstance } from 'axios';
import {
  SERPFeature,
  SERPFeatureTracking,
  SERPFeatureOpportunity,
  SERPFeatureHistory,
  SERPFeatureFilter,
  SERPFeatureExport,
  SERPFeatureResponse,
  SERPFeatureTrackingResponse,
  OpportunityResponse,
  CompetitorComparisonResponse,
  OptimizationRecommendation,
  SchemaMarkup,
  CompetitorSERPComparison,
} from '../types';

class SERPAPIService {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    this.client = axios.create({
      baseURL: this.baseURL,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    });

    // Request interceptor for auth tokens
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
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
      async (error) => {
        if (error.response?.status === 401) {
          // Handle token refresh
          const refreshToken = localStorage.getItem('refresh_token');
          if (refreshToken) {
            try {
              const response = await this.refreshToken(refreshToken);
              localStorage.setItem('access_token', response.data.accessToken);
              error.config.headers.Authorization = `Bearer ${response.data.accessToken}`;
              return this.client.request(error.config);
            } catch (refreshError) {
              localStorage.removeItem('access_token');
              localStorage.removeItem('refresh_token');
              window.location.href = '/login';
            }
          }
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get SERP features for a project
   */
  async getSERPFeatures(
    projectId: string,
    filters?: SERPFeatureFilter,
    page: number = 1,
    pageSize: number = 50
  ): Promise<SERPFeatureResponse> {
    const response = await this.client.get<SERPFeatureResponse>(
      `/projects/${projectId}/serp-features`,
      {
        params: {
          ...filters,
          page,
          pageSize,
        },
      }
    );
    return response.data;
  }

  /**
   * Get SERP feature tracking for a keyword
   */
  async getSERPFeatureTracking(
    projectId: string,
    keywordId: string
  ): Promise<SERPFeatureTrackingResponse> {
    const response = await this.client.get<SERPFeatureTrackingResponse>(
      `/projects/${projectId}/keywords/${keywordId}/serp-tracking`
    );
    return response.data;
  }

  /**
   * Get SERP feature history
   */
  async getSERPFeatureHistory(
    projectId: string,
    featureId: string,
    days: number = 30
  ): Promise<SERPFeatureHistory[]> {
    const response = await this.client.get<SERPFeatureHistory[]>(
      `/projects/${projectId}/serp-features/${featureId}/history`,
      {
        params: { days },
      }
    );
    return response.data;
  }

  /**
   * Get SERP feature opportunities
   */
  async getOpportunities(
    projectId: string,
    filters?: SERPFeatureFilter,
    sortBy: string = 'opportunityScore',
    limit: number = 50
  ): Promise<OpportunityResponse> {
    const response = await this.client.get<OpportunityResponse>(
      `/projects/${projectId}/serp-opportunities`,
      {
        params: {
          ...filters,
          sortBy,
          limit,
        },
      }
    );
    return response.data;
  }

  /**
   * Get optimization recommendations for a feature
   */
  async getRecommendations(
    projectId: string,
    keywordId: string,
    featureType: string
  ): Promise<OptimizationRecommendation[]> {
    const response = await this.client.get<OptimizationRecommendation[]>(
      `/projects/${projectId}/keywords/${keywordId}/recommendations`,
      {
        params: { featureType },
      }
    );
    return response.data;
  }

  /**
   * Get competitor SERP comparison
   */
  async getCompetitorComparison(
    projectId: string,
    competitorDomains: string[],
    filters?: SERPFeatureFilter
  ): Promise<CompetitorComparisonResponse> {
    const response = await this.client.post<CompetitorComparisonResponse>(
      `/projects/${projectId}/serp-comparison`,
      {
        competitors: competitorDomains,
        filters,
      }
    );
    return response.data;
  }

  /**
   * Generate schema markup for a feature
   */
  async generateSchemaMarkup(
    projectId: string,
    keywordId: string,
    featureType: string,
    contentData: Record<string, any>
  ): Promise<SchemaMarkup> {
    const response = await this.client.post<SchemaMarkup>(
      `/projects/${projectId}/keywords/${keywordId}/schema-generator`,
      {
        featureType,
        contentData,
      }
    );
    return response.data;
  }

  /**
   * Validate schema markup
   */
  async validateSchema(
    projectId: string,
    schemaCode: string
  ): Promise<SchemaMarkup['validation']> {
    const response = await this.client.post(
      `/projects/${projectId}/schema-validator`,
      {
        schema: schemaCode,
      }
    );
    return response.data;
  }

  /**
   * Track a new SERP feature
   */
  async trackFeature(
    projectId: string,
    keywordId: string,
    featureData: Partial<SERPFeature>
  ): Promise<SERPFeature> {
    const response = await this.client.post<SERPFeature>(
      `/projects/${projectId}/serp-features`,
      {
        keywordId,
        ...featureData,
      }
    );
    return response.data;
  }

  /**
   * Update SERP feature
   */
  async updateFeature(
    projectId: string,
    featureId: string,
    updates: Partial<SERPFeature>
  ): Promise<SERPFeature> {
    const response = await this.client.patch<SERPFeature>(
      `/projects/${projectId}/serp-features/${featureId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete SERP feature tracking
   */
  async deleteFeature(projectId: string, featureId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/serp-features/${featureId}`);
  }

  /**
   * Export SERP features
   */
  async exportFeatures(
    projectId: string,
    exportConfig: SERPFeatureExport
  ): Promise<Blob> {
    const response = await this.client.post(
      `/projects/${projectId}/serp-features/export`,
      exportConfig,
      {
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Bulk import SERP features
   */
  async bulkImportFeatures(
    projectId: string,
    file: File
  ): Promise<{ imported: number; errors: string[] }> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await this.client.post(
      `/projects/${projectId}/serp-features/import`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  }

  /**
   * Get SERP feature insights
   */
  async getInsights(
    projectId: string,
    dateRange: { start: Date; end: Date }
  ): Promise<{
    topGainers: SERPFeature[];
    topLosers: SERPFeature[];
    newFeatures: SERPFeature[];
    lostFeatures: SERPFeature[];
    recommendations: string[];
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/serp-insights`,
      {
        params: {
          startDate: dateRange.start.toISOString(),
          endDate: dateRange.end.toISOString(),
        },
      }
    );
    return response.data;
  }

  /**
   * Refresh token
   */
  private async refreshToken(refreshToken: string) {
    return await this.client.post('/auth/refresh', {
      refreshToken,
    });
  }

  /**
   * Get feature distribution analytics
   */
  async getFeatureDistribution(
    projectId: string,
    filters?: SERPFeatureFilter
  ): Promise<{
    total: number;
    byType: Record<string, number>;
    byOwnership: { owned: number; competitor: number };
    byPosition: Record<string, number>;
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/serp-analytics/distribution`,
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get trending SERP features
   */
  async getTrendingFeatures(
    projectId: string,
    days: number = 30
  ): Promise<{
    trending: SERPFeature[];
    declining: SERPFeature[];
    stable: SERPFeature[];
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/serp-analytics/trending`,
      {
        params: { days },
      }
    );
    return response.data;
  }

  /**
   * Get success probability for a feature opportunity
   */
  async getSuccessProbability(
    projectId: string,
    keywordId: string,
    featureType: string
  ): Promise<{
    probability: number;
    factors: Array<{
      name: string;
      impact: number;
      current: number;
      target: number;
    }>;
    recommendations: string[];
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/keywords/${keywordId}/success-probability`,
      {
        params: { featureType },
      }
    );
    return response.data;
  }
}

// Export singleton instance
export const serpAPIService = new SERPAPIService();

// Export class for custom instances
export default SERPAPIService;
