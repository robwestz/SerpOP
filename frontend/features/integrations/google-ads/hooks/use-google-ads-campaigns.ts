/**
 * useGoogleAdsCampaigns Hook
 *
 * Custom hook for managing Google Ads campaigns
 * Handles campaign fetching, updates, and performance metrics
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { googleAdsApiService } from '../services/google-ads-api.service';
import type {
  GoogleAdsCampaign,
  GoogleAdsAdGroup,
  GoogleAdsKeyword,
  GoogleAd,
  GoogleAdsFilter,
  DateRangeConfig,
  CampaignMetrics,
  UseGoogleAdsCampaignsReturn,
} from '../types';

const QUERY_KEYS = {
  campaigns: (connectionId: string) => ['google-ads', 'campaigns', connectionId] as const,
  campaign: (connectionId: string, campaignId: string) =>
    ['google-ads', 'campaigns', connectionId, campaignId] as const,
  campaignMetrics: (connectionId: string, campaignId: string, dateRange: DateRangeConfig) =>
    ['google-ads', 'campaigns', connectionId, campaignId, 'metrics', dateRange] as const,
  adGroups: (connectionId: string, campaignId: string) =>
    ['google-ads', 'ad-groups', connectionId, campaignId] as const,
  keywords: (connectionId: string, campaignId: string, adGroupId: string) =>
    ['google-ads', 'keywords', connectionId, campaignId, adGroupId] as const,
  ads: (connectionId: string, campaignId: string, adGroupId: string) =>
    ['google-ads', 'ads', connectionId, campaignId, adGroupId] as const,
};

export function useGoogleAdsCampaigns(
  connectionId: string,
  filters?: GoogleAdsFilter[],
  dateRange?: DateRangeConfig
): UseGoogleAdsCampaignsReturn {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  // Fetch campaigns
  const {
    data: campaigns,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [...QUERY_KEYS.campaigns(connectionId), filters, dateRange],
    queryFn: () => googleAdsApiService.getCampaigns(connectionId, filters, dateRange),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });

  // Update campaign mutation
  const updateCampaignMutation = useMutation({
    mutationFn: async ({
      campaignId,
      updates,
    }: {
      campaignId: string;
      updates: Partial<GoogleAdsCampaign>;
    }) => {
      // Handle different types of updates
      if ('status' in updates && updates.status) {
        return googleAdsApiService.updateCampaignStatus(
          connectionId,
          campaignId,
          updates.status as 'enabled' | 'paused'
        );
      }
      if ('budget' in updates && updates.budget?.amountMicros) {
        return googleAdsApiService.updateCampaignBudget(
          connectionId,
          campaignId,
          updates.budget.amountMicros
        );
      }
      throw new Error('Unsupported update type');
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.campaign(connectionId, variables.campaignId),
      });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.campaigns(connectionId),
      });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Get campaign by ID
  const getCampaign = useCallback(
    (id: string): GoogleAdsCampaign | undefined => {
      return campaigns?.find((c) => c.id === id);
    },
    [campaigns]
  );

  // Update campaign
  const updateCampaign = useCallback(
    async (id: string, updates: Partial<GoogleAdsCampaign>): Promise<void> => {
      await updateCampaignMutation.mutateAsync({ campaignId: id, updates });
    },
    [updateCampaignMutation]
  );

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    campaigns: campaigns || [],
    isLoading: isLoading || updateCampaignMutation.isPending,
    error,
    refetch,
    getCampaign,
    updateCampaign,
  };
}

/**
 * useGoogleAdsCampaign Hook
 *
 * Hook for managing a single campaign with detailed metrics
 */
export function useGoogleAdsCampaign(
  connectionId: string,
  campaignId: string,
  dateRange?: DateRangeConfig
) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  // Fetch campaign details
  const {
    data: campaign,
    isLoading: campaignLoading,
    error: campaignError,
  } = useQuery({
    queryKey: QUERY_KEYS.campaign(connectionId, campaignId),
    queryFn: () => googleAdsApiService.getCampaign(connectionId, campaignId),
    enabled: !!connectionId && !!campaignId,
    staleTime: 5 * 60 * 1000,
  });

  // Fetch campaign metrics
  const {
    data: metrics,
    isLoading: metricsLoading,
    error: metricsError,
  } = useQuery({
    queryKey: dateRange
      ? QUERY_KEYS.campaignMetrics(connectionId, campaignId, dateRange)
      : ['google-ads', 'campaigns', connectionId, campaignId, 'metrics'],
    queryFn: () =>
      dateRange
        ? googleAdsApiService.getCampaignMetrics(connectionId, campaignId, dateRange)
        : Promise.resolve(campaign?.metrics),
    enabled: !!connectionId && !!campaignId && (!!dateRange || !!campaign),
    staleTime: 2 * 60 * 1000,
  });

  useEffect(() => {
    if (campaignError || metricsError) {
      setError((campaignError || metricsError) as Error);
    }
  }, [campaignError, metricsError]);

  return {
    campaign: campaign || null,
    metrics: metrics || null,
    isLoading: campaignLoading || metricsLoading,
    error,
  };
}

