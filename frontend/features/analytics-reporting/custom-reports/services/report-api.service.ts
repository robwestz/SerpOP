/**
 * Custom Report API Service
 *
 * Provides comprehensive API integration for the report builder system.
 * Handles all CRUD operations, data fetching, and export functionality.
 */

import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import type {
  Report,
  CreateReportRequest,
  UpdateReportRequest,
  ListReportsRequest,
  ListReportsResponse,
  ExecuteReportRequest,
  ExecuteReportResponse,
  ReportTemplate,
  WidgetData,
  ReportValidation,
  ReportData,
  Widget,
} from '../types';

// ============================================================================
// API CLIENT CONFIGURATION
// ============================================================================

class ReportAPIService {
  private client: AxiosInstance;
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
    this.client = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor for auth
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

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Handle unauthorized
          this.handleUnauthorized();
        }
        return Promise.reject(this.normalizeError(error));
      }
    );
  }

  private getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('auth_token');
    }
    return null;
  }

  private handleUnauthorized(): void {
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  }

  private normalizeError(error: any): Error {
    if (error.response?.data?.message) {
      return new Error(error.response.data.message);
    }
    if (error.message) {
      return new Error(error.message);
    }
    return new Error('An unexpected error occurred');
  }

  // ============================================================================
  // REPORT CRUD OPERATIONS
  // ============================================================================

  /**
   * Create a new custom report
   */
  async createReport(data: CreateReportRequest): Promise<Report> {
    const response = await this.client.post<Report>('/reports', data);
    return response.data;
  }

  /**
   * Get a report by ID
   */
  async getReport(reportId: string): Promise<Report> {
    const response = await this.client.get<Report>(`/reports/${reportId}`);
    return response.data;
  }

  /**
   * Update an existing report
   */
  async updateReport(reportId: string, data: UpdateReportRequest): Promise<Report> {
    const response = await this.client.put<Report>(`/reports/${reportId}`, data);
    return response.data;
  }

  /**
   * Delete a report
   */
  async deleteReport(reportId: string): Promise<void> {
    await this.client.delete(`/reports/${reportId}`);
  }

  /**
   * List reports with filtering and pagination
   */
  async listReports(params?: ListReportsRequest): Promise<ListReportsResponse> {
    const response = await this.client.get<ListReportsResponse>('/reports', { params });
    return response.data;
  }

  /**
   * Duplicate a report
   */
  async duplicateReport(reportId: string, name?: string): Promise<Report> {
    const response = await this.client.post<Report>(`/reports/${reportId}/duplicate`, {
      name: name || `Copy of ${reportId}`,
    });
    return response.data;
  }

  /**
   * Archive a report (soft delete)
   */
  async archiveReport(reportId: string): Promise<void> {
    await this.client.post(`/reports/${reportId}/archive`);
  }

  /**
   * Restore an archived report
   */
  async restoreReport(reportId: string): Promise<Report> {
    const response = await this.client.post<Report>(`/reports/${reportId}/restore`);
    return response.data;
  }

  // ============================================================================
  // REPORT EXECUTION & DATA
  // ============================================================================

  /**
   * Execute a report and get data
   */
  async executeReport(request: ExecuteReportRequest): Promise<ExecuteReportResponse> {
    const response = await this.client.post<ExecuteReportResponse>(
      `/reports/${request.reportId}/execute`,
      request
    );
    return response.data;
  }

  /**
   * Get data for a specific widget
   */
  async getWidgetData(reportId: string, widgetId: string): Promise<WidgetData> {
    const response = await this.client.get<WidgetData>(
      `/reports/${reportId}/widgets/${widgetId}/data`
    );
    return response.data;
  }

  /**
   * Refresh widget data
   */
  async refreshWidgetData(
    reportId: string,
    widgetId: string,
    filters?: Record<string, any>
  ): Promise<WidgetData> {
    const response = await this.client.post<WidgetData>(
      `/reports/${reportId}/widgets/${widgetId}/refresh`,
      { filters }
    );
    return response.data;
  }

  /**
   * Get full report data
   */
  async getReportData(reportId: string, filters?: Record<string, any>): Promise<ReportData> {
    const response = await this.client.post<ReportData>(`/reports/${reportId}/data`, {
      filters,
    });
    return response.data;
  }

  // ============================================================================
  // WIDGET OPERATIONS
  // ============================================================================

  /**
   * Add a widget to a report
   */
  async addWidget(reportId: string, widget: Omit<Widget, 'id'>): Promise<Widget> {
    const response = await this.client.post<Widget>(
      `/reports/${reportId}/widgets`,
      widget
    );
    return response.data;
  }

  /**
   * Update a widget
   */
  async updateWidget(
    reportId: string,
    widgetId: string,
    widget: Partial<Widget>
  ): Promise<Widget> {
    const response = await this.client.put<Widget>(
      `/reports/${reportId}/widgets/${widgetId}`,
      widget
    );
    return response.data;
  }

  /**
   * Delete a widget
   */
  async deleteWidget(reportId: string, widgetId: string): Promise<void> {
    await this.client.delete(`/reports/${reportId}/widgets/${widgetId}`);
  }

  /**
   * Reorder widgets
   */
  async reorderWidgets(reportId: string, widgetOrder: string[]): Promise<void> {
    await this.client.put(`/reports/${reportId}/widgets/reorder`, {
      widgetOrder,
    });
  }

  /**
   * Bulk update widget positions
   */
  async updateWidgetPositions(
    reportId: string,
    positions: Array<{ widgetId: string; x: number; y: number; w: number; h: number }>
  ): Promise<void> {
    await this.client.put(`/reports/${reportId}/widgets/positions`, {
      positions,
    });
  }

  // ============================================================================
  // TEMPLATE OPERATIONS
  // ============================================================================

  /**
   * List available templates
   */
  async listTemplates(params?: {
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ templates: ReportTemplate[]; total: number }> {
    const response = await this.client.get('/reports/templates', { params });
    return response.data;
  }

  /**
   * Get a template by ID
   */
  async getTemplate(templateId: string): Promise<ReportTemplate> {
    const response = await this.client.get<ReportTemplate>(
      `/reports/templates/${templateId}`
    );
    return response.data;
  }

  /**
   * Create a report from a template
   */
  async createFromTemplate(
    templateId: string,
    data: { name: string; projectId: string; description?: string }
  ): Promise<Report> {
    const response = await this.client.post<Report>(
      `/reports/templates/${templateId}/create`,
      data
    );
    return response.data;
  }

  /**
   * Save report as template
   */
  async saveAsTemplate(
    reportId: string,
    data: {
      name: string;
      description: string;
      category: string;
      thumbnail?: string;
      isPublic?: boolean;
    }
  ): Promise<ReportTemplate> {
    const response = await this.client.post<ReportTemplate>(
      `/reports/${reportId}/save-as-template`,
      data
    );
    return response.data;
  }

  /**
   * Update a template
   */
  async updateTemplate(
    templateId: string,
    data: Partial<ReportTemplate>
  ): Promise<ReportTemplate> {
    const response = await this.client.put<ReportTemplate>(
      `/reports/templates/${templateId}`,
      data
    );
    return response.data;
  }

  /**
   * Delete a template
   */
  async deleteTemplate(templateId: string): Promise<void> {
    await this.client.delete(`/reports/templates/${templateId}`);
  }

  // ============================================================================
  // EXPORT OPERATIONS
  // ============================================================================

  /**
   * Export report to PDF
   */
  async exportToPDF(
    reportId: string,
    options?: {
      orientation?: 'portrait' | 'landscape';
      pageSize?: 'a4' | 'letter' | 'legal';
      includeCharts?: boolean;
    }
  ): Promise<Blob> {
    const response = await this.client.post(
      `/reports/${reportId}/export/pdf`,
      options,
      {
        responseType: 'blob',
      }
    );
    return response.data;
  }

  /**
   * Export report to CSV
   */
  async exportToCSV(reportId: string): Promise<Blob> {
    const response = await this.client.get(`/reports/${reportId}/export/csv`, {
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Export report to Excel
   */
  async exportToExcel(reportId: string): Promise<Blob> {
    const response = await this.client.get(`/reports/${reportId}/export/excel`, {
      responseType: 'blob',
    });
    return response.data;
  }

  /**
   * Export report to JSON
   */
  async exportToJSON(reportId: string): Promise<ReportData> {
    const response = await this.client.get<ReportData>(
      `/reports/${reportId}/export/json`
    );
    return response.data;
  }

  /**
   * Generate shareable link
   */
  async generateShareLink(
    reportId: string,
    options?: {
      expiresIn?: number; // seconds
      password?: string;
      allowDownload?: boolean;
    }
  ): Promise<{ shareUrl: string; token: string; expiresAt: string }> {
    const response = await this.client.post(`/reports/${reportId}/share`, options);
    return response.data;
  }

  // ============================================================================
  // VALIDATION
  // ============================================================================

  /**
   * Validate report configuration
   */
  async validateReport(report: Partial<Report>): Promise<ReportValidation> {
    const response = await this.client.post<ReportValidation>(
      '/reports/validate',
      report
    );
    return response.data;
  }

  /**
   * Validate widget configuration
   */
  async validateWidget(widget: Partial<Widget>): Promise<ReportValidation> {
    const response = await this.client.post<ReportValidation>(
      '/reports/widgets/validate',
      widget
    );
    return response.data;
  }

  // ============================================================================
  // PREVIEW & THUMBNAIL
  // ============================================================================

  /**
   * Generate report preview
   */
  async generatePreview(reportId: string): Promise<{ previewUrl: string }> {
    const response = await this.client.post<{ previewUrl: string }>(
      `/reports/${reportId}/preview`
    );
    return response.data;
  }

  /**
   * Generate report thumbnail
   */
  async generateThumbnail(reportId: string): Promise<{ thumbnailUrl: string }> {
    const response = await this.client.post<{ thumbnailUrl: string }>(
      `/reports/${reportId}/thumbnail`
    );
    return response.data;
  }

  // ============================================================================
  // VERSIONING
  // ============================================================================

  /**
   * Get report version history
   */
  async getVersionHistory(reportId: string): Promise<Report[]> {
    const response = await this.client.get<Report[]>(
      `/reports/${reportId}/versions`
    );
    return response.data;
  }

  /**
   * Restore specific version
   */
  async restoreVersion(reportId: string, version: number): Promise<Report> {
    const response = await this.client.post<Report>(
      `/reports/${reportId}/versions/${version}/restore`
    );
    return response.data;
  }

  // ============================================================================
  // BULK OPERATIONS
  // ============================================================================

  /**
   * Bulk delete reports
   */
  async bulkDeleteReports(reportIds: string[]): Promise<void> {
    await this.client.post('/reports/bulk-delete', { reportIds });
  }

  /**
   * Bulk export reports
   */
  async bulkExport(
    reportIds: string[],
    format: 'pdf' | 'csv' | 'excel'
  ): Promise<Blob> {
    const response = await this.client.post(
      '/reports/bulk-export',
      { reportIds, format },
      { responseType: 'blob' }
    );
    return response.data;
  }

  /**
   * Bulk update tags
   */
  async bulkUpdateTags(reportIds: string[], tags: string[]): Promise<void> {
    await this.client.post('/reports/bulk-update-tags', { reportIds, tags });
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const reportAPIService = new ReportAPIService();
export default reportAPIService;
