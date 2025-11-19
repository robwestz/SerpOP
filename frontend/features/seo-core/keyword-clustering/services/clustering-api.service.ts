/**
 * Keyword Clustering API Service
 * API integration for keyword clustering and topic analysis
 */

import axios, { AxiosInstance } from 'axios';
import {
  KeywordCluster,
  Topic,
  ClusterFilter,
  TopicFilter,
  ClusteringConfig,
  ClusterMergeRequest,
  ClusterSplitRequest,
  KeywordMoveRequest,
  ClusterExport,
  ClusterResponse,
  TopicResponse,
  SimilarityMatrixResponse,
  ClusteringJobResponse,
  NetworkGraph,
  TopicMapping,
  SimilarityScore,
} from '../types';

class ClusteringAPIService {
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
   * Get keyword clusters
   */
  async getClusters(
    projectId: string,
    filters?: ClusterFilter,
    page: number = 1,
    pageSize: number = 50
  ): Promise<ClusterResponse> {
    const response = await this.client.get<ClusterResponse>(
      `/projects/${projectId}/keyword-clusters`,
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
   * Get single cluster
   */
  async getCluster(projectId: string, clusterId: string): Promise<KeywordCluster> {
    const response = await this.client.get<KeywordCluster>(
      `/projects/${projectId}/keyword-clusters/${clusterId}`
    );
    return response.data;
  }

  /**
   * Create keyword cluster
   */
  async createCluster(
    projectId: string,
    data: {
      name: string;
      keywordIds: string[];
      method: string;
      color?: string;
    }
  ): Promise<KeywordCluster> {
    const response = await this.client.post<KeywordCluster>(
      `/projects/${projectId}/keyword-clusters`,
      data
    );
    return response.data;
  }

  /**
   * Update cluster
   */
  async updateCluster(
    projectId: string,
    clusterId: string,
    updates: Partial<KeywordCluster>
  ): Promise<KeywordCluster> {
    const response = await this.client.patch<KeywordCluster>(
      `/projects/${projectId}/keyword-clusters/${clusterId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete cluster
   */
  async deleteCluster(projectId: string, clusterId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/keyword-clusters/${clusterId}`);
  }

  /**
   * Auto-cluster keywords
   */
  async autoCluster(
    projectId: string,
    config: ClusteringConfig
  ): Promise<ClusteringJobResponse> {
    const response = await this.client.post<ClusteringJobResponse>(
      `/projects/${projectId}/keyword-clusters/auto-cluster`,
      config
    );
    return response.data;
  }

  /**
   * Get clustering job status
   */
  async getClusteringJobStatus(
    projectId: string,
    jobId: string
  ): Promise<ClusteringJobResponse> {
    const response = await this.client.get<ClusteringJobResponse>(
      `/projects/${projectId}/clustering-jobs/${jobId}`
    );
    return response.data;
  }

  /**
   * Merge clusters
   */
  async mergeClusters(
    projectId: string,
    request: ClusterMergeRequest
  ): Promise<KeywordCluster> {
    const response = await this.client.post<KeywordCluster>(
      `/projects/${projectId}/keyword-clusters/merge`,
      request
    );
    return response.data;
  }

  /**
   * Split cluster
   */
  async splitCluster(
    projectId: string,
    request: ClusterSplitRequest
  ): Promise<KeywordCluster[]> {
    const response = await this.client.post<KeywordCluster[]>(
      `/projects/${projectId}/keyword-clusters/split`,
      request
    );
    return response.data;
  }

  /**
   * Move keyword between clusters
   */
  async moveKeyword(
    projectId: string,
    request: KeywordMoveRequest
  ): Promise<{ from: KeywordCluster; to: KeywordCluster }> {
    const response = await this.client.post(
      `/projects/${projectId}/keyword-clusters/move-keyword`,
      request
    );
    return response.data;
  }

  /**
   * Get similarity matrix
   */
  async getSimilarityMatrix(
    projectId: string,
    keywordIds?: string[]
  ): Promise<SimilarityMatrixResponse> {
    const response = await this.client.post<SimilarityMatrixResponse>(
      `/projects/${projectId}/keyword-similarity`,
      { keywordIds }
    );
    return response.data;
  }

  /**
   * Get network graph data
   */
  async getNetworkGraph(
    projectId: string,
    filters?: ClusterFilter
  ): Promise<NetworkGraph> {
    const response = await this.client.get<NetworkGraph>(
      `/projects/${projectId}/keyword-network`,
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get topics
   */
  async getTopics(
    projectId: string,
    filters?: TopicFilter,
    page: number = 1,
    pageSize: number = 50
  ): Promise<TopicResponse> {
    const response = await this.client.get<TopicResponse>(
      `/projects/${projectId}/topics`,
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
   * Get single topic
   */
  async getTopic(projectId: string, topicId: string): Promise<Topic> {
    const response = await this.client.get<Topic>(
      `/projects/${projectId}/topics/${topicId}`
    );
    return response.data;
  }

  /**
   * Create topic
   */
  async createTopic(
    projectId: string,
    data: {
      name: string;
      description?: string;
      clusterIds?: string[];
    }
  ): Promise<Topic> {
    const response = await this.client.post<Topic>(
      `/projects/${projectId}/topics`,
      data
    );
    return response.data;
  }

  /**
   * Update topic
   */
  async updateTopic(
    projectId: string,
    topicId: string,
    updates: Partial<Topic>
  ): Promise<Topic> {
    const response = await this.client.patch<Topic>(
      `/projects/${projectId}/topics/${topicId}`,
      updates
    );
    return response.data;
  }

  /**
   * Delete topic
   */
  async deleteTopic(projectId: string, topicId: string): Promise<void> {
    await this.client.delete(`/projects/${projectId}/topics/${topicId}`);
  }

  /**
   * Get topic mapping
   */
  async getTopicMapping(
    projectId: string,
    topicId: string
  ): Promise<TopicMapping> {
    const response = await this.client.get<TopicMapping>(
      `/projects/${projectId}/topics/${topicId}/mapping`
    );
    return response.data;
  }

  /**
   * Identify new topics
   */
  async identifyTopics(projectId: string): Promise<Topic[]> {
    const response = await this.client.post<Topic[]>(
      `/projects/${projectId}/topics/identify`
    );
    return response.data;
  }

  /**
   * Get content gaps
   */
  async getContentGaps(
    projectId: string,
    topicId?: string
  ): Promise<{
    gaps: Array<{
      topicId: string;
      topicName: string;
      missingKeywords: number;
      opportunityScore: number;
      estimatedTraffic: number;
    }>;
    total: number;
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/content-gaps`,
      {
        params: { topicId },
      }
    );
    return response.data;
  }

  /**
   * Calculate topical authority
   */
  async calculateTopicalAuthority(
    projectId: string,
    topicId: string
  ): Promise<{
    score: number;
    factors: Array<{
      name: string;
      value: number;
      weight: number;
      contribution: number;
    }>;
    recommendations: string[];
  }> {
    const response = await this.client.get(
      `/projects/${projectId}/topics/${topicId}/authority`
    );
    return response.data;
  }

  /**
   * Export clusters
   */
  async exportClusters(
    projectId: string,
    exportConfig: ClusterExport
  ): Promise<Blob> {
    const response = await this.client.post(
      `/projects/${projectId}/keyword-clusters/export`,
      exportConfig,
      {
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Get cluster suggestions
   */
  async getClusterSuggestions(
    projectId: string,
    keywordId: string
  ): Promise<
    Array<{
      cluster: KeywordCluster;
      similarity: number;
      reason: string;
    }>
  > {
    const response = await this.client.get(
      `/projects/${projectId}/keywords/${keywordId}/cluster-suggestions`
    );
    return response.data;
  }

  /**
   * Get related keywords
   */
  async getRelatedKeywords(
    projectId: string,
    clusterId: string,
    limit: number = 20
  ): Promise<Array<{
    keyword: string;
    searchVolume: number;
    difficulty: number;
    similarity: number;
    intent: string;
  }>> {
    const response = await this.client.get(
      `/projects/${projectId}/keyword-clusters/${clusterId}/related`,
      {
        params: { limit },
      }
    );
    return response.data;
  }

  /**
   * Optimize cluster structure
   */
  async optimizeClusterStructure(
    projectId: string
  ): Promise<{
    suggestions: Array<{
      type: 'merge' | 'split' | 'move';
      clusters: string[];
      reason: string;
      impact: number;
    }>;
  }> {
    const response = await this.client.post(
      `/projects/${projectId}/keyword-clusters/optimize`
    );
    return response.data;
  }
}

// Export singleton instance
export const clusteringAPIService = new ClusteringAPIService();

// Export class for custom instances
export default ClusteringAPIService;
