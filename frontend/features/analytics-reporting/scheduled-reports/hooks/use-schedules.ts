/**
 * useSchedules Hooks
 *
 * React Query hooks for schedule management.
 */

import { useMutation, useQuery, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { useCallback } from 'react';
import { scheduleAPIService } from '../services/schedule-api.service';
import type {
  ReportSchedule,
  CreateScheduleRequest,
  UpdateScheduleRequest,
  ListSchedulesRequest,
  ListSchedulesResponse,
  ScheduleExecution,
  ListExecutionsRequest,
  ListExecutionsResponse,
  ExecuteScheduleRequest,
  ScheduleStatistics,
} from '../types';

// ============================================================================
// QUERY KEYS
// ============================================================================

export const scheduleKeys = {
  all: ['schedules'] as const,
  lists: () => [...scheduleKeys.all, 'list'] as const,
  list: (filters: ListSchedulesRequest) => [...scheduleKeys.lists(), filters] as const,
  details: () => [...scheduleKeys.all, 'detail'] as const,
  detail: (id: string) => [...scheduleKeys.details(), id] as const,
  statistics: (id: string) => [...scheduleKeys.detail(id), 'statistics'] as const,
  executions: () => ['schedule-executions'] as const,
  executionsList: (filters: ListExecutionsRequest) =>
    [...scheduleKeys.executions(), filters] as const,
  execution: (id: string) => [...scheduleKeys.executions(), id] as const,
};

// ============================================================================
// QUERY HOOKS
// ============================================================================

export function useSchedules(
  params?: ListSchedulesRequest,
  options?: Omit<UseQueryOptions<ListSchedulesResponse>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: scheduleKeys.list(params || {}),
    queryFn: () => scheduleAPIService.listSchedules(params),
    staleTime: 2 * 60 * 1000,
    ...options,
  });
}

export function useSchedule(
  scheduleId: string | undefined,
  options?: Omit<UseQueryOptions<ReportSchedule>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: scheduleKeys.detail(scheduleId || ''),
    queryFn: () => scheduleAPIService.getSchedule(scheduleId!),
    enabled: !!scheduleId,
    staleTime: 2 * 60 * 1000,
    ...options,
  });
}

export function useScheduleStatistics(
  scheduleId: string | undefined,
  options?: Omit<UseQueryOptions<ScheduleStatistics>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: scheduleKeys.statistics(scheduleId || ''),
    queryFn: () => scheduleAPIService.getScheduleStatistics(scheduleId!),
    enabled: !!scheduleId,
    staleTime: 1 * 60 * 1000,
    ...options,
  });
}

export function useExecutions(
  params?: ListExecutionsRequest,
  options?: Omit<UseQueryOptions<ListExecutionsResponse>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: scheduleKeys.executionsList(params || {}),
    queryFn: () => scheduleAPIService.listExecutions(params),
    staleTime: 30 * 1000, // 30 seconds
    refetchInterval: 30 * 1000, // Auto-refresh every 30 seconds
    ...options,
  });
}

export function useExecution(
  executionId: string | undefined,
  options?: Omit<UseQueryOptions<ScheduleExecution>, 'queryKey' | 'queryFn'>
) {
  return useQuery({
    queryKey: scheduleKeys.execution(executionId || ''),
    queryFn: () => scheduleAPIService.getExecution(executionId!),
    enabled: !!executionId,
    staleTime: 10 * 1000,
    refetchInterval: 10 * 1000,
    ...options,
  });
}

// ============================================================================
// MUTATION HOOKS
// ============================================================================

export function useCreateSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateScheduleRequest) =>
      scheduleAPIService.createSchedule(data),
    onSuccess: (newSchedule) => {
      queryClient.invalidateQueries({ queryKey: scheduleKeys.lists() });
      queryClient.setQueryData(scheduleKeys.detail(newSchedule.id), newSchedule);
    },
  });
}

