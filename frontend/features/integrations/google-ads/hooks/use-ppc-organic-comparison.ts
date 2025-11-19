/**
 * usePPCOrganicComparison Hook
 *
 * Custom hook for comparing PPC (Google Ads) and Organic (GSC) performance
 * Provides insights on keyword cannibalization, ROI optimization, and budget allocation
 */

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useQuery, useMutation } from '@tantml:react-query';
import { googleAdsApiService } from '../services/google-ads-api.service';
import type {
  PPCOrganicComparison,
  DateRangeConfig,
  UsePPCOrganicComparisonReturn,
} from '../types';

const QUERY_KEYS = {
  comparison: (
    googleAdsConnectionId: string,
    gscConnectionId: string,
    keywords?: string[],
    dateRange?: DateRangeConfig
  ) =>
    [
      'google-ads',
      'ppc-organic-comparison',
      googleAdsConnectionId,
      gscConnectionId,
      keywords,
      dateRange,
    ] as const,
  singleComparison: (
    googleAdsConnectionId: string,
    gscConnectionId: string,
    keyword: string,
    dateRange?: DateRangeConfig
  ) =>
    [
      'google-ads',
      'ppc-organic-comparison',
      googleAdsConnectionId,
      gscConnectionId,
      keyword,
      dateRange,
    ] as const,
};

export function usePPCOrganicComparison(
  googleAdsConnectionId: string,
  gscConnectionId: string,
  keywords?: string[],
  dateRange?: DateRangeConfig
): UsePPCOrganicComparisonReturn {
  const [error, setError] = useState<Error | null>(null);

  // Fetch PPC vs Organic comparison data
  const {
    data: comparisons,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.comparison(googleAdsConnectionId, gscConnectionId, keywords, dateRange),
    queryFn: () =>
      googleAdsApiService.getPPCOrganicComparison(
        googleAdsConnectionId,
        gscConnectionId,
        keywords,
        dateRange
      ),
    enabled: !!googleAdsConnectionId && !!gscConnectionId,
    staleTime: 10 * 60 * 1000, // 10 minutes - this data changes slowly
    retry: 2,
  });

  // Export data mutation
  const exportDataMutation = useMutation({
    mutationFn: async (format: 'csv' | 'excel') => {
      if (!comparisons || comparisons.length === 0) {
        throw new Error('No data to export');
      }

      const keywordList = comparisons.map((c) => c.keyword);
      return googleAdsApiService.exportPPCOrganicComparison(
        googleAdsConnectionId,
        gscConnectionId,
        keywordList,
        dateRange || { type: 'preset', preset: 'last_30_days' },
        format
      );
    },
    onError: (error: Error) => {
      setError(error);
    },
  });

  // Get comparison for a specific keyword
  const getComparison = useCallback(
    (keyword: string): PPCOrganicComparison | undefined => {
      return comparisons?.find(
        (c) => c.keyword.toLowerCase() === keyword.toLowerCase()
      );
    },
    [comparisons]
  );

  // Export data
  const exportData = useCallback(
    async (format: 'csv' | 'excel'): Promise<void> => {
      const blob = await exportDataMutation.mutateAsync(format);

      // Download the file
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ppc-organic-comparison-${Date.now()}.${format === 'excel' ? 'xlsx' : 'csv'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    [exportDataMutation]
  );

  // Calculate aggregated metrics
  const aggregatedMetrics = useMemo(() => {
    if (!comparisons || comparisons.length === 0) {
      return null;
    }

    const totalPPCClicks = comparisons.reduce((sum, c) => sum + c.ppcData.clicks, 0);
    const totalOrganicClicks = comparisons.reduce((sum, c) => sum + c.organicData.clicks, 0);
    const totalClicks = totalPPCClicks + totalOrganicClicks;
    const totalCost = comparisons.reduce((sum, c) => sum + c.ppcData.cost, 0);
    const totalRevenue = comparisons.reduce((sum, c) => sum + c.combined.totalRevenue, 0);

    const avgCannibalizationScore =
      comparisons.reduce((sum, c) => sum + c.combined.cannibalizationScore, 0) /
      comparisons.length;

    const highCannibalization = comparisons.filter(
      (c) => c.combined.cannibalizationScore > 70
    ).length;

    return {
      totalClicks,
      totalPPCClicks,
      totalOrganicClicks,
      ppcPercentage: (totalPPCClicks / totalClicks) * 100,
      organicPercentage: (totalOrganicClicks / totalClicks) * 100,
      totalCost,
      totalRevenue,
      roi: totalCost > 0 ? ((totalRevenue - totalCost) / totalCost) * 100 : 0,
      avgCannibalizationScore,
      highCannibalizationCount: highCannibalization,
      keywordCount: comparisons.length,
    };
  }, [comparisons]);

  // Get keywords with high cannibalization (score > 70)
  const highCannibalizationKeywords = useMemo(() => {
    if (!comparisons) return [];
    return comparisons
      .filter((c) => c.combined.cannibalizationScore > 70)
      .sort((a, b) => b.combined.cannibalizationScore - a.combined.cannibalizationScore);
  }, [comparisons]);

  // Get keywords where pausing PPC is recommended
  const pausePPCCandidates = useMemo(() => {
    if (!comparisons) return [];
    return comparisons.filter((c) =>
      c.recommendations.some((r) => r.type === 'pause_ppc' && r.priority === 'high')
    );
  }, [comparisons]);

  // Get keywords needing organic improvement
  const organicImprovementCandidates = useMemo(() => {
    if (!comparisons) return [];
    return comparisons.filter(
      (c) =>
        c.organicData.position > 10 &&
        c.ppcData.conversions > 0 &&
        c.recommendations.some((r) => r.type === 'improve_organic')
    );
  }, [comparisons]);

  // Get keywords with bid adjustment recommendations
  const bidAdjustmentCandidates = useMemo(() => {
    if (!comparisons) return [];
    return comparisons.filter((c) =>
      c.recommendations.some((r) => r.type === 'bid_adjustment')
    );
  }, [comparisons]);

  // Calculate potential savings by pausing high cannibalization keywords
  const potentialSavings = useMemo(() => {
    if (!pausePPCCandidates.length) return 0;
    return pausePPCCandidates.reduce(
      (sum, c) => sum + (c.recommendations.find((r) => r.type === 'pause_ppc')?.expectedImpact?.costChange || 0),
      0
    );
  }, [pausePPCCandidates]);

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    comparisons: comparisons || [],
    isLoading: isLoading || exportDataMutation.isPending,
    error,
    refetch,
    getComparison,
    exportData,
    // Additional computed properties
    aggregatedMetrics,
    highCannibalizationKeywords,
    pausePPCCandidates,
    organicImprovementCandidates,
    bidAdjustmentCandidates,
    potentialSavings,
  };
}

