import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { backlinksApi, type BacklinkFilters } from '@/lib/api/backlinks.api';
import { toast } from 'sonner';

export const useBacklinks = (filters?: BacklinkFilters) => {
  return useQuery({
    queryKey: ['backlinks', filters],
    queryFn: () => backlinksApi.getAll(filters),
  });
};

export const useBacklink = (id: string | undefined) => {
  return useQuery({
    queryKey: ['backlinks', id],
    queryFn: () => backlinksApi.getById(id!),
    enabled: !!id,
  });
};

export const useBacklinkStats = (
  projectId: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['backlinks', 'stats', projectId, period],
    queryFn: () => backlinksApi.getStats(projectId!, period),
    enabled: !!projectId,
  });
};

export const useBacklinkProfile = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['backlinks', 'profile', projectId],
    queryFn: () => backlinksApi.getProfile(projectId!),
    enabled: !!projectId,
  });
};

export const useNewBacklinks = (projectId: string | undefined, days: number = 7) => {
  return useQuery({
    queryKey: ['backlinks', 'new', projectId, days],
    queryFn: () => backlinksApi.getNewBacklinks(projectId!, days),
    enabled: !!projectId,
  });
};

export const useLostBacklinks = (projectId: string | undefined, days: number = 7) => {
  return useQuery({
    queryKey: ['backlinks', 'lost', projectId, days],
    queryFn: () => backlinksApi.getLostBacklinks(projectId!, days),
    enabled: !!projectId,
  });
};

export const useTopBacklinks = (projectId: string | undefined, limit: number = 10) => {
  return useQuery({
    queryKey: ['backlinks', 'top', projectId, limit],
    queryFn: () => backlinksApi.getTopBacklinks(projectId!, limit),
    enabled: !!projectId,
  });
};

export const useToxicBacklinks = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['backlinks', 'toxic', projectId],
    queryFn: () => backlinksApi.getToxicBacklinks(projectId!),
    enabled: !!projectId,
  });
};

export const useAnchorTextDistribution = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['backlinks', 'anchor-text', projectId],
    queryFn: () => backlinksApi.getAnchorText(projectId!),
    enabled: !!projectId,
  });
};

export const useRefDomains = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['backlinks', 'ref-domains', projectId],
    queryFn: () => backlinksApi.getRefDomains(projectId!),
    enabled: !!projectId,
  });
};

export const useCheckBacklink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => backlinksApi.checkBacklink(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['backlinks', id] });
      queryClient.invalidateQueries({ queryKey: ['backlinks'] });
      toast.success('Backlink check started');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to check backlink');
    },
  });
};

export const useDisavowBacklinks = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ projectId, backlinks }: { projectId: string; backlinks: string[] }) =>
      backlinksApi.disavow(projectId, backlinks),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['backlinks'] });
      queryClient.invalidateQueries({ queryKey: ['backlinks', 'toxic', variables.projectId] });
      toast.success('Backlinks added to disavow list');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to disavow backlinks');
    },
  });
};

export const useExportBacklinks = () => {
  return useMutation({
    mutationFn: ({ projectId, filters }: { projectId: string; filters?: BacklinkFilters }) =>
      backlinksApi.export(projectId, filters),
    onSuccess: (blob) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backlinks-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Backlinks exported successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to export backlinks');
    },
  });
};
