import { api } from './api';
import type {
  PaginatedResponse,
  PaginationParams,
  DateRangeFilter,
  Customer,
  CustomerStats,
  CustomerAnalysis,
  Link,
} from '@types';

/**
 * Customer Service
 * Handles all customer-related API calls
 * 
 * Backend endpoints:
 * - GET  /customers
 * - GET  /customers/{id}
 * - GET  /customers/{id}/stats
 * - GET  /customers/{id}/links
 * - GET  /customers/{id}/analysis
 */
export const customerService = {
  /**
   * Get all customers with pagination
   * GET /api/v1/customers
   */
  getAll: async (params?: PaginationParams) => {
    const { data } = await api.get<PaginatedResponse<Customer>>('/customers', {
      params,
    });
    return data;
  },

  /**
   * Get single customer by ID
   * GET /api/v1/customers/{id}
   */
  getById: async (id: number) => {
    const { data } = await api.get<Customer>(`/customers/${id}`);
    return data;
  },

  /**
   * Get customer statistics
   * GET /api/v1/customers/{id}/stats
   */
  getStats: async (id: number, filters?: DateRangeFilter) => {
    const { data } = await api.get<CustomerStats>(`/customers/${id}/stats`, {
      params: filters,
    });
    return data;
  },

  /**
   * Get customer's backlinks
   * GET /api/v1/customers/{id}/links
   */
  getLinks: async (
    id: number,
    params?: PaginationParams & DateRangeFilter
  ) => {
    const { data } = await api.get<PaginatedResponse<Link>>(
      `/customers/${id}/links`,
      { params }
    );
    return data;
  },

  /**
   * Get customer analysis (growth, publishers, anchors)
   * GET /api/v1/customers/{id}/analysis
   */
  getAnalysis: async (id: number, filters?: DateRangeFilter) => {
    const { data } = await api.get<CustomerAnalysis>(
      `/customers/${id}/analysis`,
      { params: filters }
    );
    return data;
  },
};
