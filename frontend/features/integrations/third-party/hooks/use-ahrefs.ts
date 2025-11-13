/**
 * useAhrefs Hook
 *
 * Hooks for Ahrefs-specific data fetching
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { thirdPartyApiService } from '../services/third-party-api.service';
import type {
  AhrefsDomainMetrics,
  AhrefsBacklinkData,
  AhrefsKeywordData,
  UseThirdPartyDataReturn,
} from '../types';

export function useAhrefsDomainMetrics(domain: string): UseThirdPartyDataReturn<AhrefsDomainMetrics> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['ahrefs', 'domain-metrics', domain],
    queryFn: () => thirdPartyApiService.ahrefsDomainMetrics(domain),
    enabled: !!domain,
    staleTime: 10 * 60 * 1000,
  });

  useEffect(() => {
    if (queryError) setError(queryError as Error);
  }, [queryError]);

  return {
    data: data || null,
    isLoading,
    error,
    refetch,
    quotaUsed: 1,
    cost: 1,
    provider: 'ahrefs',
  };
}

export function useAhrefsBacklinks(
  domain: string,
  limit: number = 100
): UseThirdPartyDataReturn<AhrefsBacklinkData[]> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['ahrefs', 'backlinks', domain, limit],
    queryFn: () => thirdPartyApiService.ahrefsBacklinks(domain, limit),
    enabled: !!domain,
    staleTime: 30 * 60 * 1000,
  });

  useEffect(() => {
    if (queryError) setError(queryError as Error);
  }, [queryError]);

  return {
    data: data || null,
    isLoading,
    error,
    refetch,
    quotaUsed: 5,
    cost: 5,
    provider: 'ahrefs',
  };
}

export function useAhrefsKeywords(keyword: string): UseThirdPartyDataReturn<AhrefsKeywordData> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['ahrefs', 'keywords', keyword],
    queryFn: () => thirdPartyApiService.ahrefsKeywords(keyword),
    enabled: !!keyword,
    staleTime: 60 * 60 * 1000,
  });

  useEffect(() => {
    if (queryError) setError(queryError as Error);
  }, [queryError]);

  return {
    data: data || null,
    isLoading,
    error,
    refetch,
    quotaUsed: 1,
    cost: 1,
    provider: 'ahrefs',
  };
}
