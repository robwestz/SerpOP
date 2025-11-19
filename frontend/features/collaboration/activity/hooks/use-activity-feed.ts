/**
 * Activity Feed Hooks
 * React Query hooks for activity feed management
 */

import { useQuery, useInfiniteQuery, UseQueryOptions } from '@tanstack/react-query';
import { getActivityAPIService } from '../services/activity-api.service';
import type { Activity, ActivityFilters, ActivityFeedResponse, ActivityStatsResponse } from '../types';
import { useMemo } from 'react';

const activityAPI = getActivityAPIService();

export const activityKeys = {
  all: ['activity'] as const,
  feed: (teamId: string, filters?: ActivityFilters) =>
    [...activityKeys.all, 'feed', teamId, filters] as const,
  detail: (teamId: string, activityId: string) =>
    [...activityKeys.all, 'detail', teamId, activityId] as const,
  stats: (teamId: string) => [...activityKeys.all, 'stats', teamId] as const,
  search: (teamId: string, query: string) =>
    [...activityKeys.all, 'search', teamId, query] as const,
  byUser: (teamId: string, userId: string) =>
    [...activityKeys.all, 'user', teamId, userId] as const,
  byResource: (teamId: string, resourceType: string, resourceId: string) =>
    [...activityKeys.all, 'resource', teamId, resourceType, resourceId] as const,
};

export const useActivityFeed = (
  teamId: string,
  filters?: ActivityFilters,
  options?: Omit<UseQueryOptions<ActivityFeedResponse>, 'queryKey' | 'queryFn'>
) => {
  return useQuery<ActivityFeedResponse>({
    queryKey: activityKeys.feed(teamId, filters),
    queryFn: () => activityAPI.getActivityFeed(teamId, filters),
    staleTime: 10000, // 10 seconds
    ...options,
  });
};

export const useInfiniteActivityFeed = (teamId: string, filters?: ActivityFilters) => {
  return useInfiniteQuery({
    queryKey: activityKeys.feed(teamId, filters),
    queryFn: ({ pageParam = 0 }) =>
      activityAPI.getActivityFeed(teamId, { ...filters, offset: pageParam }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextOffset : undefined,
    initialPageParam: 0,
    staleTime: 10000,
  });
};

export const useActivityStats = (teamId: string) => {
  return useQuery<ActivityStatsResponse>({
    queryKey: activityKeys.stats(teamId),
    queryFn: () => activityAPI.getActivityStats(teamId),
    staleTime: 60000, // 1 minute
  });
};

export const useSearchActivities = (teamId: string, query: string) => {
  return useQuery<Activity[]>({
    queryKey: activityKeys.search(teamId, query),
    queryFn: () => activityAPI.searchActivities(teamId, query),
    enabled: query.length > 2,
    staleTime: 30000,
  });
};

export const useActivitiesByUser = (teamId: string, userId: string, limit?: number) => {
  return useQuery<Activity[]>({
    queryKey: activityKeys.byUser(teamId, userId),
    queryFn: () => activityAPI.getActivitiesByUser(teamId, userId, limit),
    staleTime: 60000,
  });
};

export default {
  useActivityFeed,
  useInfiniteActivityFeed,
  useActivityStats,
  useSearchActivities,
  useActivitiesByUser,
};
