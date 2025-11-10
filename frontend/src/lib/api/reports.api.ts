import { apiClient } from '../api-client';

export interface Report {
  id: string;
  projectId: string;
  name: string;
  description: string;
  templateId: string;
  config: Record<string, any>;
  status: 'draft' | 'generating' | 'ready' | 'failed';
  fileUrl?: string;
  generatedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: 'overview' | 'rankings' | 'backlinks' | 'technical' | 'competitors';
  sections: string[];
  requiredData: string[];
  thumbnail?: string;
}

export interface CreateReportDto {
  projectId: string;
  name: string;
  description?: string;
  templateId: string;
  config?: Record<string, any>;
  schedule?: ReportSchedule;
}

export interface ReportFilters {
  projectId?: string;
  status?: 'draft' | 'generating' | 'ready' | 'failed';
  templateId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

export interface ReportSchedule {
  frequency: 'daily' | 'weekly' | 'monthly';
  dayOfWeek?: number; // 0-6 for weekly
  dayOfMonth?: number; // 1-31 for monthly
  time: string; // HH:mm format
  recipients: string[];
  isActive: boolean;
}

export const reportsApi = {
  async getAll(filters?: ReportFilters) {
    const response = await apiClient.get('/reports', { params: filters });
    return response.data;
  },

  async getById(id: string) {
    const response = await apiClient.get(`/reports/${id}`);
    return response.data;
  },

  async create(data: CreateReportDto) {
    const response = await apiClient.post('/reports', data);
    return response.data;
  },

  async update(id: string, data: Partial<CreateReportDto>) {
    const response = await apiClient.patch(`/reports/${id}`, data);
    return response.data;
  },

  async delete(id: string) {
    const response = await apiClient.delete(`/reports/${id}`);
    return response.data;
  },

  async generate(id: string) {
    const response = await apiClient.post(`/reports/${id}/generate`);
    return response.data;
  },

  async schedule(id: string, schedule: ReportSchedule) {
    const response = await apiClient.post(`/reports/${id}/schedule`, schedule);
    return response.data;
  },

  async getTemplates() {
    const response = await apiClient.get('/reports/templates');
    return response.data;
  },

  async preview(templateId: string, projectId: string, config?: Record<string, any>) {
    const response = await apiClient.post('/reports/preview', {
      templateId,
      projectId,
      config,
    });
    return response.data;
  },

  async download(id: string) {
    const response = await apiClient.get(`/reports/${id}/download`, {
      responseType: 'blob',
    });
    return response.data;
  },

  async email(id: string, recipients: string[], message?: string) {
    const response = await apiClient.post(`/reports/${id}/email`, {
      recipients,
      message,
    });
    return response.data;
  },

  async getScheduled(projectId: string) {
    const response = await apiClient.get(`/reports/scheduled/${projectId}`);
    return response.data;
  },

  async cancelSchedule(id: string) {
    const response = await apiClient.delete(`/reports/${id}/schedule`);
    return response.data;
  },

  async duplicate(id: string) {
    const response = await apiClient.post(`/reports/${id}/duplicate`);
    return response.data;
  },
};
