/**
 * Report Viewer & Export Types
 */

export type { Report, ReportData } from '../../custom-reports/types';

export interface ViewerOptions {
  fullScreen?: boolean;
  showNavigation?: boolean;
  showExportButtons?: boolean;
  printOptimized?: boolean;
}

export interface ExportOptions {
  format: 'pdf' | 'csv' | 'excel' | 'json' | 'html';
  orientation?: 'portrait' | 'landscape';
  pageSize?: 'a4' | 'letter' | 'legal';
  includeCharts?: boolean;
  compress?: boolean;
  quality?: 'low' | 'medium' | 'high';
}

export interface ShareLinkOptions {
  expiresIn?: number;
  password?: string;
  allowDownload?: boolean;
}

export interface ExportJob {
  id: string;
  reportId: string;
  format: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  downloadUrl?: string;
  error?: string;
  createdAt: string;
}
