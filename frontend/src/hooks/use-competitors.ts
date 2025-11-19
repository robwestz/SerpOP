import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { competitorsApi, type AddCompetitorDto } from '@/lib/api/competitors.api';
import { toast } from 'sonner';

export const useCompetitors = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['competitors', projectId],
    queryFn: () => competitorsApi.getAll(projectId!),
    enabled: !!projectId,
  });
};

export const useCompetitor = (id: string | undefined) => {
  return useQuery({
    queryKey: ['competitors', id],
    queryFn: () => competitorsApi.getById(id!),
    enabled: !!id,
  });
};

export const useCompetitorMetrics = (
  id: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['competitors', id, 'metrics', period],
    queryFn: () => competitorsApi.getMetrics(id!, period),
    enabled: !!id,
  });
};

export const useKeywordOverlap = (
  projectId: string | undefined,
  competitorId: string | undefined
) => {
  return useQuery({
    queryKey: ['competitors', 'overlap', projectId, competitorId],
    queryFn: () => competitorsApi.getOverlap(projectId!, competitorId!),
    enabled: !!projectId && !!competitorId,
  });
};

export const useKeywordGap = (
  projectId: string | undefined,
  competitorId: string | undefined
) => {
  return useQuery({
    queryKey: ['competitors', 'gap', projectId, competitorId],
    queryFn: () => competitorsApi.getGapAnalysis(projectId!, competitorId!),
    enabled: !!projectId && !!competitorId,
  });
};

export const useBacklinkComparison = (
  projectId: string | undefined,
  competitorId: string | undefined
) => {
  return useQuery({
    queryKey: ['competitors', 'backlinks', projectId, competitorId],
    queryFn: () => competitorsApi.getBacklinkComparison(projectId!, competitorId!),
    enabled: !!projectId && !!competitorId,
  });
};

export const useContentGap = (
  projectId: string | undefined,
  competitorId: string | undefined
) => {
  return useQuery({
    queryKey: ['competitors', 'content-gap', projectId, competitorId],
    queryFn: () => competitorsApi.getContentGap(projectId!, competitorId!),
    enabled: !!projectId && !!competitorId,
  });
};

export const useRankingComparison = (
  projectId: string | undefined,
  competitorId: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['competitors', 'rankings', projectId, competitorId, period],
    queryFn: () => competitorsApi.getRankingComparison(projectId!, competitorId!, period),
    enabled: !!projectId && !!competitorId,
  });
};

export const useMarketShare = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['competitors', 'market-share', projectId],
    queryFn: () => competitorsApi.getMarketShare(projectId!),
    enabled: !!projectId,
  });
};

export const useCompetitiveBenchmark = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['competitors', 'benchmark', projectId],
    queryFn: () => competitorsApi.getBenchmark(projectId!),
    enabled: !!projectId,
  });
};

export const useAddCompetitor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: AddCompetitorDto) => competitorsApi.add(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['competitors', variables.projectId] });
      toast.success('Competitor added successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add competitor');
    },
  });
};

export const useRemoveCompetitor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => competitorsApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['competitors'] });
      toast.success('Competitor removed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to remove competitor');
    },
  });
};

export const useUpdateCompetitor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<AddCompetitorDto> }) =>
      competitorsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['competitors'] });
      queryClient.invalidateQueries({ queryKey: ['competitors', variables.id] });
      toast.success('Competitor updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update competitor');
    },
  });
};

export const useRefreshCompetitor = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => competitorsApi.refresh(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['competitors', id] });
      queryClient.invalidateQueries({ queryKey: ['competitors', id, 'metrics'] });
      toast.success('Competitor data refresh started');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to refresh competitor data');
    },
  });
};

export const useBulkAddCompetitors = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, domains }: { projectId: string; domains: string[] }) =>
      competitorsApi.bulkAdd(projectId, domains),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['competitors', variables.projectId] });
      toast.success(`${data.added} competitors added successfully`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add competitors');
    },
  });
};
