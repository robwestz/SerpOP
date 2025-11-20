import { apiClient } from '../api-client';

export interface Backlink {
  id: string;
  projectId: string;
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  sourceDomain: string;
  domainAuthority: number;
  pageAuthority: number;
  spamScore: number;
  linkType: 'dofollow' | 'nofollow';
  firstSeen: string;
  lastSeen: string;
  isActive: boolean;
  isToxic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BacklinkFilters {
  projectId?: string;
  sourceDomain?: string;
  linkType?: 'dofollow' | 'nofollow';
  minDA?: number;
  maxSpamScore?: number;
  isActive?: boolean;
  isToxic?: boolean;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface BacklinkStats {
  total: number;
  active: number;
  lost: number;
  new: number;
  dofollow: number;
  nofollow: number;
  avgDomainAuthority: number;
  avgSpamScore: number;
  totalReferringDomains: number;
  toxicBacklinks: number;
}

export interface BacklinkProfile {
  totalBacklinks: number;
  referringDomains: number;
  domainAuthority: number;
  trustFlow: number;
  citationFlow: number;
  backlinksGrowth: Array<{ date: string; count: number }>;
  topAnchorTexts: Array<{ text: string; count: number }>;
  linkTypeDistribution: { dofollow: number; nofollow: number };
  topReferringDomains: Array<{
    domain: string;
    backlinks: number;
    domainAuthority: number;
  }>;
}

export const backlinksApi = {
  async getAll(filters?: BacklinkFilters) {
    const response = await apiClient.get('/backlinks', { params: filters });
    return response.data;
  },

  async getById(id: string) {
    const response = await apiClient.get(`/backlinks/${id}`);
    return response.data;
  },

  async getStats(projectId: string, period: '7d' | '30d' | '90d' = '30d') {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/stats`, {
      params: { period },
    });
    return response.data;
  },

  async getProfile(projectId: string) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/profile`);
    return response.data;
  },

  async getNewBacklinks(projectId: string, days: number = 7) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/new`, {
      params: { days },
    });
    return response.data;
  },

  async getLostBacklinks(projectId: string, days: number = 7) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/lost`, {
      params: { days },
    });
    return response.data;
  },

  async getTopBacklinks(projectId: string, limit: number = 10) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/top`, {
      params: { limit },
    });
    return response.data;
  },

  async getToxicBacklinks(projectId: string) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/toxic`);
    return response.data;
  },

  async getAnchorText(projectId: string) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/anchor-text`);
    return response.data;
  },

  async getRefDomains(projectId: string) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/ref-domains`);
    return response.data;
  },

  async checkBacklink(id: string) {
    const response = await apiClient.post(`/backlinks/${id}/check`);
    return response.data;
  },

  async disavow(projectId: string, backlinks: string[]) {
    const response = await apiClient.post(`/backlinks/projects/${projectId}/disavow`, {
      backlinks,
    });
    return response.data;
  },

  async export(projectId: string, filters?: BacklinkFilters) {
    const response = await apiClient.get(`/backlinks/projects/${projectId}/export`, {
      params: filters,
      responseType: 'blob',
    });
    return response.data;
  },
};
