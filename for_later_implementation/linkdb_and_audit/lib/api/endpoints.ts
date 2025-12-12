/**
 * API Endpoints
 * 
 * Centralized API endpoint definitions and typed request/response interfaces.
 * All backend API calls should use these endpoints.
 * 
 * @module
 */

import { apiClient, apiRequest, PaginatedResponse } from './client';

/**
 * ============================================================================
 * AUTHENTICATION ENDPOINTS
 * ============================================================================
 */

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'user' | 'readonly';
  };
}

export interface SignupRequest {
  email: string;
  password: string;
  name: string;
}

export const authEndpoints = {
  login: (data: LoginRequest) =>
    apiRequest<LoginResponse>({ method: 'POST', url: '/auth/login', data }),
  
  signup: (data: SignupRequest) =>
    apiRequest<LoginResponse>({ method: 'POST', url: '/auth/signup', data }),
  
  logout: () =>
    apiRequest({ method: 'POST', url: '/auth/logout' }),
  
  refresh: (refreshToken: string) =>
    apiRequest<{ token: string }>({ 
      method: 'POST', 
      url: '/auth/refresh', 
      data: { refreshToken } 
    }),
  
  verify: () =>
    apiRequest<LoginResponse['user']>({ method: 'GET', url: '/auth/verify' }),
};

/**
 * ============================================================================
 * CUSTOMER ENDPOINTS
 * ============================================================================
 */

export interface Customer {
  customer_id: string;
  customer_name: string;
  domain: string;
  brand: string;
  links: number;
  health: number;
  status: 'active' | 'warning' | 'danger';
  created_at: string;
  updated_at: string;
}

export const customerEndpoints = {
  list: (params?: { search?: string; status?: string }) =>
    apiRequest<Customer[]>({ method: 'GET', url: '/customers', params }),
  
  get: (customerId: string) =>
    apiRequest<Customer>({ method: 'GET', url: `/customers/${customerId}` }),
  
  create: (data: Partial<Customer>) =>
    apiRequest<Customer>({ method: 'POST', url: '/customers', data }),
  
  update: (customerId: string, data: Partial<Customer>) =>
    apiRequest<Customer>({ method: 'PATCH', url: `/customers/${customerId}`, data }),
  
  delete: (customerId: string) =>
    apiRequest({ method: 'DELETE', url: `/customers/${customerId}` }),
};

/**
 * ============================================================================
 * LINK ENDPOINTS
 * ============================================================================
 */

export interface Link {
  id: number;
  customer_id: string;
  customer_name: string;
  pub_domain: string;
  target_url: string;
  anchor_text: string;
  type: 'backlink' | 'internal' | 'external';
  status: 'active' | 'broken' | 'pending' | 'nofollow';
  published_date: string;
  domain_authority?: number;
  spam_score?: number;
  created_at: string;
  updated_at: string;
}

export interface ListLinksParams {
  customer_id?: string;
  search?: string;
  type?: string;
  status?: string;
  from_date?: string;
  to_date?: string;
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export const linkEndpoints = {
  list: (params?: ListLinksParams) =>
    apiRequest<PaginatedResponse<Link>>({ method: 'GET', url: '/links', params }),
  
  get: (linkId: number) =>
    apiRequest<Link>({ method: 'GET', url: `/links/${linkId}` }),
  
  create: (data: Partial<Link>) =>
    apiRequest<Link>({ method: 'POST', url: '/links', data }),
  
  update: (linkId: number, data: Partial<Link>) =>
    apiRequest<Link>({ method: 'PATCH', url: `/links/${linkId}`, data }),
  
  delete: (linkId: number) =>
    apiRequest({ method: 'DELETE', url: `/links/${linkId}` }),
  
  bulkDelete: (linkIds: number[]) =>
    apiRequest({ method: 'POST', url: '/links/bulk-delete', data: { ids: linkIds } }),
};

/**
 * ============================================================================
 * ANALYTICS ENDPOINTS
 * ============================================================================
 */

export interface DashboardStats {
  total_customers: number;
  total_links: number;
  average_health: number;
  new_links_30d: number;
  top_performers: Array<{
    domain: string;
    brand: string;
    links: number;
    health: number;
    growth: number;
  }>;
}

export interface AnchorAnalysis {
  distribution: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  frequency: Array<{
    anchor_text: string;
    count: number;
    percentage: number;
  }>;
  word_frequency: Array<{
    word: string;
    frequency: number;
    used_in_anchors: number;
  }>;
}

export const analyticsEndpoints = {
  dashboard: (customerId?: string) =>
    apiRequest<DashboardStats>({ 
      method: 'GET', 
      url: '/analytics/dashboard',
      params: customerId ? { customer_id: customerId } : undefined
    }),
  
  anchorAnalysis: (customerId: string, params?: { from_date?: string; to_date?: string }) =>
    apiRequest<AnchorAnalysis>({ 
      method: 'GET', 
      url: `/analytics/customers/${customerId}/anchor-analysis`,
      params
    }),
  
  temporalPatterns: (customerId: string, params?: { from_date?: string; to_date?: string }) =>
    apiRequest({ 
      method: 'GET', 
      url: `/analytics/customers/${customerId}/temporal-patterns`,
      params
    }),
  
  domainQuality: (customerId: string) =>
    apiRequest({ method: 'GET', url: `/analytics/customers/${customerId}/domain-quality` }),
};

/**
 * ============================================================================
 * ADVANCED ANALYTICS ENDPOINTS (Phase 16-20 features)
 * ============================================================================
 */

export const advancedAnalyticsEndpoints = {
  targetUrls: (customerId: string, params?: { from_date?: string; to_date?: string }) =>
    apiRequest({ 
      method: 'GET', 
      url: `/analytics/customers/${customerId}/target-urls`,
      params
    }),
  
  linkVelocity: (customerId: string, params?: { from_date?: string; to_date?: string }) =>
    apiRequest({ 
      method: 'GET', 
      url: `/analytics/customers/${customerId}/link-velocity`,
      params
    }),
  
  domainSources: (customerId: string, params?: { from_date?: string; to_date?: string }) =>
    apiRequest({ 
      method: 'GET', 
      url: `/analytics/customers/${customerId}/domain-sources`,
      params
    }),
  
  comparison: (customerId: string, period1: { from: string; to: string }, period2: { from: string; to: string }) =>
    apiRequest({ 
      method: 'GET', 
      url: `/analytics/customers/${customerId}/comparison`,
      params: {
        p1_from: period1.from,
        p1_to: period1.to,
        p2_from: period2.from,
        p2_to: period2.to
      }
    }),
};

/**
 * ============================================================================
 * EXPORT ENDPOINTS
 * ============================================================================
 */

export const exportEndpoints = {
  csv: (params: { type: 'links' | 'customers'; filters?: any }) =>
    apiClient.get('/export/csv', { params, responseType: 'blob' }),
  
  pdf: (customerId: string, reportType: string) =>
    apiClient.get(`/export/pdf/${customerId}`, { 
      params: { report_type: reportType },
      responseType: 'blob' 
    }),
};

/**
 * ============================================================================
 * EXPORT ALL
 * ============================================================================
 */

export const api = {
  auth: authEndpoints,
  customers: customerEndpoints,
  links: linkEndpoints,
  analytics: analyticsEndpoints,
  advancedAnalytics: advancedAnalyticsEndpoints,
  export: exportEndpoints,
};

export default api;
