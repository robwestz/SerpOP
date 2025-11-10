import apiClient from '../api-client';

export interface RankingFilters {
  projectId?: string;
  keywordId?: string;
  searchEngine?: 'google' | 'bing' | 'yahoo';
  deviceType?: 'desktop' | 'mobile' | 'tablet';
  location?: string;
  startDate?: Date;
  endDate?: Date;
  minPosition?: number;
  maxPosition?: number;
}

export const rankingsApi = {
  getAll: async (filters?: RankingFilters) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined) {
          params.append(key, value instanceof Date ? value.toISOString() : String(value));
        }
      });
    }
    return await apiClient.get(`/api/rankings?${params.toString()}`);
  },

  getHistory: async (keywordId: string, period: '7d' | '30d' | '90d' | '1y' = '30d', options?: {
    searchEngine?: string;
    deviceType?: string;
  }) => {
    const params = new URLSearchParams({ keywordId, period });
    if (options) {
      Object.entries(options).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }
    return await apiClient.get(`/api/rankings/history?${params.toString()}`);
  },

  getTrends: async (projectId: string, period: '7d' | '30d' | '90d' = '30d') => {
    return await apiClient.get(`/api/rankings/trends?projectId=${projectId}&period=${period}`);
  },

  getDistribution: async (projectId: string, groupBy: 'position' | 'searchIntent' = 'position') => {
    return await apiClient.get(`/api/rankings/distribution?projectId=${projectId}&groupBy=${groupBy}`);
  },

  getVolatility: async (projectId: string, period: '30d' | '90d' = '30d') => {
    return await apiClient.get(`/api/rankings/volatility?projectId=${projectId}&period=${period}`);
  },

  checkRankings: async (keywordIds: string[], options?: {
    searchEngine?: string;
    deviceType?: string;
    location?: string;
    priority?: 'low' | 'normal' | 'high';
  }) => {
    return await apiClient.post('/api/rankings/check', { keywordIds, ...options });
  },

  compareRankings: async (keywordIds: string[], period1: { start: Date; end: Date }, period2: { start: Date; end: Date }) => {
    return await apiClient.post('/api/rankings/compare', { keywordIds, period1, period2 });
  },

  getCompetitorRankings: async (projectId: string, keywordId?: string) => {
    const params = new URLSearchParams({ projectId });
    if (keywordId) params.append('keywordId', keywordId);
    return await apiClient.get(`/api/rankings/competitors?${params.toString()}`);
  },

  getSerpFeatures: async (keywordId: string, searchEngine: 'google' | 'bing' | 'yahoo' = 'google') => {
    return await apiClient.get(`/api/rankings/serp-features?keywordId=${keywordId}&searchEngine=${searchEngine}`);
  },

  analyzeSERP: async (keyword: string, searchEngine: 'google' | 'bing' | 'yahoo', location: string, deviceType: 'desktop' | 'mobile' | 'tablet') => {
    return await apiClient.post('/api/rankings/serp-analysis', { keyword, searchEngine, location, deviceType });
  },

  getForecast: async (keywordId: string, forecastDays: number = 30) => {
    return await apiClient.get(`/api/rankings/forecast?keywordId=${keywordId}&forecastDays=${forecastDays}`);
  },

  getOpportunities: async (projectId: string, type: 'quick-wins' | 'high-potential' | 'declining' = 'quick-wins') => {
    return await apiClient.get(`/api/rankings/opportunities?projectId=${projectId}&type=${type}`);
  },

  getCannibalization: async (projectId: string) => {
    return await apiClient.get(`/api/rankings/cannibalization?projectId=${projectId}`);
  },

  getShareOfVoice: async (projectId: string, competitorIds: string[]) => {
    return await apiClient.get(`/api/rankings/share-of-voice?projectId=${projectId}&competitorIds=${competitorIds.join(',')}`);
  },

  getVisibilityScore: async (projectId: string, period: '7d' | '30d' | '90d' = '30d') => {
    return await apiClient.get(`/api/rankings/visibility-score?projectId=${projectId}&period=${period}`);
  },

  export: async (projectId: string, format: 'csv' | 'xlsx' | 'json' = 'csv', period: '7d' | '30d' | '90d' | 'all' = '30d') => {
    return await apiClient.get(`/api/rankings/export?projectId=${projectId}&format=${format}&period=${period}`);
  },
};
