/**
 * Template Hooks
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { templateAPIService } from '../services/template-api.service';

export const templateKeys = {
  all: ['templates'] as const,
  lists: () => [...templateKeys.all, 'list'] as const,
  list: (filters: any) => [...templateKeys.lists(), filters] as const,
  detail: (id: string) => [...templateKeys.all, id] as const,
};

export function useTemplates(params?: any) {
  return useQuery({
    queryKey: templateKeys.list(params || {}),
    queryFn: () => templateAPIService.listTemplates(params),
    staleTime: 10 * 60 * 1000,
  });
}

export function useTemplate(templateId?: string) {
  return useQuery({
    queryKey: templateKeys.detail(templateId || ''),
    queryFn: () => templateAPIService.getTemplate(templateId!),
    enabled: !!templateId,
  });
}

export function useCreateFromTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ templateId, data }: any) =>
      templateAPIService.createFromTemplate(templateId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useSaveAsTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ reportId, data }: any) =>
      templateAPIService.saveAsTemplate(reportId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: templateKeys.lists() });
    },
  });
}
