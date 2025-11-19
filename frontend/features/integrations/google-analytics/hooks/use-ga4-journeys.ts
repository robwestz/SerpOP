/**
 * GA4 User Journeys Hook
 *
 * React Query hook for user journey analysis including:
 * - User journey data
 * - Path analysis
 * - Sankey diagram data
 * - Drop-off analysis
 */

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ga4ApiService } from '../services/ga4-api.service';
import type {
  GA4UserJourney,
  GA4PathAnalysis,
  GA4SankeyData,
  GA4DateRange,
  GA4Filter,
  UseGA4JourneysReturn,
} from '../types';

const GA4_JOURNEYS_KEYS = {
  all: ['ga4-journeys'] as const,
  list: (connectionId: string, dateRange: GA4DateRange, filters: GA4Filter[]) =>
    [...GA4_JOURNEYS_KEYS.all, 'list', connectionId, dateRange, filters] as const,
  pathAnalysis: (connectionId: string, dateRange: GA4DateRange, options: any) =>
    [...GA4_JOURNEYS_KEYS.all, 'path-analysis', connectionId, dateRange, options] as const,
  sankeyData: (connectionId: string, dateRange: GA4DateRange, options: any) =>
    [...GA4_JOURNEYS_KEYS.all, 'sankey', connectionId, dateRange, options] as const,
};

export function useGA4Journeys(
  connectionId: string,
  initialDateRange?: GA4DateRange,
  initialFilters?: GA4Filter[]
): UseGA4JourneysReturn {
  const queryClient = useQueryClient();

  const [dateRange, setDateRange] = useState<GA4DateRange>(
    initialDateRange || {
      startDate: '7daysAgo',
      endDate: 'today',
      name: 'Last 7 days',
    }
  );

  const [filters, setFilters] = useState<GA4Filter[]>(initialFilters || []);

  const [pathOptions, setPathOptions] = useState({
    maxPathLength: 5,
    minSessionCount: 10,
  });

  const [sankeyOptions, setSankeyOptions] = useState({
    maxNodes: 20,
    minFlowSize: 5,
  });

  // Query: Get user journeys
  const {
    data: journeys = [],
    isLoading: isLoadingJourneys,
    error: journeysError,
  } = useQuery({
    queryKey: GA4_JOURNEYS_KEYS.list(connectionId, dateRange, filters),
    queryFn: () => ga4ApiService.getUserJourneys(connectionId, dateRange, filters, 1000),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Query: Get path analysis
  const {
    data: pathAnalysis = null,
    isLoading: isLoadingPaths,
    error: pathsError,
  } = useQuery({
    queryKey: GA4_JOURNEYS_KEYS.pathAnalysis(connectionId, dateRange, pathOptions),
    queryFn: () => ga4ApiService.getPathAnalysis(connectionId, dateRange, pathOptions),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000,
  });

  // Query: Get Sankey diagram data
  const {
    data: sankeyData = null,
    isLoading: isLoadingSankey,
    error: sankeyError,
  } = useQuery({
    queryKey: GA4_JOURNEYS_KEYS.sankeyData(connectionId, dateRange, sankeyOptions),
    queryFn: () => ga4ApiService.getSankeyData(connectionId, dateRange, sankeyOptions),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000,
  });

  const refetch = async () => {
    await queryClient.invalidateQueries({
      queryKey: GA4_JOURNEYS_KEYS.list(connectionId, dateRange, filters),
    });
    await queryClient.invalidateQueries({
      queryKey: GA4_JOURNEYS_KEYS.pathAnalysis(connectionId, dateRange, pathOptions),
    });
    await queryClient.invalidateQueries({
      queryKey: GA4_JOURNEYS_KEYS.sankeyData(connectionId, dateRange, sankeyOptions),
    });
  };

  return {
    journeys,
    pathAnalysis,
    sankeyData,
    isLoading: isLoadingJourneys || isLoadingPaths || isLoadingSankey,
    error: (journeysError || pathsError || sankeyError) as Error | null,
    refetch,
    setFilters,
    setDateRange,
  };
}
