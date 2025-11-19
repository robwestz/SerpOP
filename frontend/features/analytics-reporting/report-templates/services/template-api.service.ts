/**
 * Template API Service
 */

import { reportAPIService } from '../../custom-reports/services/report-api.service';
import type { ReportTemplate, Report } from '../../custom-reports/types';

class TemplateAPIService {
  async listTemplates(params?: any) {
    return reportAPIService.listTemplates(params);
  }

  async getTemplate(templateId: string) {
    return reportAPIService.getTemplate(templateId);
  }

  async createFromTemplate(templateId: string, data: any) {
    return reportAPIService.createFromTemplate(templateId, data);
  }

  async saveAsTemplate(reportId: string, data: any) {
    return reportAPIService.saveAsTemplate(reportId, data);
  }

  async updateTemplate(templateId: string, data: any) {
    return reportAPIService.updateTemplate(templateId, data);
  }

  async deleteTemplate(templateId: string) {
    return reportAPIService.deleteTemplate(templateId);
  }
}

export const templateAPIService = new TemplateAPIService();
export default templateAPIService;