/**
 * useGoogleAdsAdGroups Hook
 *
 * Hook for managing ad groups within a campaign
 */
export function useGoogleAdsAdGroups(
  connectionId: string,
  campaignId: string,
  dateRange?: DateRangeConfig
) {
  const [error, setError] = useState<Error | null>(null);

  const {
    data: adGroups,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [...QUERY_KEYS.adGroups(connectionId, campaignId), dateRange],
    queryFn: () => googleAdsApiService.getAdGroups(connectionId, campaignId, dateRange),
    enabled: !!connectionId && !!campaignId,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    adGroups: adGroups || [],
    isLoading,
    error,
    refetch,
  };
}

/**
 * useGoogleAdsKeywords Hook
 *
 * Hook for managing keywords within an ad group
 */
export function useGoogleAdsKeywords(
  connectionId: string,
  campaignId: string,
  adGroupId: string,
  dateRange?: DateRangeConfig
) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<Error | null>(null);

  const {
    data: keywords,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: [...QUERY_KEYS.keywords(connectionId, campaignId, adGroupId), dateRange],
    queryFn: () => googleAdsApiService.getKeywords(connectionId, campaignId, adGroupId, dateRange),
    enabled: !!connectionId && !!campaignId && !!adGroupId,
    staleTime: 5 * 60 * 1000,
  });

  // Update keyword bid mutation
  const updateKeywordBidMutation = useMutation({
    mutationFn: async ({ keywordId, cpcBidMicros }: { keywordId: string; cpcBidMicros: number }) => {
      return googleAdsApiService.updateKeywordBid(connectionId, keywordId, cpcBidMicros);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.keywords(connectionId, campaignId, adGroupId),
      });
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  const updateKeywordBid = useCallback(
    async (keywordId: string, cpcBidMicros: number) => {
      await updateKeywordBidMutation.mutateAsync({ keywordId, cpcBidMicros });
    },
    [updateKeywordBidMutation]
  );

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    keywords: keywords || [],
    isLoading: isLoading || updateKeywordBidMutation.isPending,
    error,
    refetch,
    updateKeywordBid,
  };
}

/**
 * useGoogleAdsAllKeywords Hook
 *
 * Hook for fetching all keywords across all campaigns
 */
export function useGoogleAdsAllKeywords(
  connectionId: string,
  filters?: GoogleAdsFilter[],
  dateRange?: DateRangeConfig
) {
  const [error, setError] = useState<Error | null>(null);

  const {
    data: keywords,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['google-ads', 'all-keywords', connectionId, filters, dateRange],
    queryFn: () => googleAdsApiService.getAllKeywords(connectionId, filters, dateRange),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000,
  });

  // Group keywords by quality score
  const keywordsByQualityScore = useMemo(() => {
    if (!keywords) return {};

    const grouped: Record<number, GoogleAdsKeyword[]> = {};
    keywords.forEach((keyword) => {
      const score = keyword.qualityScore.score;
      if (!grouped[score]) {
        grouped[score] = [];
      }
      grouped[score].push(keyword);
    });

    return grouped;
  }, [keywords]);

  // Get low quality score keywords (score <= 5)
  const lowQualityKeywords = useMemo(() => {
    if (!keywords) return [];
    return keywords.filter((k) => k.qualityScore.score <= 5);
  }, [keywords]);

  // Get high performing keywords (CTR > avg, conversions > 0)
  const highPerformingKeywords = useMemo(() => {
    if (!keywords) return [];
    const avgCtr = keywords.reduce((sum, k) => sum + k.metrics.ctr, 0) / keywords.length;
    return keywords.filter((k) => k.metrics.ctr > avgCtr && k.metrics.conversions > 0);
  }, [keywords]);

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    keywords: keywords || [],
    keywordsByQualityScore,
    lowQualityKeywords,
    highPerformingKeywords,
    isLoading,
    error,
    refetch,
  };
}

export default useGoogleAdsCampaigns;
