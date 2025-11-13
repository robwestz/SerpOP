/**
 * Change History Hooks
 * React Query hooks for resource change history
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getActivityAPIService } from '../services/activity-api.service';
import type { ChangeHistoryResponse } from '../types';

const activityAPI = getActivityAPIService();

export const changeHistoryKeys = {
  all: ['changeHistory'] as const,
  history: (teamId: string, resourceType: string, resourceId: string) =>
    [...changeHistoryKeys.all, teamId, resourceType, resourceId] as const,
  compare: (
    teamId: string,
    resourceType: string,
    resourceId: string,
    v1: string,
    v2: string
  ) => [...changeHistoryKeys.all, 'compare', teamId, resourceType, resourceId, v1, v2] as const,
};

export const useChangeHistory = (
  teamId: string,
  resourceType: string,
  resourceId: string
) => {
  return useQuery<ChangeHistoryResponse>({
    queryKey: changeHistoryKeys.history(teamId, resourceType, resourceId),
    queryFn: () => activityAPI.getChangeHistory(teamId, resourceType, resourceId),
    staleTime: 60000,
  });
};

export const useCompareVersions = (
  teamId: string,
  resourceType: string,
  resourceId: string,
  version1: string,
  version2: string
) => {
  return useQuery({
    queryKey: changeHistoryKeys.compare(
      teamId,
      resourceType,
      resourceId,
      version1,
      version2
    ),
    queryFn: () =>
      activityAPI.compareVersions(teamId, resourceType, resourceId, version1, version2),
    enabled: !!version1 && !!version2,
    staleTime: 300000,
  });
};

export const useRestoreVersion = (
  teamId: string,
  resourceType: string,
  resourceId: string
) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (versionId: string) =>
      activityAPI.restoreVersion(teamId, resourceType, resourceId, versionId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: changeHistoryKeys.history(teamId, resourceType, resourceId),
      });
    },
  });
};

export default { useChangeHistory, useCompareVersions, useRestoreVersion };
