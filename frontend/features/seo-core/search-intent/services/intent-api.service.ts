/**
 * Search Intent API Service
 * API integration for search intent analysis and content optimization
 */

import axios, { AxiosInstance } from 'axios';
import {
  IntentAnalysis,
  ContentRecommendation,
  ContentBrief,
  IntentFilter,
  IntentExport,
  IntentAnalysisResponse,
  ContentRecommendationResponse,
  ContentBriefResponse,
  ContentGap,
  UserJourneyMapping,
} from '../types';

class IntentAPIService {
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
  }

  /**
   * Get intent analysis for keywords
   */
  async getIntentAnalysis(
    projectId: string,
    filters?: IntentFilter,
    page: number = 1,
    pageSize: number = 50
  ): Promise<IntentAnalysisResponse> {
    const response = await this.client.get<IntentAnalysisResponse>(
      `/projects/${projectId}/intent-analysis`,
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
   * Analyze intent for a specific keyword
   */
  async analyzeKeywordIntent(
    projectId: string,
    keywordId: string
  ): Promise<IntentAnalysis> {
    const response = await this.client.post<IntentAnalysis>(
      `/projects/${projectId}/keywords/${keywordId}/analyze-intent`
    );
    return response.data;
  }

  /**
   * Get content recommendations
   */
  async getContentRecommendations(
    projectId: string,
    filters?: IntentFilter
  ): Promise<ContentRecommendationResponse> {
    const response = await this.client.get<ContentRecommendationResponse>(
      `/projects/${projectId}/content-recommendations`,
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get content gaps
   */
  async getContentGaps(
    projectId: string,
    filters?: IntentFilter
  ): Promise<{ gaps: ContentGap[]; total: number }> {
    const response = await this.client.get(
      `/projects/${projectId}/intent-content-gaps`,
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get user journey mapping
   */
  async getUserJourneyMapping(
    projectId: string
  ): Promise<{ mappings: UserJourneyMapping[] }> {
    const response = await this.client.get(
      `/projects/${projectId}/user-journey-mapping`
    );
    return response.data;
  }

  /**
   * Generate content brief
   */
  async generateContentBrief(
    projectId: string,
    keywordId: string,
    options?: {
      format?: string;
      targetWordCount?: number;
      tone?: string;
    }
  ): Promise<ContentBrief> {
    const response = await this.client.post<ContentBrief>(
      `/projects/${projectId}/keywords/${keywordId}/content-brief`,
      options
    );
    return response.data;
  }

  /**
   * Get content brief
   */
  async getContentBrief(
    projectId: string,
    briefId: string
  ): Promise<ContentBrief> {
    const response = await this.client.get<ContentBrief>(
      `/projects/${projectId}/content-briefs/${briefId}`
    );
    return response.data;
  }

  /**
   * Update content brief
   */
  async updateContentBrief(
    projectId: string,
    briefId: string,
    updates: Partial<ContentBrief>
  ): Promise<ContentBrief> {
    const response = await this.client.patch<ContentBrief>(
      `/projects/${projectId}/content-briefs/${briefId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete content brief
   */
  async deleteContentBrief(projectId: string, briefId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/content-briefs/${briefId}`);
  }

  /**
   * Get intent examples
   */
  async getIntentExamples(
    projectId: string,
    intent: string,
    limit: number = 10
  ): Promise<Array<{
    query: string;
    volume: number;
    difficulty: number;
    confidence: number;
  }>> {
    const response = await this.client.get(
      `/projects/${projectId}/intent-examples`,
      {
        params: { intent, limit },
      }
    );
    return response.data;
  }

  /**
   * Get competitor content analysis
   */
  async getCompetitorContentAnalysis(
    projectId: string,
    keywordId: string
  ): Promise<{
    competitors: Array<{
      url: string;
      domain: string;
      title: string;
      wordCount: number;
      format: string;
      strengths: string[];
      weaknesses: string[];
      score: number;
    }>;
    insights: string[];
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/keywords/${keywordId}/competitor-content`
    );
    return response.data;
  }

  /**
   * Export intent analysis
   */
  async exportIntentAnalysis(
    projectId: string,
    exportConfig: IntentExport
  ): Promise<Blob> {
    const response = await this.client.post(
      `/projects/${projectId}/intent-analysis/export`,
      exportConfig,
      {
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Bulk analyze intents
   */
  async bulkAnalyzeIntents(
    projectId: string,
    keywordIds: string[]
  ): Promise<{
    jobId: string;
    status: 'pending' | 'processing' | 'completed' | 'failed';
  }> {
    const response = await this.client.post(
      `/projects/${projectId}/intent-analysis/bulk`,
      { keywordIds }
    );
    return response.data;
  }

  /**
   * Get intent distribution
   */
  async getIntentDistribution(
    projectId: string,
    filters?: IntentFilter
  ): Promise<{
    distribution: Array<{
      intent: string;
      count: number;
      percentage: number;
      totalVolume: number;
      averageCTR: number;
      averageConversion: number;
    }>;
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/intent-distribution`,
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get format recommendations
   */
  async getFormatRecommendations(
    projectId: string,
    keywordId: string
  ): Promise<Array<{
    format: string;
    score: number;
    reasoning: string;
    examples: string[];
  }>> {
    const response = await this.client.get(
      `/projects/${projectId}/keywords/${keywordId}/format-recommendations`
    );
    return response.data;
  }

  /**
   * Validate content against brief
   */
  async validateContent(
    projectId: string,
    briefId: string,
    content: string
  ): Promise<{
    score: number;
    passed: boolean;
    issues: Array<{
      type: string;
      severity: 'error' | 'warning' | 'info';
      message: string;
    }>;
    suggestions: string[];
  }> {
    const response = await this.client.post(
      `/projects/${projectId}/content-briefs/${briefId}/validate`,
      { content }
    );
    return response.data;
  }
}

// Export singleton instance
export const intentAPIService = new IntentAPIService();

// Export class for custom instances
export default IntentAPIService;
