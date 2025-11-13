/**
 * useSEMrush Hook
 *
 * Hooks for SEMrush-specific data fetching
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { thirdPartyApiService } from '../services/third-party-api.service';
import type {
  SEMrushDomainMetrics,
  SEMrushBacklinkData,
  SEMrushKeywordData,
  UseThirdPartyDataReturn,
} from '../types';

export function useSEMrushDomainMetrics(domain: string): UseThirdPartyDataReturn<SEMrushDomainMetrics> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['semrush', 'domain-metrics', domain],
    queryFn: () => thirdPartyApiService.semrushDomainMetrics(domain),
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
    quotaUsed: 10,
    cost: 10,
    provider: 'semrush',
  };
}

export function useSEMrushBacklinks(
  domain: string,
  limit: number = 100
): UseThirdPartyDataReturn<SEMrushBacklinkData[]> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['semrush', 'backlinks', domain, limit],
    queryFn: () => thirdPartyApiService.semrushBacklinks(domain, limit),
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
    quotaUsed: 10,
    cost: 10,
    provider: 'semrush',
  };
}

export function useSEMrushKeywords(keyword: string): UseThirdPartyDataReturn<SEMrushKeywordData> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['semrush', 'keywords', keyword],
    queryFn: () => thirdPartyApiService.semrushKeywords(keyword),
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
    quotaUsed: 10,
    cost: 10,
    provider: 'semrush',
  };
}