export function useUpdateSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ scheduleId, data }: { scheduleId: string; data: UpdateScheduleRequest }) =>
      scheduleAPIService.updateSchedule(scheduleId, data),
    onSuccess: (updatedSchedule, { scheduleId }) => {
      queryClient.setQueryData(scheduleKeys.detail(scheduleId), updatedSchedule);
      queryClient.invalidateQueries({ queryKey: scheduleKeys.lists() });
    },
  });
}

export function useDeleteSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (scheduleId: string) => scheduleAPIService.deleteSchedule(scheduleId),
    onSuccess: (_, scheduleId) => {
      queryClient.removeQueries({ queryKey: scheduleKeys.detail(scheduleId) });
      queryClient.invalidateQueries({ queryKey: scheduleKeys.lists() });
    },
  });
}

export function usePauseSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (scheduleId: string) => scheduleAPIService.pauseSchedule(scheduleId),
    onSuccess: (updatedSchedule, scheduleId) => {
      queryClient.setQueryData(scheduleKeys.detail(scheduleId), updatedSchedule);
      queryClient.invalidateQueries({ queryKey: scheduleKeys.lists() });
    },
  });
}

export function useResumeSchedule() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (scheduleId: string) => scheduleAPIService.resumeSchedule(scheduleId),
    onSuccess: (updatedSchedule, scheduleId) => {
      queryClient.setQueryData(scheduleKeys.detail(scheduleId), updatedSchedule);
      queryClient.invalidateQueries({ queryKey: scheduleKeys.lists() });
    },
  });
}

export function useExecuteScheduleNow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: ExecuteScheduleRequest) =>
      scheduleAPIService.executeScheduleNow(request),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduleKeys.executions() });
    },
  });
}

export function useRetryExecution() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (executionId: string) => scheduleAPIService.retryExecution(executionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: scheduleKeys.executions() });
    },
  });
}

// ============================================================================
// COMPOSITE HOOKS
// ============================================================================

export function useScheduleManager(scheduleId?: string) {
  const schedule = useSchedule(scheduleId);
  const statistics = useScheduleStatistics(scheduleId);
  const updateSchedule = useUpdateSchedule();
  const deleteSchedule = useDeleteSchedule();
  const pauseSchedule = usePauseSchedule();
  const resumeSchedule = useResumeSchedule();
  const executeNow = useExecuteScheduleNow();

  const handleUpdate = useCallback(
    (data: UpdateScheduleRequest) => {
      if (!scheduleId) return;
      return updateSchedule.mutateAsync({ scheduleId, data });
    },
    [scheduleId, updateSchedule]
  );

  const handleDelete = useCallback(() => {
    if (!scheduleId) return;
    return deleteSchedule.mutateAsync(scheduleId);
  }, [scheduleId, deleteSchedule]);

  const handlePause = useCallback(() => {
    if (!scheduleId) return;
    return pauseSchedule.mutateAsync(scheduleId);
  }, [scheduleId, pauseSchedule]);

  const handleResume = useCallback(() => {
    if (!scheduleId) return;
    return resumeSchedule.mutateAsync(scheduleId);
  }, [scheduleId, resumeSchedule]);

  const handleExecuteNow = useCallback(() => {
    if (!scheduleId) return;
    return executeNow.mutateAsync({ scheduleId });
  }, [scheduleId, executeNow]);

  return {
    schedule: schedule.data,
    statistics: statistics.data,
    isLoading: schedule.isLoading || statistics.isLoading,
    isError: schedule.isError || statistics.isError,
    update: handleUpdate,
    delete: handleDelete,
    pause: handlePause,
    resume: handleResume,
    executeNow: handleExecuteNow,
    isUpdating: updateSchedule.isPending,
    isDeleting: deleteSchedule.isPending,
    isPausing: pauseSchedule.isPending,
    isResuming: resumeSchedule.isPending,
    isExecuting: executeNow.isPending,
  };
}
