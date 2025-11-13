/**
 * Audit Logs Hooks
 * React Query hooks for audit log management
 */

import { useQuery, useMutation, useQueryClient, UseQueryOptions } from '@tanstack/react-query';
import { getActivityAPIService } from '../services/activity-api.service';
import type { AuditLog, AuditLogFilters, AuditLogsResponse } from '../types';

const activityAPI = getActivityAPIService();

export const auditLogKeys = {
  all: ['auditLogs'] as const,
  lists: () => [...auditLogKeys.all, 'list'] as const,
  list: (teamId: string, filters?: AuditLogFilters) =>
    [...auditLogKeys.lists(), teamId, filters] as const,
  detail: (teamId: string, logId: string) =>
    [...auditLogKeys.all, 'detail', teamId, logId] as const,
};

export const useAuditLogs = (
  teamId: string,
  filters?: AuditLogFilters,
  options?: Omit<UseQueryOptions<AuditLogsResponse>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<AuditLogsResponse>({
    queryKey: auditLogKeys.list(teamId, filters),
    queryFn: () => activityAPI.getAuditLogs(teamId, filters),
    staleTime: 30000,
    ...options,
  });
};

export const useAuditLog = (teamId: string, logId: string) => {
  return useQuery<AuditLog>({
    queryKey: auditLogKeys.detail(teamId, logId),
    queryFn: () => activityAPI.getAuditLog(teamId, logId),
    staleTime: 300000, // 5 minutes - audit logs don't change
  });
};

export const useExportAuditLogs = (teamId: string) => {
  return useMutation({
    mutationFn: (filters?: AuditLogFilters) =>
      activityAPI.downloadAuditLogs(teamId, filters),
    onSuccess: (blob, filters) => {
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-logs-${teamId}-${Date.now()}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    },
  });
};

export default { useAuditLogs, useAuditLog, useExportAuditLogs };
