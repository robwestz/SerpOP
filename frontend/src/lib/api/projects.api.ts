import apiClient from '../api-client';

export interface Project {
  id: string;
  name: string;
  domain: string;
  description?: string;
  targetMarket?: string;
  language?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectDto {
  name: string;
  domain: string;
  description?: string;
  targetMarket?: string;
  language?: string;
  timezone?: string;
  goals?: {
    targetTraffic?: number;
    targetKeywords?: number;
    targetConversionRate?: number;
  };
}

export interface ProjectFilters {
  isActive?: boolean;
  search?: string;
  sortBy?: 'name' | 'createdAt' | 'domain';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface ProjectStats {
  totalKeywords: number;
  averagePosition: number;
  organicTraffic: number;
  totalBacklinks: number;
  healthScore: number;
}

export const projectsApi = {
  getAll: async (filters?: ProjectFilters) => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined) {
          params.append(key, String(value));
        }
      });
    }
    return await apiClient.get<{ projects: Project[]; total: number }>(
      `/api/projects?${params.toString()}`
    );
  },

  getById: async (id: string) => {
    return await apiClient.get<Project>(`/api/projects/${id}`);
  },

  create: async (data: CreateProjectDto) => {
    return await apiClient.post<Project>('/api/projects', data);
  },

  update: async (id: string, data: Partial<CreateProjectDto>) => {
    return await apiClient.put<Project>(`/api/projects/${id}`, data);
  },

  delete: async (id: string) => {
    return await apiClient.delete(`/api/projects/${id}`);
  },

  getOverview: async (id: string) => {
    return await apiClient.get<{
      project: Project;
      stats: ProjectStats;
      recentCrawl: any;
    }>(`/api/projects/${id}/overview`);
  },

  getStats: async (id: string, period: '7d' | '30d' | '90d' = '30d') => {
    return await apiClient.get(`/api/projects/${id}/stats?period=${period}`);
  },

  getHealth: async (id: string) => {
    return await apiClient.get(`/api/projects/${id}/health`);
  },

  getTopPages: async (id: string, limit: number = 10) => {
    return await apiClient.get(`/api/projects/${id}/top-pages?limit=${limit}`);
  },

  triggerCrawl: async (id: string, config?: any) => {
    return await apiClient.post(`/api/projects/${id}/crawl`, config);
  },

  connectIntegration: async (id: string, type: string, credentials: any) => {
    return await apiClient.post(`/api/projects/${id}/integrations/${type}/connect`, credentials);
  },

  getIntegrations: async (id: string) => {
    return await apiClient.get(`/api/projects/${id}/integrations`);
  },

  addCompetitor: async (id: string, competitorData: any) => {
    return await apiClient.post(`/api/projects/${id}/competitors`, competitorData);
  },

  getCompetitors: async (id: string) => {
    return await apiClient.get(`/api/projects/${id}/competitors`);
  },

  exportData: async (id: string, format: 'json' | 'csv' | 'xlsx' = 'json') => {
    return await apiClient.get(`/api/projects/${id}/export?format=${format}`);
  },
};
