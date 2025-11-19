/**
 * Search Intent Hooks
 * React Query hooks for search intent analysis
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { intentAPIService } from '../services/intent-api.service';
import {
  IntentAnalysis,
  ContentBrief,
  IntentFilter,
  IntentExport,
} from '../types';
import { toast } from 'sonner';

// Query keys
export const intentKeys = {
  all: ['search-intent'] as const,
  analysis: () => [...intentKeys.all, 'analysis'] as const,
  analysisList: (projectId: string, filters?: IntentFilter) =>
    [...intentKeys.analysis(), projectId, filters] as const,
  recommendations: (projectId: string, filters?: IntentFilter) =>
    [...intentKeys.all, 'recommendations', projectId, filters] as const,
  gaps: (projectId: string, filters?: IntentFilter) =>
    [...intentKeys.all, 'gaps', projectId, filters] as const,
  journey: (projectId: string) =>
    [...intentKeys.all, 'journey', projectId] as const,
  brief: (projectId: string, briefId: string) =>
    [...intentKeys.all, 'brief', projectId, briefId] as const,
  distribution: (projectId: string, filters?: IntentFilter) =>
    [...intentKeys.all, 'distribution', projectId, filters] as const,
  competitors: (projectId: string, keywordId: string) =>
    [...intentKeys.all, 'competitors', projectId, keywordId] as const,
};

/**
 * Fetch intent analysis
 */
export function useIntentAnalysis(
  projectId: string,
  filters?: IntentFilter,
  page: number = 1,
  pageSize: number = 50,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.analysisList(projectId, filters),
    queryFn: () => intentAPIService.getIntentAnalysis(projectId, filters, page, pageSize),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch content recommendations
 */
export function useContentRecommendations(
  projectId: string,
  filters?: IntentFilter,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.recommendations(projectId, filters),
    queryFn: () => intentAPIService.getContentRecommendations(projectId, filters),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch content gaps
 */
export function useContentGaps(
  projectId: string,
  filters?: IntentFilter,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.gaps(projectId, filters),
    queryFn: () => intentAPIService.getContentGaps(projectId, filters),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch user journey mapping
 */
export function useUserJourneyMapping(
  projectId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.journey(projectId),
    queryFn: () => intentAPIService.getUserJourneyMapping(projectId),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch content brief
 */
export function useContentBrief(
  projectId: string,
  briefId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.brief(projectId, briefId),
    queryFn: () => intentAPIService.getContentBrief(projectId, briefId),
    enabled: enabled && !!projectId && !!briefId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch intent distribution
 */
export function useIntentDistribution(
  projectId: string,
  filters?: IntentFilter,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.distribution(projectId, filters),
    queryFn: () => intentAPIService.getIntentDistribution(projectId, filters),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch competitor content analysis
 */
export function useCompetitorContentAnalysis(
  projectId: string,
  keywordId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: intentKeys.competitors(projectId, keywordId),
    queryFn: () => intentAPIService.getCompetitorContentAnalysis(projectId, keywordId),
    enabled: enabled && !!projectId && !!keywordId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Analyze keyword intent
 */
export function useAnalyzeKeywordIntent(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (keywordId: string) =>
      intentAPIService.analyzeKeywordIntent(projectId, keywordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: intentKeys.analysis() });
      toast.success('Intent analysis completed');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to analyze intent');
    },
  });
}

/**
 * Generate content brief
 */
export function useGenerateContentBrief(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: {
      keywordId: string;
      format?: string;
      targetWordCount?: number;
      tone?: string;
    }) =>
      intentAPIService.generateContentBrief(projectId, data.keywordId, {
        format: data.format,
        targetWordCount: data.targetWordCount,
        tone: data.tone,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: intentKeys.all });
      toast.success('Content brief generated');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to generate content brief');
    },
  });
}

/**
 * Update content brief
 */
export function useUpdateContentBrief(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { briefId: string; updates: Partial<ContentBrief> }) =>
      intentAPIService.updateContentBrief(projectId, data.briefId, data.updates),
    onSuccess: (data) => {
      queryClient.setQueryData(intentKeys.brief(projectId, data.id), data);
      toast.success('Content brief updated');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to update content brief');
    },
  });
}

/**
 * Delete content brief
 */
export function useDeleteContentBrief(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (briefId: string) =>
      intentAPIService.deleteContentBrief(projectId, briefId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: intentKeys.all });
      toast.success('Content brief deleted');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete content brief');
    },
  });
}

/**
 * Export intent analysis
 */
export function useExportIntentAnalysis(projectId: string) {
  return useMutation({
    mutationFn: (exportConfig: IntentExport) =>
      intentAPIService.exportIntentAnalysis(projectId, exportConfig),
    onSuccess: (blob, variables) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `intent-analysis.${variables.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Intent analysis exported');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to export intent analysis');
    },
  });
}

/**
 * Bulk analyze intents
 */
export function useBulkAnalyzeIntents(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (keywordIds: string[]) =>
      intentAPIService.bulkAnalyzeIntents(projectId, keywordIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: intentKeys.analysis() });
      toast.success('Bulk intent analysis started');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to start bulk analysis');
    },
  });
}
