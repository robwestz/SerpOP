import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { keywordsApi, type Keyword, type CreateKeywordDto, type KeywordFilters } from '@/lib/api/keywords.api';
import { toast } from 'sonner';

export const useKeywords = (filters?: KeywordFilters) => {
  return useQuery({
    queryKey: ['keywords', filters],
    queryFn: () => keywordsApi.getAll(filters),
  });
};

export const useKeyword = (id: string | undefined) => {
  return useQuery({
    queryKey: ['keywords', id],
    queryFn: () => keywordsApi.getById(id!),
    enabled: !!id,
  });
};

export const useKeywordRankingHistory = (
  id: string | undefined,
  period: '7d' | '30d' | '90d' = '30d'
) => {
  return useQuery({
    queryKey: ['keywords', id, 'rankings', period],
    queryFn: () => keywordsApi.getRankingHistory(id!, period),
    enabled: !!id,
  });
};

export const useKeywordSuggestions = (seed: string | undefined, limit?: number) => {
  return useQuery({
    queryKey: ['keywords', 'suggestions', seed, limit],
    queryFn: () => keywordsApi.getSuggestions(seed!, limit),
    enabled: !!seed && seed.length > 0,
  });
};

export const useKeywordDifficulty = (keyword: string | undefined) => {
  return useQuery({
    queryKey: ['keywords', 'difficulty', keyword],
    queryFn: () => keywordsApi.getDifficulty(keyword!),
    enabled: !!keyword && keyword.length > 0,
  });
};

export const useKeywordIntent = (keyword: string | undefined) => {
  return useQuery({
    queryKey: ['keywords', 'intent', keyword],
    queryFn: () => keywordsApi.getIntent(keyword!),
    enabled: !!keyword && keyword.length > 0,
  });
};

export const useCreateKeyword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateKeywordDto) => keywordsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      toast.success('Keyword added successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add keyword');
    },
  });
};

export const useBulkImportKeywords = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { projectId: string; keywords: string[] }) =>
      keywordsApi.bulkImport(data.projectId, data.keywords),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      toast.success(`${data.imported} keywords imported successfully`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to import keywords');
    },
  });
};

export const useUpdateKeyword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateKeywordDto> }) =>
      keywordsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      queryClient.invalidateQueries({ queryKey: ['keywords', variables.id] });
      toast.success('Keyword updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update keyword');
    },
  });
};

export const useDeleteKeyword = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => keywordsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      toast.success('Keyword deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete keyword');
    },
  });
};

export const useBulkDeleteKeywords = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids: string[]) => keywordsApi.bulkDelete(ids),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      toast.success(`${data.deleted} keywords deleted successfully`);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete keywords');
    },
  });
};

export const useCheckKeywordRanking = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => keywordsApi.checkRanking(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['keywords', id] });
      queryClient.invalidateQueries({ queryKey: ['keywords', id, 'rankings'] });
      toast.success('Ranking check completed');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to check ranking');
    },
  });
};

export const useKeywordResearch = () => {
  return useMutation({
    mutationFn: (params: { keyword: string; country?: string; language?: string }) =>
      keywordsApi.research(params.keyword, params.country, params.language),
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Keyword research failed');
    },
  });
};

export const useCreateKeywordGroup = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: { name: string; projectId: string; keywordIds: string[] }) =>
      keywordsApi.createGroup(data.name, data.projectId, data.keywordIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      toast.success('Keyword group created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create keyword group');
    },
  });
};

export const useAddKeywordTags = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, tags }: { id: string; tags: string[] }) =>
      keywordsApi.addTags(id, tags),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      queryClient.invalidateQueries({ queryKey: ['keywords', variables.id] });
      toast.success('Tags added successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to add tags');
    },
  });
};

export const useRemoveKeywordTags = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, tags }: { id: string; tags: string[] }) =>
      keywordsApi.removeTags(id, tags),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['keywords'] });
      queryClient.invalidateQueries({ queryKey: ['keywords', variables.id] });
      toast.success('Tags removed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to remove tags');
    },
  });
};
