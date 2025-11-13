/**
 * Report Templates Types
 */

import type { ReportTemplate, TemplateCategory } from '../../custom-reports/types';

export type { ReportTemplate, TemplateCategory };

export interface TemplateFilter {
  category?: TemplateCategory;
  search?: string;
  isPremium?: boolean;
  isPublic?: boolean;
  tags?: string[];
}

export interface TemplateRating {
  templateId: string;
  rating: number;
  review?: string;
  userId: string;
  createdAt: string;
}

export interface TemplateUsage {
  templateId: string;
  usageCount: number;
  lastUsed: string;
}
