/**
 * Content Optimizer Hooks
 * React Query hooks for content quality and readability optimization
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { contentAPIService } from '../services/content-api.service';
import {
  ContentAnalysis,
  QualityScore,
  ReadabilityAnalysis,
  ContentOptimizationFilter,
  ContentExport,
} from '../types';
import { toast } from 'sonner';

// Query keys
export const contentOptimizerKeys = {
  all: ['content-optimizer'] as const,
  analyses: () => [...contentOptimizerKeys.all, 'analyses'] as const,
  analysis: (projectId: string, analysisId: string) =>
    [...contentOptimizerKeys.analyses(), projectId, analysisId] as const,
  analysesList: (projectId: string, filters?: ContentOptimizationFilter) =>
    [...contentOptimizerKeys.analyses(), projectId, 'list', filters] as const,
  quality: (projectId: string, content: string) =>
    [...contentOptimizerKeys.all, 'quality', projectId, content] as const,
  readability: (projectId: string, content: string) =>
    [...contentOptimizerKeys.all, 'readability', projectId, content] as const,
  trends: (projectId: string, days: number) =>
    [...contentOptimizerKeys.all, 'trends', projectId, days] as const,
};

/**
 * Analyze content quality
 */
export function useAnalyzeQuality(projectId: string) {
  return useMutation({
    mutationFn: (data: { url?: string; content?: string; targetKeyword?: string }) =>
      contentAPIService.analyzeQuality(projectId, data),
    onSuccess: () => {
      toast.success('Quality analysis completed');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to analyze quality');
    },
  });
}

/**
 * Analyze readability
 */
export function useAnalyzeReadability(projectId: string) {
  return useMutation({
    mutationFn: (data: { content: string; targetAudience?: string }) =>
      contentAPIService.analyzeReadability(projectId, data),
    onSuccess: () => {
      toast.success('Readability analysis completed');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to analyze readability');
    },
  });
}

/**
 * Full content analysis
 */
export function useAnalyzeContent(projectId: string) {
  return useMutation({
    mutationFn: (data: {
      url?: string;
      content?: string;
      targetKeyword?: string;
      targetAudience?: string;
    }) => contentAPIService.analyzeContent(projectId, data),
    onSuccess: () => {
      toast.success('Content analysis completed');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to analyze content');
    },
  });
}

/**
 * Get content analyses
 */
export function useContentAnalyses(
  projectId: string,
  filters?: ContentOptimizationFilter,
  page: number = 1,
  pageSize: number = 50,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: contentOptimizerKeys.analysesList(projectId, filters),
    queryFn: () => contentAPIService.getContentAnalyses(projectId, filters, page, pageSize),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Get single content analysis
 */
export function useContentAnalysis(
  projectId: string,
  analysisId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: contentOptimizerKeys.analysis(projectId, analysisId),
    queryFn: () => contentAPIService.getContentAnalysis(projectId, analysisId),
    enabled: enabled && !!projectId && !!analysisId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Get content trends
 */
export function useContentTrends(
  projectId: string,
  days: number = 30,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: contentOptimizerKeys.trends(projectId, days),
    queryFn: () => contentAPIService.getContentTrends(projectId, days),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Compare content
 */
export function useCompareContent(projectId: string) {
  return useMutation({
    mutationFn: (data: {
      beforeContent: string;
      afterContent: string;
      keyword?: string;
    }) => contentAPIService.compareContent(projectId, data),
    onSuccess: () => {
      toast.success('Content comparison completed');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to compare content');
    },
  });
}

/**
 * Compare with competitors
 */
export function useCompareWithCompetitors(projectId: string) {
  return useMutation({
    mutationFn: (data: {
      content: string;
      competitorUrls: string[];
      keyword: string;
    }) => contentAPIService.compareWithCompetitors(projectId, data),
    onSuccess: () => {
      toast.success('Competitor comparison completed');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to compare with competitors');
    },
  });
}

/**
 * Get readability suggestions
 */
export function useReadabilitySuggestions(projectId: string) {
  return useMutation({
    mutationFn: (content: string) =>
      contentAPIService.getReadabilitySuggestions(projectId, content),
    onSuccess: () => {
      toast.success('Suggestions generated');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to generate suggestions');
    },
  });
}

/**
 * Optimize content
 */
export function useOptimizeContent(projectId: string) {
  return useMutation({
    mutationFn: (data: {
      content: string;
      keyword: string;
      targetScore?: number;
      focusAreas?: string[];
    }) => contentAPIService.optimizeContent(projectId, data),
    onSuccess: () => {
      toast.success('Content optimized successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to optimize content');
    },
  });
}

/**
 * Save content analysis
 */
export function useSaveAnalysis(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      url: string;
      title: string;
      content: string;
      qualityScore: number;
      readabilityScore: number;
      seoScore: number;
    }) => contentAPIService.saveAnalysis(projectId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contentOptimizerKeys.analyses() });
      toast.success('Analysis saved successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to save analysis');
    },
  });
}

/**
 * Update content analysis
 */
export function useUpdateAnalysis(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { analysisId: string; updates: Partial<ContentAnalysis> }) =>
      contentAPIService.updateAnalysis(projectId, data.analysisId, data.updates),
    onSuccess: (data) => {
      queryClient.setQueryData(
        contentOptimizerKeys.analysis(projectId, data.id),
        data
      );
      toast.success('Analysis updated successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update analysis');
    },
  });
}

/**
 * Delete content analysis
 */
export function useDeleteAnalysis(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (analysisId: string) =>
      contentAPIService.deleteAnalysis(projectId, analysisId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: contentOptimizerKeys.analyses() });
      toast.success('Analysis deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete analysis');
    },
  });
}

/**
 * Export content analysis
 */
export function useExportAnalysis(projectId: string) {
  return useMutation({
    mutationFn: (data: { analysisId: string; exportConfig: ContentExport }) =>
      contentAPIService.exportAnalysis(projectId, data.analysisId, data.exportConfig),
    onSuccess: (blob, variables) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `content-analysis.${variables.exportConfig.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Analysis exported successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to export analysis');
    },
  });
}
