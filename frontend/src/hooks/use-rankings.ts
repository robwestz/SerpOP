import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { rankingsApi, type RankingFilters } from '@/lib/api/rankings.api';
import { toast } from 'sonner';

export const useRankings = (filters?: RankingFilters) => {
  return useQuery({
    queryKey: ['rankings', filters],
    queryFn: () => rankingsApi.getAll(filters),
  });
};

export const useRankingHistory = (
  projectId: string | undefined,
  keywordId?: string,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['rankings', 'history', projectId, keywordId, period],
    queryFn: () => rankingsApi.getHistory(projectId!, keywordId, period),
    enabled: !!projectId,
  });
};

export const useRankingTrends = (
  projectId: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['rankings', 'trends', projectId, period],
    queryFn: () => rankingsApi.getTrends(projectId!, period),
    enabled: !!projectId,
  });
};

export const useRankingDistribution = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['rankings', 'distribution', projectId],
    queryFn: () => rankingsApi.getDistribution(projectId!),
    enabled: !!projectId,
  });
};

export const useRankingVolatility = (
  projectId: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['rankings', 'volatility', projectId, period],
    queryFn: () => rankingsApi.getVolatility(projectId!, period),
    enabled: !!projectId,
  });
};

export const useCompetitorRankings = (
  projectId: string | undefined,
  competitorDomain?: string
) => {
  return useQuery({
    queryKey: ['rankings', 'competitors', projectId, competitorDomain],
    queryFn: () => rankingsApi.getCompetitorRankings(projectId!, competitorDomain),
    enabled: !!projectId,
  });
};

export const useSerpFeatures = (
  projectId: string | undefined,
  keywordId?: string
) => {
  return useQuery({
    queryKey: ['rankings', 'serp-features', projectId, keywordId],
    queryFn: () => rankingsApi.getSerpFeatures(projectId!, keywordId),
    enabled: !!projectId,
  });
};

export const useRankingForecast = (
  projectId: string | undefined,
  keywordId?: string,
  days: number = 30
) => {
  return useQuery({
    queryKey: ['rankings', 'forecast', projectId, keywordId, days],
    queryFn: () => rankingsApi.getForecast(projectId!, keywordId, days),
    enabled: !!projectId,
  });
};

export const useRankingOpportunities = (
  projectId: string | undefined,
  minPosition: number = 11,
  maxPosition: number = 20
) => {
  return useQuery({
    queryKey: ['rankings', 'opportunities', projectId, minPosition, maxPosition],
    queryFn: () => rankingsApi.getOpportunities(projectId!, minPosition, maxPosition),
    enabled: !!projectId,
  });
};

export const useKeywordCannibalization = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['rankings', 'cannibalization', projectId],
    queryFn: () => rankingsApi.getCannibalization(projectId!),
    enabled: !!projectId,
  });
};

export const useShareOfVoice = (
  projectId: string | undefined,
  competitors?: string[]
) => {
  return useQuery({
    queryKey: ['rankings', 'share-of-voice', projectId, competitors],
    queryFn: () => rankingsApi.getShareOfVoice(projectId!, competitors),
    enabled: !!projectId,
  });
};

export const useVisibilityScore = (
  projectId: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['rankings', 'visibility', projectId, period],
    queryFn: () => rankingsApi.getVisibilityScore(projectId!, period),
    enabled: !!projectId,
  });
};

export const useCheckRankings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (params: { projectId: string; keywordIds?: string[] }) =>
      rankingsApi.checkRankings(params.projectId, params.keywordIds),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['rankings'] });
      queryClient.invalidateQueries({ queryKey: ['rankings', 'history', variables.projectId] });
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      toast.success('Ranking check started successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to check rankings');
    },
  });
};

export const useCompareRankings = (
  projectId: string | undefined,
  startDate?: string,
  endDate?: string
) => {
  return useQuery({
    queryKey: ['rankings', 'compare', projectId, startDate, endDate],
    queryFn: () => rankingsApi.compareRankings(projectId!, startDate, endDate),
    enabled: !!projectId && !!startDate && !!endDate,
  });
};

export const useAnalyzeSERP = () => {
  return useMutation({
    mutationFn: (params: { keyword: string; country?: string }) =>
      rankingsApi.analyzeSERP(params.keyword, params.country),
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'SERP analysis failed');
    },
  });
};