/**
 * usePPCOrganicKeywordComparison Hook
 *
 * Hook for detailed comparison of a single keyword
 */
export function usePPCOrganicKeywordComparison(
  googleAdsConnectionId: string,
  gscConnectionId: string,
  keyword: string,
  dateRange?: DateRangeConfig
) {
  const [error, setError] = useState<Error | null>(null);

  const {
    data: comparison,
    isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: QUERY_KEYS.singleComparison(
      googleAdsConnectionId,
      gscConnectionId,
      keyword,
      dateRange
    ),
    queryFn: () =>
      googleAdsApiService.getKeywordComparison(
        googleAdsConnectionId,
        gscConnectionId,
        keyword,
        dateRange
      ),
    enabled: !!googleAdsConnectionId && !!gscConnectionId && !!keyword,
    staleTime: 10 * 60 * 1000,
  });

  // Calculate click distribution
  const clickDistribution = useMemo(() => {
    if (!comparison) return null;

    const total = comparison.combined.totalClicks;
    return {
      ppc: {
        clicks: comparison.ppcData.clicks,
        percentage: (comparison.ppcData.clicks / total) * 100,
      },
      organic: {
        clicks: comparison.organicData.clicks,
        percentage: (comparison.organicData.clicks / total) * 100,
      },
    };
  }, [comparison]);

  // Get prioritized recommendation
  const primaryRecommendation = useMemo(() => {
    if (!comparison || !comparison.recommendations.length) return null;

    // Find high priority recommendation first
    const highPriority = comparison.recommendations.find((r) => r.priority === 'high');
    if (highPriority) return highPriority;

    // Otherwise return first medium priority
    const mediumPriority = comparison.recommendations.find((r) => r.priority === 'medium');
    if (mediumPriority) return mediumPriority;

    // Last resort, return first recommendation
    return comparison.recommendations[0];
  }, [comparison]);

  useEffect(() => {
    if (queryError) {
      setError(queryError as Error);
    }
  }, [queryError]);

  return {
    comparison: comparison || null,
    clickDistribution,
    primaryRecommendation,
    isLoading,
    error,
    refetch,
  };
}

