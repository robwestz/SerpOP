import { api } from './api';
import type {
  DateRangeFilter,
  GrowthData,
  TopAnchor,
  AnchorDistribution,
  LinkVelocity,
  PeriodComparison,
} from '@types';

/**
 * Analysis Service
 * Handles advanced analysis and comparison API calls
 * 
 * Backend endpoints (future implementation):
 * - GET  /analysis/growth/{customer_id}
 * - POST /analysis/compare
 * - GET  /analysis/trends
 * - GET  /analysis/anchors/{customer_id}
 * - GET  /analysis/velocity/{customer_id}
 */
export const analysisService = {
  /**
   * Get growth data for specific customer
   * GET /api/v1/analysis/growth/{customer_id}
   */
  getGrowth: async (customerId: number, filters?: DateRangeFilter) => {
    const { data } = await api.get<GrowthData[]>(
      `/analysis/growth/${customerId}`,
      { params: filters }
    );
    return data;
  },

  /**
   * Compare multiple customers
   * POST /api/v1/analysis/compare
   */
  compareCustomers: async (customerIds: number[], filters?: DateRangeFilter) => {
    const { data } = await api.post('/analysis/compare', {
      customer_ids: customerIds,
      ...filters,
    });
    return data;
  },

  /**
   * Get industry trends
   * GET /api/v1/analysis/trends
   */
  getTrends: async (filters?: DateRangeFilter) => {
    const { data } = await api.get('/analysis/trends', {
      params: filters,
    });
    return data;
  },

  /**
   * Get anchor text distribution
   * GET /api/v1/analysis/anchors/{customer_id}
   */
  getAnchorDistribution: async (
    customerId: number,
    filters?: DateRangeFilter
  ) => {
    const { data } = await api.get<AnchorDistribution[]>(
      `/analysis/anchors/${customerId}`,
      { params: filters }
    );
    return data;
  },

  /**
   * Get link velocity metrics
   * GET /api/v1/analysis/velocity/{customer_id}
   */
  getLinkVelocity: async (
    customerId: number,
    filters?: DateRangeFilter
  ) => {
    const { data } = await api.get<LinkVelocity>(
      `/analysis/velocity/${customerId}`,
      { params: filters }
    );
    return data;
  },

  /**
   * Compare two time periods
   * POST /api/v1/analysis/compare-periods
   */
  comparePeriods: async (
    customerId: number,
    period1: DateRangeFilter,
    period2: DateRangeFilter
  ) => {
    const { data } = await api.post<PeriodComparison>(
      '/analysis/compare-periods',
      {
        customer_id: customerId,
        period1,
        period2,
      }
    );
    return data;
  },
};
