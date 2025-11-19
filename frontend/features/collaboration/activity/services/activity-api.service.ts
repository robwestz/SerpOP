/**
 * Activity & Audit Log API Service
 * Handles all activity and audit log related API operations
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  Activity,
  AuditLog,
  ChangeHistory,
  ActivityFilters,
  AuditLogFilters,
  ActivityFeedResponse,
  AuditLogsResponse,
  ChangeHistoryResponse,
  ActivityStatsResponse,
  ExportAuditLogsResponse,
} from '../types';

// ============================================================================
// API CLIENT
// ============================================================================

class ActivityAPIService {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    this.client = axios.create({
      baseURL: `${this.baseURL}/api/v1`,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.client.interceptors.request.use(
      (config) => {
        const token = this.getAuthToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => Promise.reject(this.handleError(error))
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth-token');
    }
    return null;
  }

  private handleError(error: AxiosError): Error {
    if (error.response) {
      const message = (error.response.data as any)?.message || 'An error occurred';
      return new Error(message);
    } else if (error.request) {
      return new Error('No response from server');
    }
    return new Error(error.message || 'Unknown error');
  }

  // ============================================================================
  // ACTIVITY FEED
  // ============================================================================

  /**
   * Get activity feed
   */
  async getActivityFeed(
    teamId: string,
    filters?: ActivityFilters
  ): Promise<ActivityFeedResponse> {
    const response = await this.client.get<ActivityFeedResponse>(
      `/teams/${teamId}/activity`,
      { params: filters }
    );
    return response.data;
  }

  /**
   * Get activity by ID
   */
  async getActivity(teamId: string, activityId: string): Promise<Activity> {
    const response = await this.client.get<Activity>(
      `/teams/${teamId}/activity/${activityId}`
    );
    return response.data;
  }

  /**
   * Get activity statistics
   */
  async getActivityStats(teamId: string): Promise<ActivityStatsResponse> {
    const response = await this.client.get<ActivityStatsResponse>(
      `/teams/${teamId}/activity/stats`
    );
    return response.data;
  }

  /**
   * Subscribe to real-time activity updates
   */
  subscribeToActivity(teamId: string, callback: (activity: Activity) => void): () => void {
    // WebSocket connection logic would go here
    // For now, return a cleanup function
    return () => {};
  }

  // ============================================================================
  // AUDIT LOGS
  // ============================================================================

  /**
   * Get audit logs with filtering and pagination
   */
  async getAuditLogs(
    teamId: string,
    filters?: AuditLogFilters
  ): Promise<AuditLogsResponse> {
    const response = await this.client.get<AuditLogsResponse>(
      `/teams/${teamId}/audit-logs`,
      { params: filters }
    );
    return response.data;
  }

  /**
   * Get audit log by ID
   */
  async getAuditLog(teamId: string, logId: string): Promise<AuditLog> {
    const response = await this.client.get<AuditLog>(
      `/teams/${teamId}/audit-logs/${logId}`
    );
    return response.data;
  }

  /**
   * Export audit logs to CSV
   */
  async exportAuditLogs(
    teamId: string,
    filters?: AuditLogFilters
  ): Promise<ExportAuditLogsResponse> {
    const response = await this.client.post<ExportAuditLogsResponse>(
      `/teams/${teamId}/audit-logs/export`,
      { filters }
    );
    return response.data;
  }

  /**
   * Download audit logs CSV
   */
  async downloadAuditLogs(teamId: string, filters?: AuditLogFilters): Promise<Blob> {
    const response = await this.client.get(`/teams/${teamId}/audit-logs/download`, {
      params: filters,
      responseType: 'blob',
    });
    return response.data;
  }

  // ============================================================================
  // CHANGE HISTORY
  // ============================================================================

  /**
   * Get change history for a resource
   */
  async getChangeHistory(
    teamId: string,
    resourceType: string,
    resourceId: string
  ): Promise<ChangeHistoryResponse> {
    const response = await this.client.get<ChangeHistoryResponse>(
      `/teams/${teamId}/change-history/${resourceType}/${resourceId}`
    );
    return response.data;
  }

  /**
   * Compare two versions of a resource
   */
  async compareVersions(
    teamId: string,
    resourceType: string,
    resourceId: string,
    version1: string,
    version2: string
  ): Promise<{ changes: any[]; diff: string }> {
    const response = await this.client.get(
      `/teams/${teamId}/change-history/${resourceType}/${resourceId}/compare`,
      {
        params: { version1, version2 },
      }
    );
    return response.data;
  }

  /**
   * Restore resource to previous version
   */
  async restoreVersion(
    teamId: string,
    resourceType: string,
    resourceId: string,
    versionId: string
  ): Promise<void> {
    await this.client.post(
      `/teams/${teamId}/change-history/${resourceType}/${resourceId}/restore`,
      { versionId }
    );
  }

  // ============================================================================
  // ADVANCED QUERIES
  // ============================================================================

  /**
   * Search activities
   */
  async searchActivities(
    teamId: string,
    query: string
  ): Promise<Activity[]> {
    const response = await this.client.get<Activity[]>(
      `/teams/${teamId}/activity/search`,
      { params: { q: query } }
    );
    return response.data;
  }

  /**
   * Get activities by user
   */
  async getActivitiesByUser(
    teamId: string,
    userId: string,
    limit?: number
  ): Promise<Activity[]> {
    const response = await this.client.get<Activity[]>(
      `/teams/${teamId}/activity/user/${userId}`,
      { params: { limit } }
    );
    return response.data;
  }

  /**
   * Get activities by resource
   */
  async getActivitiesByResource(
    teamId: string,
    resourceType: string,
    resourceId: string
  ): Promise<Activity[]> {
    const response = await this.client.get<Activity[]>(
      `/teams/${teamId}/activity/resource/${resourceType}/${resourceId}`
    );
    return response.data;
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let activityAPIServiceInstance: ActivityAPIService;

export const getActivityAPIService = (): ActivityAPIService => {
  if (!activityAPIServiceInstance) {
    activityAPIServiceInstance = new ActivityAPIService();
  }
  return activityAPIServiceInstance;
};

export default getActivityAPIService();
