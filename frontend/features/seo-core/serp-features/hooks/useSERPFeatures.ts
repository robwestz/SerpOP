/**
 * SERP Features Hooks
 * React Query hooks for SERP feature tracking
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { serpAPIService } from '../services/serp-api.service';
import {
  SERPFeature,
  SERPFeatureFilter,
  SERPFeatureExport,
  OptimizationRecommendation,
} from '../types';
import { toast } from 'sonner';

// Query keys
export const serpFeatureKeys = {
  all: ['serp-features'] as const,
  lists: () => [...serpFeatureKeys.all, 'list'] as const,
  list: (projectId: string, filters?: SERPFeatureFilter) =>
    [...serpFeatureKeys.lists(), projectId, filters] as const,
  tracking: (projectId: string, keywordId: string) =>
    [...serpFeatureKeys.all, 'tracking', projectId, keywordId] as const,
  history: (projectId: string, featureId: string) =>
    [...serpFeatureKeys.all, 'history', projectId, featureId] as const,
  opportunities: (projectId: string, filters?: SERPFeatureFilter) =>
    [...serpFeatureKeys.all, 'opportunities', projectId, filters] as const,
  recommendations: (projectId: string, keywordId: string, featureType: string) =>
    [...serpFeatureKeys.all, 'recommendations', projectId, keywordId, featureType] as const,
  comparison: (projectId: string, competitors: string[]) =>
    [...serpFeatureKeys.all, 'comparison', projectId, competitors] as const,
  insights: (projectId: string, dateRange: { start: Date; end: Date }) =>
    [...serpFeatureKeys.all, 'insights', projectId, dateRange] as const,
};

/**
 * Fetch SERP features
 */
export function useSERPFeatures(
  projectId: string,
  filters?: SERPFeatureFilter,
  page: number = 1,
  pageSize: number = 50,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.list(projectId, filters),
    queryFn: () => serpAPIService.getSERPFeatures(projectId, filters, page, pageSize),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * Fetch SERP feature tracking
 */
export function useSERPFeatureTracking(
  projectId: string,
  keywordId: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.tracking(projectId, keywordId),
    queryFn: () => serpAPIService.getSERPFeatureTracking(projectId, keywordId),
    enabled: enabled && !!projectId && !!keywordId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch SERP feature history
 */
export function useSERPFeatureHistory(
  projectId: string,
  featureId: string,
  days: number = 30,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.history(projectId, featureId),
    queryFn: () => serpAPIService.getSERPFeatureHistory(projectId, featureId, days),
    enabled: enabled && !!projectId && !!featureId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch SERP opportunities
 */
export function useSERPOpportunities(
  projectId: string,
  filters?: SERPFeatureFilter,
  sortBy: string = 'opportunityScore',
  limit: number = 50,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.opportunities(projectId, filters),
    queryFn: () => serpAPIService.getOpportunities(projectId, filters, sortBy, limit),
    enabled: enabled && !!projectId,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Fetch optimization recommendations
 */
export function useOptimizationRecommendations(
  projectId: string,
  keywordId: string,
  featureType: string,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.recommendations(projectId, keywordId, featureType),
    queryFn: () => serpAPIService.getRecommendations(projectId, keywordId, featureType),
    enabled: enabled && !!projectId && !!keywordId && !!featureType,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch competitor comparison
 */
export function useCompetitorComparison(
  projectId: string,
  competitors: string[],
  filters?: SERPFeatureFilter,
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.comparison(projectId, competitors),
    queryFn: () => serpAPIService.getCompetitorComparison(projectId, competitors, filters),
    enabled: enabled && !!projectId && competitors.length > 0,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Fetch SERP insights
 */
export function useSERPInsights(
  projectId: string,
  dateRange: { start: Date; end: Date },
  enabled: boolean = true
) {
  return useQuery({
    queryKey: serpFeatureKeys.insights(projectId, dateRange),
    queryFn: () => serpAPIService.getInsights(projectId, dateRange),
    enabled: enabled && !!projectId,
    staleTime: 10 * 60 * 1000,
  });
}

/**
 * Track new SERP feature
 */
export function useTrackFeature(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { keywordId: string; featureData: Partial<SERPFeature> }) =>
      serpAPIService.trackFeature(projectId, data.keywordId, data.featureData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serpFeatureKeys.lists() });
      toast.success('SERP feature tracking started');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to track SERP feature');
    },
  });
}

/**
 * Update SERP feature
 */
export function useUpdateFeature(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { featureId: string; updates: Partial<SERPFeature> }) =>
      serpAPIService.updateFeature(projectId, data.featureId, data.updates),
    onMutate: async (data) => {
      // Optimistic update
      const queryKey = serpFeatureKeys.lists();
      await queryClient.cancelQueries({ queryKey });
      const previousData = queryClient.getQueryData(queryKey);

      queryClient.setQueryData(queryKey, (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((feature: SERPFeature) =>
            feature.id === data.featureId ? { ...feature, ...data.updates } : feature
          ),
        };
      });

      return { previousData };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serpFeatureKeys.lists() });
      toast.success('SERP feature updated');
    },
    onError: (error: any, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(serpFeatureKeys.lists(), context.previousData);
      }
      toast.error(error?.response?.data?.message || 'Failed to update SERP feature');
    },
  });
}

/**
 * Delete SERP feature
 */
export function useDeleteFeature(projectId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (featureId: string) => serpAPIService.deleteFeature(projectId, featureId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serpFeatureKeys.lists() });
      toast.success('SERP feature deleted');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to delete SERP feature');
    },
  });
}

/**
 * Export SERP features
 */
export function useExportFeatures(projectId: string) {
  return useMutation({
    mutationFn: (exportConfig: SERPFeatureExport) =>
      serpAPIService.exportFeatures(projectId, exportConfig),
    onSuccess: (blob, variables) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `serp-features-export.${variables.format}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('SERP features exported successfully');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to export SERP features');
    },
  });
}

/**
 * Generate schema markup
 */
export function useGenerateSchema(projectId: string) {
  return useMutation({
    mutationFn: (data: {
      keywordId: string;
      featureType: string;
      contentData: Record<string, any>;
    }) =>
      serpAPIService.generateSchemaMarkup(
        projectId,
        data.keywordId,
        data.featureType,
        data.contentData
      ),
    onSuccess: () => {
      toast.success('Schema markup generated');
    },
    onError: (error: any) => {
      toast.error(error?.response?.data?.message || 'Failed to generate schema markup');
    },
  });
}
