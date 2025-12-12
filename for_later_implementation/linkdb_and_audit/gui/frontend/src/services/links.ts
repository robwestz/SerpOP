import { api } from './api';
import type {
  PaginatedResponse,
  FilterParams,
  Link,
  LinkStats,
  LinkPayload,
  LinkUpdatePayload,
} from '@types';

/**
 * Links Service
 * Handles all links/backlinks API calls
 * 
 * Backend endpoints:
 * - GET    /links
 * - GET    /links/{id}
 * - GET    /links/stats
 * - POST   /links (future)
 * - PUT    /links/{id} (future)
 * - DELETE /links/{id} (future)
 */
export const linksService = {
  /**
   * Get all links with filtering
   * GET /api/v1/links
   */
  getAll: async (params?: FilterParams) => {
    const { data } = await api.get<PaginatedResponse<Link>>('/links', {
      params,
    });
    return data;
  },

  /**
   * Get single link by ID
   * GET /api/v1/links/{id}
   */
  getById: async (id: number) => {
    const { data } = await api.get<Link>(`/links/${id}`);
    return data;
  },

  /**
   * Get links statistics
   * GET /api/v1/links/stats
   */
  getStats: async (filters?: FilterParams) => {
    const { data } = await api.get<LinkStats>('/links/stats', {
      params: filters,
    });
    return data;
  },

  /**
   * Create new link
   * POST /api/v1/links (future implementation)
   */
  create: async (link: LinkPayload) => {
    const { data } = await api.post<Link>('/links', link);
    return data;
  },

  /**
   * Update link
   * PUT /api/v1/links/{id} (future implementation)
   */
  update: async (id: number, link: LinkUpdatePayload) => {
    const { data } = await api.put<Link>(`/links/${id}`, link);
    return data;
  },

  /**
   * Delete link
   * DELETE /api/v1/links/{id} (future implementation)
   */
  delete: async (id: number) => {
    await api.delete(`/links/${id}`);
  },

  /**
   * Bulk delete links
   * DELETE /api/v1/links/bulk (future implementation)
   */
  bulkDelete: async (ids: number[]) => {
    await api.post('/links/bulk-delete', { ids });
  },
};
