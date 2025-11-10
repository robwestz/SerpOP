import apiClient from '../api-client';

export interface Keyword {
  id: string;
  keyword: string;
  projectId: string;
  searchVolume?: number;
  difficulty?: number;
  cpc?: number;
  competition?: number;
  searchIntent?: 'informational' | 'navigational' | 'transactional' | 'commercial';
  currentPosition?: number;
  previousPosition?: number;
  targetUrl?: string;
  tags?: string[];
  groupId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateKeywordDto {
  projectId: string;
  keyword: string;
  targetUrl?: string;
  searchIntent?: string;
  tags?: string[];
  groupId?: string;
}

export interface KeywordFilters {
  projectId?: string;
  search?: string;
  searchIntent?: string;
  tags?: string[];
  minPosition?: number;
  maxPosition?: number;
  minVolume?: number;
  maxVolume?: number;
  minDifficulty?: number;
  maxDifficulty?: number;
  groupId?: string;
  sortBy?: 'keyword' | 'searchVolume' | 'difficulty' | 'currentPosition' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export const keywordsApi = {
  getAll: async (filters?: KeywordFilters) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined) {
          if (Array.isArray(value)) {
            value.forEach(v => params.append(key, String(v)));
          } else {
            params.append(key, String(value));
          }
        }
      });
    }
    return await apiClient.get<{ keywords: Keyword[]; total: number }>(
      `/api/keywords?${params.toString()}`
    );
  },

  getById: async (id: string) => {
    return await apiClient.get<Keyword>(`/api/keywords/${id}`);
  },

  create: async (data: CreateKeywordDto) => {
    return await apiClient.post<Keyword>('/api/keywords', data);
  },

  bulkImport: async (projectId: string, keywords: Array<{ keyword: string; targetUrl?: string; tags?: string[] }>) => {
    return await apiClient.post<{ imported: number; duplicate: number; failed: number }>(
      '/api/keywords/bulk',
      { projectId, keywords }
    );
  },

  update: async (id: string, data: Partial<CreateKeywordDto>) => {
    return await apiClient.put<Keyword>(`/api/keywords/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/api/keywords/${id}`);
  },

  bulkDelete: async (ids: string[]) => {
    return await apiClient.post('/api/keywords/bulk-delete', { ids });
  },

  getRankingHistory: async (id: string, period: '7d' | '30d' | '90d' | '1y' = '30d') => {
    return await apiClient.get(`/api/keywords/${id}/rankings?period=${period}`);
  },

  checkRanking: async (id: string, options?: {
    searchEngine?: 'google' | 'bing' | 'yahoo';
    deviceType?: 'desktop' | 'mobile' | 'tablet';
    location?: string;
  }) => {
    return await apiClient.post(`/api/keywords/${id}/check-ranking`, options);
  },

  getSuggestions: async (id: string, type: 'related' | 'questions' | 'longtail' = 'related') => {
    return await apiClient.get(`/api/keywords/${id}/suggestions?type=${type}`);
  },

  getDifficulty: async (id: string) => {
    return await apiClient.get(`/api/keywords/${id}/difficulty`);
  },

  getIntent: async (id: string) => {
    return await apiClient.get(`/api/keywords/${id}/intent`);
  },

  research: async (seedKeyword: string, projectId: string) => {
    return await apiClient.post('/api/keywords/research', { seedKeyword, projectId });
  },

  createGroup: async (name: string, projectId: string, keywordIds: string[]) => {
    return await apiClient.post('/api/keywords/groups', { name, projectId, keywordIds });
  },

  getGroups: async (projectId: string) => {
    return await apiClient.get(`/api/keywords/groups?projectId=${projectId}`);
  },

  addTags: async (keywordIds: string[], tags: string[]) => {
    return await apiClient.post('/api/keywords/add-tags', { keywordIds, tags });
  },

  removeTags: async (keywordIds: string[], tags: string[]) => {
    return await apiClient.post('/api/keywords/remove-tags', { keywordIds, tags });
  },

  export: async (projectId: string, format: 'csv' | 'xlsx' | 'json' = 'csv') => {
    return await apiClient.get(`/api/keywords/export?projectId=${projectId}&format=${format}`);
  },
};
