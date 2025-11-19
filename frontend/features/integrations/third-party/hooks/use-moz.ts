/**
 * useMoz Hook
 *
 * Hooks for Moz-specific data fetching
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { thirdPartyApiService } from '../services/third-party-api.service';
import type {
  MozDomainMetrics,
  MozLinkData,
  MozKeywordData,
  UseThirdPartyDataReturn,
} from '../types';

export function useMozDomainMetrics(domain: string): UseThirdPartyDataReturn<MozDomainMetrics> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['moz', 'domain-metrics', domain],
    queryFn: () => thirdPartyApiService.mozDomainMetrics(domain),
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
    provider: 'moz',
  };
}

export function useMozBacklinks(
  domain: string,
  limit: number = 100
): UseThirdPartyDataReturn<MozLinkData[]> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['moz', 'backlinks', domain, limit],
    queryFn: () => thirdPartyApiService.mozBacklinks(domain, limit),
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
    quotaUsed: 1,
    cost: 1,
    provider: 'moz',
  };
}

export function useMozKeywords(keyword: string): UseThirdPartyDataReturn<MozKeywordData> {
  const [error, setError] = useState<Error | null>(null);

  const {
    data,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['moz', 'keywords', keyword],
    queryFn: () => thirdPartyApiService.mozKeywords(keyword),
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
    provider: 'moz',
  };
}
