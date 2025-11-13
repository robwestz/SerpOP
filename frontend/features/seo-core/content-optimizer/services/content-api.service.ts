/**
 * Content Optimizer API Service
 * API integration for content quality and readability optimization
 */

import axios, { AxiosInstance } from 'axios';
import {
  ContentAnalysis,
  QualityScore,
  ReadabilityAnalysis,
  ContentOptimizationResponse,
  KeywordOptimization,
  ContentStructure,
  BeforeAfterComparison,
  ContentOptimizationFilter,
  ContentExport,
} from '../types';

class ContentAPIService {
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
   * Analyze content quality
   */
  async analyzeQuality(
    projectId: string,
    data: {
      url?: string;
      content?: string;
      targetKeyword?: string;
    }
  ): Promise<QualityScore> {
    const response = await this.client.post<QualityScore>(
      `/projects/${projectId}/content/analyze-quality`,
      data
    );
    return response.data;
  }

  /**
   * Analyze readability
   */
  async analyzeReadability(
    projectId: string,
    data: {
      content: string;
      targetAudience?: string;
    }
  ): Promise<ReadabilityAnalysis> {
    const response = await this.client.post<ReadabilityAnalysis>(
      `/projects/${projectId}/content/analyze-readability`,
      data
    );
    return response.data;
  }

  /**
   * Full content optimization analysis
   */
  async analyzeContent(
    projectId: string,
    data: {
      url?: string;
      content?: string;
      targetKeyword?: string;
      targetAudience?: string;
    }
  ): Promise<ContentOptimizationResponse> {
    const response = await this.client.post<ContentOptimizationResponse>(
      `/projects/${projectId}/content/analyze`,
      data
    );
    return response.data;
  }

  /**
   * Get keyword optimization details
   */
  async analyzeKeywordOptimization(
    projectId: string,
    data: {
      content: string;
      keyword: string;
    }
  ): Promise<KeywordOptimization> {
    const response = await this.client.post<KeywordOptimization>(
      `/projects/${projectId}/content/analyze-keywords`,
      data
    );
    return response.data;
  }

  /**
   * Analyze content structure
   */
  async analyzeStructure(
    projectId: string,
    data: {
      content: string;
      html?: string;
    }
  ): Promise<ContentStructure> {
    const response = await this.client.post<ContentStructure>(
      `/projects/${projectId}/content/analyze-structure`,
      data
    );
    return response.data;
  }

  /**
   * Get content analysis by ID
   */
  async getContentAnalysis(
    projectId: string,
    analysisId: string
  ): Promise<ContentAnalysis> {
    const response = await this.client.get<ContentAnalysis>(
      `/projects/${projectId}/content-analyses/${analysisId}`
    );
    return response.data;
  }

  /**
   * Get all content analyses
   */
  async getContentAnalyses(
    projectId: string,
    filters?: ContentOptimizationFilter,
    page: number = 1,
    pageSize: number = 50
  ): Promise<{
    data: ContentAnalysis[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/content-analyses`,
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
   * Compare before/after content
   */
  async compareContent(
    projectId: string,
    data: {
      beforeContent: string;
      afterContent: string;
      keyword?: string;
    }
  ): Promise<BeforeAfterComparison> {
    const response = await this.client.post<BeforeAfterComparison>(
      `/projects/${projectId}/content/compare`,
      data
    );
    return response.data;
  }

  /**
   * Get competitor content comparison
   */
  async compareWithCompetitors(
    projectId: string,
    data: {
      content: string;
      competitorUrls: string[];
      keyword: string;
    }
  ): Promise<{
    yourScore: QualityScore;
    competitors: Array<{
      url: string;
      score: QualityScore;
    }>;
    insights: string[];
  }> {
    const response = await this.client.post(
      `/projects/${projectId}/content/compare-competitors`,
      data
    );
    return response.data;
  }

  /**
   * Get readability suggestions
   */
  async getReadabilitySuggestions(
    projectId: string,
    content: string
  ): Promise<{
    suggestions: Array<{
      type: string;
      sentence: string;
      suggestion: string;
      impact: number;
    }>;
    score: number;
  }> {
    const response = await this.client.post(
      `/projects/${projectId}/content/readability-suggestions`,
      { content }
    );
    return response.data;
  }

  /**
   * Optimize content automatically
   */
  async optimizeContent(
    projectId: string,
    data: {
      content: string;
      keyword: string;
      targetScore?: number;
      focusAreas?: string[];
    }
  ): Promise<{
    optimizedContent: string;
    changes: string[];
    scoreImprovement: number;
  }> {
    const response = await this.client.post(
      `/projects/${projectId}/content/optimize`,
      data
    );
    return response.data;
  }

  /**
   * Export content analysis
   */
  async exportAnalysis(
    projectId: string,
    analysisId: string,
    exportConfig: ContentExport
  ): Promise<Blob> {
    const response = await this.client.post(
      `/projects/${projectId}/content-analyses/${analysisId}/export`,
      exportConfig,
      {
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Save content analysis
   */
  async saveAnalysis(
    projectId: string,
    data: {
      url: string;
      title: string;
      content: string;
      qualityScore: number;
      readabilityScore: number;
      seoScore: number;
    }
  ): Promise<ContentAnalysis> {
    const response = await this.client.post<ContentAnalysis>(
      `/projects/${projectId}/content-analyses`,
      data
    );
    return response.data;
  }

  /**
   * Update content analysis
   */
  async updateAnalysis(
    projectId: string,
    analysisId: string,
    updates: Partial<ContentAnalysis>
  ): Promise<ContentAnalysis> {
    const response = await this.client.patch<ContentAnalysis>(
      `/projects/${projectId}/content-analyses/${analysisId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete content analysis
   */
  async deleteAnalysis(projectId: string, analysisId: string): Promise<void> {
    await this.client.delete(
      `/projects/${projectId}/content-analyses/${analysisId}`
    );
  }

  /**
   * Get content trends
   */
  async getContentTrends(
    projectId: string,
    days: number = 30
  ): Promise<{
    qualityTrend: Array<{ date: string; score: number }>;
    readabilityTrend: Array<{ date: string; score: number }>;
    avgScores: {
      quality: number;
      readability: number;
      seo: number;
    };
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/content/trends`,
      {
        params: { days },
      }
    );
    return response.data;
  }
}

// Export singleton instance
export const contentAPIService = new ContentAPIService();

// Export class for custom instances
export default ContentAPIService;
