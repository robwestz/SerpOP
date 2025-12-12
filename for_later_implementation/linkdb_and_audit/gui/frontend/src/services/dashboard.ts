import { api } from './api';
import type { DashboardMetrics, ActivityItem, TopPublisher } from '@types';

/**
 * Dashboard Service
 * Handles dashboard overview API calls
 * 
 * Backend endpoints:
 * - GET /dashboard/metrics
 * - GET /dashboard/activity
 * - GET /dashboard/top-publishers
 */
export const dashboardService = {
  /**
   * Get dashboard overview metrics
   * GET /api/v1/dashboard/metrics
   */
  getMetrics: async () => {
    const { data } = await api.get<DashboardMetrics>('/dashboard/metrics');
    return data;
  },

  /**
   * Get recent activity feed
   * GET /api/v1/dashboard/activity
   */
  getActivity: async (limit: number = 10) => {
    const { data } = await api.get<ActivityItem[]>('/dashboard/activity', {
      params: { limit },
    });
    return data;
  },

  /**
   * Get top publishers across all customers
   * GET /api/v1/dashboard/top-publishers
   */
  getTopPublishers: async (limit: number = 10) => {
    const { data } = await api.get<TopPublisher[]>('/dashboard/top-publishers', {
      params: { limit },
    });
    return data;
  },
};
