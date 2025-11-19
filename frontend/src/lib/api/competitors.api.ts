import { apiClient } from '../api-client';

export interface Competitor {
  id: string;
  projectId: string;
  domain: string;
  name: string;
  description?: string;
  status: 'active' | 'inactive';
  addedAt: string;
  lastUpdated: string;
}

export interface CompetitorMetrics {
  domain: string;
  domainAuthority: number;
  organicTraffic: number;
  organicKeywords: number;
  backlinks: number;
  referringDomains: number;
  avgPosition: number;
  visibility: number;
  trafficValue: number;
  topKeywords: Array<{
    keyword: string;
    position: number;
    searchVolume: number;
  }>;
}

export interface KeywordOverlap {
  shared: number;
  onlyYours: number;
  onlyCompetitor: number;
  sharedKeywords: Array<{
    keyword: string;
    yourPosition: number;
    competitorPosition: number;
    searchVolume: number;
  }>;
}

export interface KeywordGap {
  opportunities: Array<{
    keyword: string;
    competitorPosition: number;
    searchVolume: number;
    difficulty: number;
    estimatedTraffic: number;
  }>;
  totalOpportunities: number;
  estimatedTrafficGain: number;
}

export interface AddCompetitorDto {
  projectId: string;
  domain: string;
  name?: string;
  description?: string;
}

export const competitorsApi = {
  async getAll(projectId: string) {
    const response = await apiClient.get(`/competitors/projects/${projectId}`);
    return response.data;
  },

  async getById(id: string) {
    const response = await apiClient.get(`/competitors/${id}`);
    return response.data;
  },

  async add(data: AddCompetitorDto) {
    const response = await apiClient.post('/competitors', data);
    return response.data;
  },

  async remove(id: string) {
    const response = await apiClient.delete(`/competitors/${id}`);
    return response.data;
  },

  async update(id: string, data: Partial<AddCompetitorDto>) {
    const response = await apiClient.patch(`/competitors/${id}`, data);
    return response.data;
  },

  async getMetrics(id: string, period: '7d' | '30d' | '90d' = '30d') {
    const response = await apiClient.get(`/competitors/${id}/metrics`, {
      params: { period },
    });
    return response.data;
  },

  async getOverlap(projectId: string, competitorId: string) {
    const response = await apiClient.get(
      `/competitors/projects/${projectId}/overlap/${competitorId}`
    );
    return response.data;
  },

  async getGapAnalysis(projectId: string, competitorId: string) {
    const response = await apiClient.get(
      `/competitors/projects/${projectId}/gap/${competitorId}`
    );
    return response.data;
  },

  async getBacklinkComparison(projectId: string, competitorId: string) {
    const response = await apiClient.get(
      `/competitors/projects/${projectId}/backlinks/${competitorId}`
    );
    return response.data;
  },

  async getContentGap(projectId: string, competitorId: string) {
    const response = await apiClient.get(
      `/competitors/projects/${projectId}/content-gap/${competitorId}`
    );
    return response.data;
  },

  async getRankingComparison(
    projectId: string,
    competitorId: string,
    period: '7d' | '30d' | '90d' = '30d'
  ) {
    const response = await apiClient.get(
      `/competitors/projects/${projectId}/rankings/${competitorId}`,
      { params: { period } }
    );
    return response.data;
  },

  async getMarketShare(projectId: string) {
    const response = await apiClient.get(`/competitors/projects/${projectId}/market-share`);
    return response.data;
  },

  async getBenchmark(projectId: string) {
    const response = await apiClient.get(`/competitors/projects/${projectId}/benchmark`);
    return response.data;
  },

  async refresh(id: string) {
    const response = await apiClient.post(`/competitors/${id}/refresh`);
    return response.data;
  },

  async bulkAdd(projectId: string, domains: string[]) {
    const response = await apiClient.post(`/competitors/projects/${projectId}/bulk`, {
      domains,
    });
    return response.data;
  },
};
