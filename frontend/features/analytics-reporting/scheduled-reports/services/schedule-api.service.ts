/**
 * Schedule API Service
 *
 * Provides API integration for report scheduling and execution management.
 */

import axios, { AxiosInstance } from 'axios';
import type {
  ReportSchedule,
  CreateScheduleRequest,
  UpdateScheduleRequest,
  ListSchedulesRequest,
  ListSchedulesResponse,
  ScheduleExecution,
  ListExecutionsRequest,
  ListExecutionsResponse,
  ExecuteScheduleRequest,
  ValidateScheduleRequest,
  ValidateScheduleResponse,
  ScheduleStatistics,
  ParsedCron,
} from '../types';

// ============================================================================
// API CLIENT
// ============================================================================

class ScheduleAPIService {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api',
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
      (error) => {
        if (error.response?.status === 401) {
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
  // SCHEDULE CRUD
  // ============================================================================

  async createSchedule(data: CreateScheduleRequest): Promise<ReportSchedule> {
    const response = await this.client.post<ReportSchedule>('/schedules', data);
    return response.data;
  }

  async getSchedule(scheduleId: string): Promise<ReportSchedule> {
    const response = await this.client.get<ReportSchedule>(`/schedules/${scheduleId}`);
    return response.data;
  }

  async updateSchedule(
    scheduleId: string,
    data: UpdateScheduleRequest
  ): Promise<ReportSchedule> {
    const response = await this.client.put<ReportSchedule>(
      `/schedules/${scheduleId}`,
      data
    );
    return response.data;
  }

  async deleteSchedule(scheduleId: string): Promise<void> {
    await this.client.delete(`/schedules/${scheduleId}`);
  }

  async listSchedules(params?: ListSchedulesRequest): Promise<ListSchedulesResponse> {
    const response = await this.client.get<ListSchedulesResponse>('/schedules', {
      params,
    });
    return response.data;
  }

  // ============================================================================
  // SCHEDULE CONTROL
  // ============================================================================

  async pauseSchedule(scheduleId: string): Promise<ReportSchedule> {
    const response = await this.client.post<ReportSchedule>(
      `/schedules/${scheduleId}/pause`
    );
    return response.data;
  }

  async resumeSchedule(scheduleId: string): Promise<ReportSchedule> {
    const response = await this.client.post<ReportSchedule>(
      `/schedules/${scheduleId}/resume`
    );
    return response.data;
  }

  async executeScheduleNow(
    request: ExecuteScheduleRequest
  ): Promise<ScheduleExecution> {
    const response = await this.client.post<ScheduleExecution>(
      `/schedules/${request.scheduleId}/execute`,
      request.override
    );
    return response.data;
  }

  async cancelExecution(executionId: string): Promise<void> {
    await this.client.post(`/schedules/executions/${executionId}/cancel`);
  }

  // ============================================================================
  // EXECUTION HISTORY
  // ============================================================================

  async getExecution(executionId: string): Promise<ScheduleExecution> {
    const response = await this.client.get<ScheduleExecution>(
      `/schedules/executions/${executionId}`
    );
    return response.data;
  }

  async listExecutions(
    params?: ListExecutionsRequest
  ): Promise<ListExecutionsResponse> {
    const response = await this.client.get<ListExecutionsResponse>(
      '/schedules/executions',
      { params }
    );
    return response.data;
  }

  async getExecutionLogs(executionId: string): Promise<string[]> {
    const response = await this.client.get<string[]>(
      `/schedules/executions/${executionId}/logs`
    );
    return response.data;
  }

  async retryExecution(executionId: string): Promise<ScheduleExecution> {
    const response = await this.client.post<ScheduleExecution>(
      `/schedules/executions/${executionId}/retry`
    );
    return response.data;
  }

  // ============================================================================
  // STATISTICS
  // ============================================================================

  async getScheduleStatistics(scheduleId: string): Promise<ScheduleStatistics> {
    const response = await this.client.get<ScheduleStatistics>(
      `/schedules/${scheduleId}/statistics`
    );
    return response.data;
  }

  async getReportSchedulesSummary(reportId: string): Promise<{
    activeSchedules: number;
    totalExecutions: number;
    successRate: number;
    nextRun?: string;
  }> {
    const response = await this.client.get(
      `/reports/${reportId}/schedules/summary`
    );
    return response.data;
  }

  // ============================================================================
  // VALIDATION
  // ============================================================================

  async validateSchedule(
    data: ValidateScheduleRequest
  ): Promise<ValidateScheduleResponse> {
    const response = await this.client.post<ValidateScheduleResponse>(
      '/schedules/validate',
      data
    );
    return response.data;
  }

  async validateCronExpression(expression: string): Promise<ParsedCron> {
    const response = await this.client.post<ParsedCron>(
      '/schedules/validate-cron',
      { expression }
    );
    return response.data;
  }

  // ============================================================================
  // RECIPIENTS
  // ============================================================================

  async validateEmail(email: string): Promise<boolean> {
    const response = await this.client.post<{ valid: boolean }>(
      '/schedules/validate-email',
      { email }
    );
    return response.data.valid;
  }

  async getRecentRecipients(limit: number = 10): Promise<string[]> {
    const response = await this.client.get<string[]>(
      '/schedules/recent-recipients',
      { params: { limit } }
    );
    return response.data;
  }

  // ============================================================================
  // BULK OPERATIONS
  // ============================================================================

  async bulkPauseSchedules(scheduleIds: string[]): Promise<void> {
    await this.client.post('/schedules/bulk-pause', { scheduleIds });
  }

  async bulkResumeSchedules(scheduleIds: string[]): Promise<void> {
    await this.client.post('/schedules/bulk-resume', { scheduleIds });
  }

  async bulkDeleteSchedules(scheduleIds: string[]): Promise<void> {
    await this.client.post('/schedules/bulk-delete', { scheduleIds });
  }

  // ============================================================================
  // DOWNLOADS
  // ============================================================================

  async downloadExecutionReport(
    executionId: string,
    format: string
  ): Promise<Blob> {
    const response = await this.client.get(
      `/schedules/executions/${executionId}/download`,
      {
        params: { format },
        responseType: 'blob',
      }
    );
    return response.data;
  }

  async downloadExecutionLogs(executionId: string): Promise<Blob> {
    const response = await this.client.get(
      `/schedules/executions/${executionId}/logs/download`,
      {
        responseType: 'blob',
      }
    );
    return response.data;
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const scheduleAPIService = new ScheduleAPIService();
export default scheduleAPIService;