/**
 * usePPCOrganicAnalytics Hook
 *
 * Hook for advanced analytics on PPC vs Organic performance
 */
export function usePPCOrganicAnalytics(
  googleAdsConnectionId: string,
  gscConnectionId: string,
  dateRange?: DateRangeConfig
) {
  const { comparisons, isLoading, error } = usePPCOrganicComparison(
    googleAdsConnectionId,
    gscConnectionId,
    undefined,
    dateRange
  );

  // Segment keywords by cannibalization score
  const cannibalizationSegments = useMemo(() => {
    if (!comparisons) return { low: [], medium: [], high: [] };

    return {
      low: comparisons.filter((c) => c.combined.cannibalizationScore < 40),
      medium: comparisons.filter(
        (c) => c.combined.cannibalizationScore >= 40 && c.combined.cannibalizationScore <= 70
      ),
      high: comparisons.filter((c) => c.combined.cannibalizationScore > 70),
    };
  }, [comparisons]);

  // Calculate efficiency scores
  const efficiencyMetrics = useMemo(() => {
    if (!comparisons || comparisons.length === 0) return null;

    const totalCost = comparisons.reduce((sum, c) => sum + c.ppcData.cost, 0);
    const totalRevenue = comparisons.reduce((sum, c) => sum + c.combined.totalRevenue, 0);
    const totalPPCClicks = comparisons.reduce((sum, c) => sum + c.ppcData.clicks, 0);
    const totalOrganicClicks = comparisons.reduce((sum, c) => sum + c.organicData.clicks, 0);

    const avgPPCCost = totalCost / totalPPCClicks;
    const organicValue = totalOrganicClicks * avgPPCCost; // Estimated value of organic traffic

    return {
      costPerClick: avgPPCCost,
      revenuePerClick: totalRevenue / (totalPPCClicks + totalOrganicClicks),
      organicTrafficValue: organicValue,
      blendedROI: totalCost > 0 ? ((totalRevenue - totalCost) / totalCost) * 100 : 0,
      organicContribution: (totalOrganicClicks / (totalPPCClicks + totalOrganicClicks)) * 100,
    };
  }, [comparisons]);

  // Top opportunities for optimization
  const optimizationOpportunities = useMemo(() => {
    if (!comparisons) return [];

    const opportunities = comparisons
      .map((c) => {
        const highPriorityRecs = c.recommendations.filter((r) => r.priority === 'high');
        if (highPriorityRecs.length === 0) return null;

        const totalImpact = highPriorityRecs.reduce((sum, r) => {
          const costSaving = Math.abs(r.expectedImpact?.costChange || 0);
          const revenueGain = r.expectedImpact?.revenueChange || 0;
          return sum + costSaving + revenueGain;
        }, 0);

        return {
          keyword: c.keyword,
          recommendations: highPriorityRecs,
          estimatedImpact: totalImpact,
          currentCost: c.ppcData.cost,
          cannibalizationScore: c.combined.cannibalizationScore,
        };
      })
      .filter((o) => o !== null)
      .sort((a, b) => b!.estimatedImpact - a!.estimatedImpact)
      .slice(0, 10);

    return opportunities as NonNullable<typeof opportunities[0]>[];
  }, [comparisons]);

  return {
    comparisons,
    cannibalizationSegments,
    efficiencyMetrics,
    optimizationOpportunities,
    isLoading,
    error,
  };
}

export default usePPCOrganicComparison;
