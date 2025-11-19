import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { projectsApi, type Project, type CreateProjectDto, type ProjectFilters } from '@/lib/api/projects.api';
import { toast } from 'sonner';

export const useProjects = (filters?: ProjectFilters) => {
  return useQuery({
    queryKey: ['projects', filters],
    queryFn: () => projectsApi.getAll(filters),
  });
};

export const useProject = (id: string | undefined) => {
  return useQuery({
    queryKey: ['projects', id],
    queryFn: () => projectsApi.getById(id!),
    enabled: !!id,
  });
};

export const useProjectOverview = (id: string | undefined) => {
  return useQuery({
    queryKey: ['projects', id, 'overview'],
    queryFn: () => projectsApi.getOverview(id!),
    enabled: !!id,
  });
};

export const useProjectStats = (id: string | undefined, period: '7d' | '30d' | '90d' = '30d') => {
  return useQuery({
    queryKey: ['projects', id, 'stats', period],
    queryFn: () => projectsApi.getStats(id!, period),
    enabled: !!id,
  });
};

export const useProjectHealth = (id: string | undefined) => {
  return useQuery({
    queryKey: ['projects', id, 'health'],
    queryFn: () => projectsApi.getHealth(id!),
    enabled: !!id,
  });
};

export const useCreateProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProjectDto) => projectsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create project');
    },
  });
};

export const useUpdateProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateProjectDto> }) =>
      projectsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      queryClient.invalidateQueries({ queryKey: ['projects', variables.id] });
      toast.success('Project updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update project');
    },
  });
};

export const useDeleteProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      toast.success('Project deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete project');
    },
  });
};

export const useTriggerCrawl = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, config }: { id: string; config?: any }) =>
      projectsApi.triggerCrawl(id, config),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['projects', variables.id] });
      toast.success('Crawl started successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to start crawl');
    },
  });
};
