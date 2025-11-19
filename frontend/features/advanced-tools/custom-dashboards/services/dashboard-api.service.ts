/**
 * Dashboard API Service
 * Comprehensive service for dashboard CRUD, widgets, templates, sharing, and export
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import {
  Dashboard,
  DashboardWidget,
  DashboardTemplate,
  DashboardCreateInput,
  DashboardUpdateInput,
  WidgetCreateInput,
  WidgetUpdateInput,
  ShareDashboardInput,
  ExportDashboardInput,
  DashboardResponse,
  DashboardListResponse,
  TemplateListResponse,
  ShareLinkResponse,
  ExportResponse,
  ExportFormat,
} from '../types';

// ============================================================================
// API Client Configuration
// ============================================================================

class DashboardAPIClient {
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
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          // Handle token refresh
          await this.handleUnauthorized();
        }
        return Promise.reject(error);
      }
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  private async handleUnauthorized(): Promise<void> {
    // Redirect to login or refresh token
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  private async request<T>(config: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.client.request<T>(config);
      return response.data;
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  private handleError(error: any): Error {
    if (error.response) {
      const message = error.response.data?.message || 'An error occurred';
      return new Error(message);
    } else if (error.request) {
      return new Error('Network error. Please check your connection.');
    } else {
      return new Error(error.message || 'An unexpected error occurred');
    }
  }

  // ============================================================================
  // Dashboard CRUD Operations
  // ============================================================================

  /**
   * Get all dashboards for current user
   */
  async getDashboards(params?: {
    page?: number;
    pageSize?: number;
    projectId?: string;
    isPublic?: boolean;
    isTemplate?: boolean;
    search?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<DashboardListResponse> {
    return this.request<DashboardListResponse>({
      method: 'GET',
      url: '/dashboards',
      params,
    });
  }

  /**
   * Get dashboard by ID
   */
  async getDashboard(dashboardId: string): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'GET',
      url: `/dashboards/${dashboardId}`,
    });
  }

  /**
   * Get dashboard by share token
   */
  async getDashboardByToken(token: string): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'GET',
      url: `/dashboards/shared/${token}`,
    });
  }

  /**
   * Create new dashboard
   */
  async createDashboard(
    input: DashboardCreateInput
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'POST',
      url: '/dashboards',
      data: input,
    });
  }

  /**
   * Update existing dashboard
   */
  async updateDashboard(
    dashboardId: string,
    input: DashboardUpdateInput
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'PATCH',
      url: `/dashboards/${dashboardId}`,
      data: input,
    });
  }

  /**
   * Delete dashboard
   */
  async deleteDashboard(dashboardId: string): Promise<{ message: string }> {
    return this.request<{ message: string }>({
      method: 'DELETE',
      url: `/dashboards/${dashboardId}`,
    });
  }

  /**
   * Duplicate dashboard
   */
  async duplicateDashboard(
    dashboardId: string,
    name?: string
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/duplicate`,
      data: { name },
    });
  }

  /**
   * Save dashboard layout
   */
  async saveDashboardLayout(
    dashboardId: string,
    layout: any
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'PATCH',
      url: `/dashboards/${dashboardId}/layout`,
      data: { layout },
    });
  }

  // ============================================================================
  // Widget Management
  // ============================================================================

  /**
   * Get all widgets for a dashboard
   */
  async getWidgets(dashboardId: string): Promise<{ widgets: DashboardWidget[] }> {
    return this.request<{ widgets: DashboardWidget[] }>({
      method: 'GET',
      url: `/dashboards/${dashboardId}/widgets`,
    });
  }

  /**
   * Get widget by ID
   */
  async getWidget(
    dashboardId: string,
    widgetId: string
  ): Promise<{ widget: DashboardWidget }> {
    return this.request<{ widget: DashboardWidget }>({
      method: 'GET',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}`,
    });
  }

  /**
   * Create new widget
   */
  async createWidget(
    dashboardId: string,
    input: WidgetCreateInput
  ): Promise<{ widget: DashboardWidget }> {
    return this.request<{ widget: DashboardWidget }>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/widgets`,
      data: input,
    });
  }

  /**
   * Update widget
   */
  async updateWidget(
    dashboardId: string,
    widgetId: string,
    input: WidgetUpdateInput
  ): Promise<{ widget: DashboardWidget }> {
    return this.request<{ widget: DashboardWidget }>({
      method: 'PATCH',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}`,
      data: input,
    });
  }

  /**
   * Delete widget
   */
  async deleteWidget(
    dashboardId: string,
    widgetId: string
  ): Promise<{ message: string }> {
    return this.request<{ message: string }>({
      method: 'DELETE',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}`,
    });
  }

  /**
   * Bulk update widget positions
   */
  async updateWidgetPositions(
    dashboardId: string,
    positions: Array<{ widgetId: string; position: any }>
  ): Promise<{ message: string }> {
    return this.request<{ message: string }>({
      method: 'PATCH',
      url: `/dashboards/${dashboardId}/widgets/positions`,
      data: { positions },
    });
  }

  /**
   * Duplicate widget
   */
  async duplicateWidget(
    dashboardId: string,
    widgetId: string
  ): Promise<{ widget: DashboardWidget }> {
    return this.request<{ widget: DashboardWidget }>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}/duplicate`,
    });
  }

  /**
   * Get widget data (actual data for rendering)
   */
  async getWidgetData(
    dashboardId: string,
    widgetId: string,
    params?: {
      startDate?: string;
      endDate?: string;
      filters?: Record<string, any>;
    }
  ): Promise<{ data: any }> {
    return this.request<{ data: any }>({
      method: 'GET',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}/data`,
      params,
    });
  }

  /**
   * Refresh widget data
   */
  async refreshWidgetData(
    dashboardId: string,
    widgetId: string
  ): Promise<{ data: any }> {
    return this.request<{ data: any }>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}/refresh`,
    });
  }

  // ============================================================================
  // Template Management
  // ============================================================================

  /**
   * Get all templates
   */
  async getTemplates(params?: {
    category?: string;
    featured?: boolean;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<TemplateListResponse> {
    return this.request<TemplateListResponse>({
      method: 'GET',
      url: '/dashboards/templates',
      params,
    });
  }

  /**
   * Get template by ID
   */
  async getTemplate(templateId: string): Promise<{ template: DashboardTemplate }> {
    return this.request<{ template: DashboardTemplate }>({
      method: 'GET',
      url: `/dashboards/templates/${templateId}`,
    });
  }

  /**
   * Create dashboard from template
   */
  async createFromTemplate(
    templateId: string,
    name?: string
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'POST',
      url: `/dashboards/templates/${templateId}/use`,
      data: { name },
    });
  }

  /**
   * Save dashboard as template
   */
  async saveAsTemplate(
    dashboardId: string,
    templateData: {
      name: string;
      description: string;
      category: string;
      tags?: string[];
    }
  ): Promise<{ template: DashboardTemplate }> {
    return this.request<{ template: DashboardTemplate }>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/save-as-template`,
      data: templateData,
    });
  }

  /**
   * Get template categories
   */
  async getTemplateCategories(): Promise<{ categories: any[] }> {
    return this.request<{ categories: any[] }>({
      method: 'GET',
      url: '/dashboards/templates/categories',
    });
  }

  // ============================================================================
  // Sharing & Permissions
  // ============================================================================

  /**
   * Share dashboard
   */
  async shareDashboard(input: ShareDashboardInput): Promise<ShareLinkResponse> {
    return this.request<ShareLinkResponse>({
      method: 'POST',
      url: `/dashboards/${input.dashboardId}/share`,
      data: input,
    });
  }

  /**
   * Update sharing settings
   */
  async updateSharing(
    dashboardId: string,
    settings: {
      isPublic?: boolean;
      permissions?: any[];
    }
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'PATCH',
      url: `/dashboards/${dashboardId}/sharing`,
      data: settings,
    });
  }

  /**
   * Revoke share link
   */
  async revokeShareLink(dashboardId: string): Promise<{ message: string }> {
    return this.request<{ message: string }>({
      method: 'DELETE',
      url: `/dashboards/${dashboardId}/share`,
    });
  }

  /**
   * Get share link for dashboard
   */
  async getShareLink(dashboardId: string): Promise<ShareLinkResponse> {
    return this.request<ShareLinkResponse>({
      method: 'GET',
      url: `/dashboards/${dashboardId}/share`,
    });
  }

  /**
   * Update dashboard permissions
   */
  async updatePermissions(
    dashboardId: string,
    permissions: any[]
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'PATCH',
      url: `/dashboards/${dashboardId}/permissions`,
      data: { permissions },
    });
  }

  // ============================================================================
  // Export Functionality
  // ============================================================================

  /**
   * Export dashboard to PDF
   */
  async exportToPDF(
    dashboardId: string,
    options?: {
      includeData?: boolean;
      dateRange?: { start: string; end: string };
      pageSize?: 'A4' | 'Letter' | 'Legal';
      orientation?: 'portrait' | 'landscape';
    }
  ): Promise<ExportResponse> {
    return this.request<ExportResponse>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/export/pdf`,
      data: options,
    });
  }

  /**
   * Export dashboard to PNG
   */
  async exportToPNG(
    dashboardId: string,
    options?: {
      width?: number;
      height?: number;
      scale?: number;
    }
  ): Promise<ExportResponse> {
    return this.request<ExportResponse>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/export/png`,
      data: options,
    });
  }

  /**
   * Export dashboard to JSON
   */
  async exportToJSON(dashboardId: string): Promise<ExportResponse> {
    return this.request<ExportResponse>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/export/json`,
    });
  }

  /**
   * Export widget data to CSV
   */
  async exportWidgetToCSV(
    dashboardId: string,
    widgetId: string,
    options?: {
      dateRange?: { start: string; end: string };
      filters?: Record<string, any>;
    }
  ): Promise<ExportResponse> {
    return this.request<ExportResponse>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/widgets/${widgetId}/export/csv`,
      data: options,
    });
  }

  /**
   * Generic export function
   */
  async exportDashboard(input: ExportDashboardInput): Promise<ExportResponse> {
    const { dashboardId, format, ...options } = input;

    switch (format) {
      case 'pdf':
        return this.exportToPDF(dashboardId, options);
      case 'png':
        return this.exportToPNG(dashboardId, options);
      case 'json':
        return this.exportToJSON(dashboardId);
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  // ============================================================================
  // Analytics & Metadata
  // ============================================================================

  /**
   * Track dashboard view
   */
  async trackView(dashboardId: string): Promise<void> {
    await this.request<void>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/analytics/view`,
    });
  }

  /**
   * Get dashboard analytics
   */
  async getDashboardAnalytics(
    dashboardId: string
  ): Promise<{
    views: number;
    uniqueViews: number;
    lastViewed: string;
    viewHistory: Array<{ date: string; count: number }>;
  }> {
    return this.request({
      method: 'GET',
      url: `/dashboards/${dashboardId}/analytics`,
    });
  }

  /**
   * Favorite/unfavorite dashboard
   */
  async toggleFavorite(dashboardId: string): Promise<{ isFavorite: boolean }> {
    return this.request<{ isFavorite: boolean }>({
      method: 'POST',
      url: `/dashboards/${dashboardId}/favorite`,
    });
  }

  /**
   * Get recent dashboards
   */
  async getRecentDashboards(
    limit: number = 10
  ): Promise<{ dashboards: Dashboard[] }> {
    return this.request<{ dashboards: Dashboard[] }>({
      method: 'GET',
      url: '/dashboards/recent',
      params: { limit },
    });
  }

  /**
   * Get favorite dashboards
   */
  async getFavoriteDashboards(): Promise<{ dashboards: Dashboard[] }> {
    return this.request<{ dashboards: Dashboard[] }>({
      method: 'GET',
      url: '/dashboards/favorites',
    });
  }

  // ============================================================================
  // Import/Migration
  // ============================================================================

  /**
   * Import dashboard from JSON
   */
  async importDashboard(
    data: any,
    name?: string
  ): Promise<DashboardResponse> {
    return this.request<DashboardResponse>({
      method: 'POST',
      url: '/dashboards/import',
      data: { dashboard: data, name },
    });
  }

  /**
   * Validate dashboard data
   */
  async validateDashboard(data: any): Promise<{
    valid: boolean;
    errors?: string[];
  }> {
    return this.request({
      method: 'POST',
      url: '/dashboards/validate',
      data,
    });
  }
}

// ============================================================================
// Export Singleton Instance
// ============================================================================

export const dashboardAPI = new DashboardAPIClient();

// Export class for testing/extension
export { DashboardAPIClient };
