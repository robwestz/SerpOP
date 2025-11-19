/**
 * Admin API Service
 * Handles all admin-related API endpoints
 */

import axios, { AxiosInstance } from 'axios';
import {
  AdminUser,
  Tenant,
  PlatformMetrics,
  FeatureFlag,
  SystemHealth,
  UserFilters,
  TenantFilters,
  MetricsFilters,
  FlagFilters,
  AuditFilters,
  PaginatedResponse,
  ApiResponse,
  UserStats,
  TenantStats,
  UserActivity,
  AuditLog,
  FlagEvaluation,
  FlagUsageStats,
  Alert,
  Incident,
  BulkOperation,
  GeographicDistribution,
  CohortAnalysis,
} from '../types';

/**
 * Admin API Client
 * Singleton service for admin operations
 */
class AdminApiService {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
    this.client = axios.create({
      baseURL: `${this.baseURL}/api/admin`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for adding auth token
    this.client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Handle unauthorized access
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // ==========================================================================
  // USER MANAGEMENT ENDPOINTS
  // ==========================================================================

  /**
   * Get paginated list of users
   */
  async getUsers(filters: UserFilters): Promise<PaginatedResponse<AdminUser>> {
    const response = await this.client.get<PaginatedResponse<AdminUser>>('/users', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get user by ID
   */
  async getUser(userId: string): Promise<AdminUser> {
    const response = await this.client.get<AdminUser>(`/users/${userId}`);
    return response.data;
  }

  /**
   * Get user statistics
   */
  async getUserStats(): Promise<UserStats> {
    const response = await this.client.get<UserStats>('/users/stats');
    return response.data;
  }

  /**
   * Create new user
   */
  async createUser(data: Partial<AdminUser>): Promise<AdminUser> {
    const response = await this.client.post<AdminUser>('/users', data);
    return response.data;
  }

  /**
   * Update user
   */
  async updateUser(userId: string, data: Partial<AdminUser>): Promise<AdminUser> {
    const response = await this.client.put<AdminUser>(`/users/${userId}`, data);
    return response.data;
  }

  /**
   * Suspend user
   */
  async suspendUser(userId: string, reason?: string): Promise<AdminUser> {
    const response = await this.client.post<AdminUser>(`/users/${userId}/suspend`, {
      reason,
    });
    return response.data;
  }

  /**
   * Activate user
   */
  async activateUser(userId: string): Promise<AdminUser> {
    const response = await this.client.post<AdminUser>(`/users/${userId}/activate`);
    return response.data;
  }

  /**
   * Delete user
   */
  async deleteUser(userId: string): Promise<void> {
    await this.client.delete(`/users/${userId}`);
  }

  /**
   * Reset user password
   */
  async resetUserPassword(
    userId: string,
    sendEmail: boolean = true
  ): Promise<{ temporaryPassword?: string }> {
    const response = await this.client.post(`/users/${userId}/reset-password`, {
      sendEmail,
    });
    return response.data;
  }

  /**
   * Get user activity history
   */
  async getUserActivity(
    userId: string,
    limit: number = 50
  ): Promise<UserActivity[]> {
    const response = await this.client.get<UserActivity[]>(
      `/users/${userId}/activity`,
      {
        params: { limit },
      }
    );
    return response.data;
  }

  /**
   * Impersonate user (for support)
   */
  async impersonateUser(userId: string): Promise<{ token: string }> {
    const response = await this.client.post<{ token: string }>(
      `/users/${userId}/impersonate`
    );
    return response.data;
  }

  /**
   * Bulk user operations
   */
  async bulkUserOperation(
    operation: 'suspend' | 'activate' | 'delete',
    userIds: string[]
  ): Promise<BulkOperation> {
    const response = await this.client.post<BulkOperation>('/users/bulk', {
      operation,
      userIds,
    });
    return response.data;
  }

  // ==========================================================================
  // TENANT MANAGEMENT ENDPOINTS
  // ==========================================================================

  /**
   * Get paginated list of tenants
   */
  async getTenants(filters: TenantFilters): Promise<PaginatedResponse<Tenant>> {
    const response = await this.client.get<PaginatedResponse<Tenant>>('/tenants', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get tenant by ID
   */
  async getTenant(tenantId: string): Promise<Tenant> {
    const response = await this.client.get<Tenant>(`/tenants/${tenantId}`);
    return response.data;
  }

  /**
   * Get tenant statistics
   */
  async getTenantStats(): Promise<TenantStats> {
    const response = await this.client.get<TenantStats>('/tenants/stats');
    return response.data;
  }

  /**
   * Create new tenant
   */
  async createTenant(data: Partial<Tenant>): Promise<Tenant> {
    const response = await this.client.post<Tenant>('/tenants', data);
    return response.data;
  }

  /**
   * Update tenant
   */
  async updateTenant(tenantId: string, data: Partial<Tenant>): Promise<Tenant> {
    const response = await this.client.put<Tenant>(`/tenants/${tenantId}`, data);
    return response.data;
  }

  /**
   * Upgrade/downgrade tenant plan
   */
  async updateTenantPlan(
    tenantId: string,
    plan: string,
    customLimits?: any
  ): Promise<Tenant> {
    const response = await this.client.post<Tenant>(
      `/tenants/${tenantId}/plan`,
      {
        plan,
        customLimits,
      }
    );
    return response.data;
  }

  /**
   * Update tenant limits
   */
  async updateTenantLimits(tenantId: string, limits: any): Promise<Tenant> {
    const response = await this.client.put<Tenant>(
      `/tenants/${tenantId}/limits`,
      limits
    );
    return response.data;
  }

  /**
   * Suspend tenant
   */
  async suspendTenant(tenantId: string, reason?: string): Promise<Tenant> {
    const response = await this.client.post<Tenant>(
      `/tenants/${tenantId}/suspend`,
      {
        reason,
      }
    );
    return response.data;
  }

  /**
   * Activate tenant
   */
  async activateTenant(tenantId: string): Promise<Tenant> {
    const response = await this.client.post<Tenant>(
      `/tenants/${tenantId}/activate`
    );
    return response.data;
  }

  /**
   * Delete tenant
   */
  async deleteTenant(tenantId: string): Promise<void> {
    await this.client.delete(`/tenants/${tenantId}`);
  }

  /**
   * Get tenant usage details
   */
  async getTenantUsage(tenantId: string): Promise<any> {
    const response = await this.client.get(`/tenants/${tenantId}/usage`);
    return response.data;
  }

  // ==========================================================================
  // ANALYTICS ENDPOINTS
  // ==========================================================================

  /**
   * Get platform metrics
   */
  async getPlatformMetrics(filters: MetricsFilters): Promise<PlatformMetrics> {
    const response = await this.client.get<PlatformMetrics>('/analytics/metrics', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get user analytics
   */
  async getUserAnalytics(filters: MetricsFilters): Promise<any> {
    const response = await this.client.get('/analytics/users', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get revenue analytics
   */
  async getRevenueAnalytics(filters: MetricsFilters): Promise<any> {
    const response = await this.client.get('/analytics/revenue', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get usage analytics
   */
  async getUsageAnalytics(filters: MetricsFilters): Promise<any> {
    const response = await this.client.get('/analytics/usage', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get geographic distribution
   */
  async getGeographicDistribution(
    filters: MetricsFilters
  ): Promise<GeographicDistribution[]> {
    const response = await this.client.get<GeographicDistribution[]>(
      '/analytics/geographic',
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get cohort analysis
   */
  async getCohortAnalysis(filters: MetricsFilters): Promise<CohortAnalysis[]> {
    const response = await this.client.get<CohortAnalysis[]>(
      '/analytics/cohorts',
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Get funnel analytics
   */
  async getFunnelAnalytics(filters: MetricsFilters): Promise<any> {
    const response = await this.client.get('/analytics/funnel', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Export analytics data
   */
  async exportAnalytics(
    type: string,
    filters: MetricsFilters,
    format: 'csv' | 'xlsx' | 'json' = 'csv'
  ): Promise<Blob> {
    const response = await this.client.get(`/analytics/export/${type}`, {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  }

  // ==========================================================================
  // FEATURE FLAG ENDPOINTS
  // ==========================================================================

  /**
   * Get all feature flags
   */
  async getFeatureFlags(filters: FlagFilters): Promise<FeatureFlag[]> {
    const response = await this.client.get<FeatureFlag[]>('/feature-flags', {
      params: filters,
    });
    return response.data;
  }

  /**
   * Get feature flag by ID
   */
  async getFeatureFlag(flagId: string): Promise<FeatureFlag> {
    const response = await this.client.get<FeatureFlag>(
      `/feature-flags/${flagId}`
    );
    return response.data;
  }

  /**
   * Create feature flag
   */
  async createFeatureFlag(data: Partial<FeatureFlag>): Promise<FeatureFlag> {
    const response = await this.client.post<FeatureFlag>('/feature-flags', data);
    return response.data;
  }

  /**
   * Update feature flag
   */
  async updateFeatureFlag(
    flagId: string,
    data: Partial<FeatureFlag>
  ): Promise<FeatureFlag> {
    const response = await this.client.put<FeatureFlag>(
      `/feature-flags/${flagId}`,
      data
    );
    return response.data;
  }

  /**
   * Delete feature flag
   */
  async deleteFeatureFlag(flagId: string): Promise<void> {
    await this.client.delete(`/feature-flags/${flagId}`);
  }

  /**
   * Toggle feature flag
   */
  async toggleFeatureFlag(flagId: string, enabled: boolean): Promise<FeatureFlag> {
    const response = await this.client.patch<FeatureFlag>(
      `/feature-flags/${flagId}/toggle`,
      {
        enabled,
      }
    );
    return response.data;
  }

  /**
   * Evaluate feature flag for user
   */
  async evaluateFeatureFlag(
    flagKey: string,
    userId: string,
    context?: Record<string, any>
  ): Promise<FlagEvaluation> {
    const response = await this.client.post<FlagEvaluation>(
      `/feature-flags/evaluate/${flagKey}`,
      {
        userId,
        context,
      }
    );
    return response.data;
  }

  /**
   * Get feature flag usage statistics
   */
  async getFeatureFlagStats(flagId: string): Promise<FlagUsageStats> {
    const response = await this.client.get<FlagUsageStats>(
      `/feature-flags/${flagId}/stats`
    );
    return response.data;
  }

  /**
   * Bulk update feature flags
   */
  async bulkUpdateFeatureFlags(
    updates: Array<{ id: string; enabled: boolean }>
  ): Promise<FeatureFlag[]> {
    const response = await this.client.post<FeatureFlag[]>(
      '/feature-flags/bulk-update',
      {
        updates,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // SYSTEM HEALTH ENDPOINTS
  // ==========================================================================

  /**
   * Get overall system health
   */
  async getSystemHealth(): Promise<SystemHealth> {
    const response = await this.client.get<SystemHealth>('/health');
    return response.data;
  }

  /**
   * Get service status
   */
  async getServiceStatus(serviceName: string): Promise<any> {
    const response = await this.client.get(`/health/services/${serviceName}`);
    return response.data;
  }

  /**
   * Get system metrics
   */
  async getSystemMetrics(timeRange?: string): Promise<any> {
    const response = await this.client.get('/health/metrics', {
      params: { timeRange },
    });
    return response.data;
  }

  /**
   * Get active alerts
   */
  async getAlerts(status?: string): Promise<Alert[]> {
    const response = await this.client.get<Alert[]>('/health/alerts', {
      params: { status },
    });
    return response.data;
  }

  /**
   * Acknowledge alert
   */
  async acknowledgeAlert(alertId: string): Promise<Alert> {
    const response = await this.client.post<Alert>(
      `/health/alerts/${alertId}/acknowledge`
    );
    return response.data;
  }

  /**
   * Resolve alert
   */
  async resolveAlert(alertId: string, resolution?: string): Promise<Alert> {
    const response = await this.client.post<Alert>(
      `/health/alerts/${alertId}/resolve`,
      {
        resolution,
      }
    );
    return response.data;
  }

  /**
   * Get incidents
   */
  async getIncidents(status?: string): Promise<Incident[]> {
    const response = await this.client.get<Incident[]>('/health/incidents', {
      params: { status },
    });
    return response.data;
  }

  /**
   * Create incident
   */
  async createIncident(data: Partial<Incident>): Promise<Incident> {
    const response = await this.client.post<Incident>('/health/incidents', data);
    return response.data;
  }

  /**
   * Update incident
   */
  async updateIncident(
    incidentId: string,
    data: Partial<Incident>
  ): Promise<Incident> {
    const response = await this.client.put<Incident>(
      `/health/incidents/${incidentId}`,
      data
    );
    return response.data;
  }

  /**
   * Add incident update
   */
  async addIncidentUpdate(
    incidentId: string,
    message: string,
    status?: string
  ): Promise<Incident> {
    const response = await this.client.post<Incident>(
      `/health/incidents/${incidentId}/updates`,
      {
        message,
        status,
      }
    );
    return response.data;
  }

  // ==========================================================================
  // AUDIT LOG ENDPOINTS
  // ==========================================================================

  /**
   * Get audit logs
   */
  async getAuditLogs(filters: AuditFilters): Promise<PaginatedResponse<AuditLog>> {
    const response = await this.client.get<PaginatedResponse<AuditLog>>(
      '/audit-logs',
      {
        params: filters,
      }
    );
    return response.data;
  }

  /**
   * Export audit logs
   */
  async exportAuditLogs(
    filters: AuditFilters,
    format: 'csv' | 'json' = 'csv'
  ): Promise<Blob> {
    const response = await this.client.get('/audit-logs/export', {
      params: { ...filters, format },
      responseType: 'blob',
    });
    return response.data;
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  /**
   * Health check
   */
  async healthCheck(): Promise<{ status: string }> {
    const response = await this.client.get<{ status: string }>('/ping');
    return response.data;
  }

  /**
   * Get admin permissions
   */
  async getAdminPermissions(): Promise<string[]> {
    const response = await this.client.get<string[]>('/permissions');
    return response.data;
  }
}

// Export singleton instance
export const adminApiService = new AdminApiService();
export default adminApiService;
