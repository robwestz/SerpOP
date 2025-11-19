import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reportsApi, type CreateReportDto, type ReportFilters, type ReportSchedule } from '@/lib/api/reports.api';
import { toast } from 'sonner';

export const useReports = (filters?: ReportFilters) => {
  return useQuery({
    queryKey: ['reports', filters],
    queryFn: () => reportsApi.getAll(filters),
  });
};

export const useReport = (id: string | undefined) => {
  return useQuery({
    queryKey: ['reports', id],
    queryFn: () => reportsApi.getById(id!),
    enabled: !!id,
  });
};

export const useReportTemplates = () => {
  return useQuery({
    queryKey: ['reports', 'templates'],
    queryFn: () => reportsApi.getTemplates(),
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

export const useScheduledReports = (projectId: string | undefined) => {
  return useQuery({
    queryKey: ['reports', 'scheduled', projectId],
    queryFn: () => reportsApi.getScheduled(projectId!),
    enabled: !!projectId,
  });
};

export const useCreateReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateReportDto) => reportsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report created successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to create report');
    },
  });
};

export const useUpdateReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<CreateReportDto> }) =>
      reportsApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['reports', variables.id] });
      toast.success('Report updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update report');
    },
  });
};

export const useDeleteReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => reportsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete report');
    },
  });
};

export const useGenerateReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => reportsApi.generate(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['reports', id] });
      toast.success('Report generation started');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to generate report');
    },
  });
};

export const useScheduleReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, schedule }: { id: string; schedule: ReportSchedule }) =>
      reportsApi.schedule(id, schedule),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['reports', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled'] });
      toast.success('Report scheduled successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to schedule report');
    },
  });
};

export const usePreviewReport = () => {
  return useMutation({
    mutationFn: (params: {
      templateId: string;
      projectId: string;
      config?: Record<string, any>;
    }) => reportsApi.preview(params.templateId, params.projectId, params.config),
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to preview report');
    },
  });
};

export const useDownloadReport = () => {
  return useMutation({
    mutationFn: (id: string) => reportsApi.download(id),
    onSuccess: (blob, id) => {
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `report-${id}-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Report downloaded successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to download report');
    },
  });
};

export const useEmailReport = () => {
  return useMutation({
    mutationFn: ({ id, recipients, message }: {
      id: string;
      recipients: string[];
      message?: string;
    }) => reportsApi.email(id, recipients, message),
    onSuccess: () => {
      toast.success('Report sent successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to send report');
    },
  });
};

export const useCancelReportSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => reportsApi.cancelSchedule(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['reports', id] });
      queryClient.invalidateQueries({ queryKey: ['reports', 'scheduled'] });
      toast.success('Report schedule cancelled');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to cancel schedule');
    },
  });
};

export const useDuplicateReport = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => reportsApi.duplicate(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast.success('Report duplicated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to duplicate report');
    },
  });
};
