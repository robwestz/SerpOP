/**
 * GA4 Event Tracking Hook
 *
 * React Query hook for event tracking and management including:
 * - Event data fetching
 * - Conversion event management
 * - Event tracking
 * - Real-time event monitoring
 */

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ga4ApiService } from '../services/ga4-api.service';
import type {
  GA4Event,
  GA4EventTracking,
  GA4ConversionEvent,
  GA4DateRange,
  GA4Filter,
  UseGA4EventsReturn,
} from '../types';
import { useToast } from '@/components/ui/use-toast';

const GA4_EVENTS_KEYS = {
  all: ['ga4-events'] as const,
  list: (connectionId: string, dateRange: GA4DateRange, filters: GA4Filter[]) =>
    [...GA4_EVENTS_KEYS.all, 'list', connectionId, dateRange, filters] as const,
  tracking: (connectionId: string, dateRange: GA4DateRange) =>
    [...GA4_EVENTS_KEYS.all, 'tracking', connectionId, dateRange] as const,
  conversions: (connectionId: string) =>
    [...GA4_EVENTS_KEYS.all, 'conversions', connectionId] as const,
};

export function useGA4Events(
  connectionId: string,
  initialDateRange?: GA4DateRange
): UseGA4EventsReturn {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [dateRange, setDateRange] = useState<GA4DateRange>(
    initialDateRange || {
      startDate: '7daysAgo',
      endDate: 'today',
      name: 'Last 7 days',
    }
  );

  const [filters, setFilters] = useState<GA4Filter[]>([]);

  // Query: Get events
  const {
    data: events = [],
    isLoading: isLoadingEvents,
    error: eventsError,
  } = useQuery({
    queryKey: GA4_EVENTS_KEYS.list(connectionId, dateRange, filters),
    queryFn: () => ga4ApiService.getEvents(connectionId, dateRange, filters),
    enabled: !!connectionId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });

  // Query: Get event tracking summary
  const {
    data: eventTracking = null,
    isLoading: isLoadingTracking,
    error: trackingError,
  } = useQuery({
    queryKey: GA4_EVENTS_KEYS.tracking(connectionId, dateRange),
    queryFn: () => ga4ApiService.getEventTracking(connectionId, dateRange),
    enabled: !!connectionId,
    staleTime: 2 * 60 * 1000,
  });

  // Query: Get conversion events
  const {
    data: conversionEvents = [],
    isLoading: isLoadingConversions,
    error: conversionsError,
  } = useQuery({
    queryKey: GA4_EVENTS_KEYS.conversions(connectionId),
    queryFn: () => ga4ApiService.getConversionEvents(connectionId),
    enabled: !!connectionId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  // Mutation: Track event
  const trackEventMutation = useMutation({
    mutationFn: ({ eventName, parameters }: { eventName: string; parameters?: Record<string, any> }) =>
      ga4ApiService.trackEvent(connectionId, eventName, parameters),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: GA4_EVENTS_KEYS.list(connectionId, dateRange, filters) });
      toast({
        title: 'Event Tracked',
        description: 'Event has been tracked successfully',
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Tracking Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation: Mark as conversion
  const markAsConversionMutation = useMutation({
    mutationFn: (eventName: string) => ga4ApiService.markAsConversion(connectionId, eventName),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: GA4_EVENTS_KEYS.conversions(connectionId) });
      toast({
        title: 'Conversion Event Created',
        description: `"${data.eventName}" is now tracked as a conversion`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Operation Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  // Mutation: Unmark conversion
  const unmarkConversionMutation = useMutation({
    mutationFn: (eventName: string) => ga4ApiService.unmarkConversion(connectionId, eventName),
    onSuccess: (_, eventName) => {
      queryClient.invalidateQueries({ queryKey: GA4_EVENTS_KEYS.conversions(connectionId) });
      toast({
        title: 'Conversion Removed',
        description: `"${eventName}" is no longer tracked as a conversion`,
      });
    },
    onError: (error: Error) => {
      toast({
        title: 'Operation Failed',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  const refetch = async () => {
    await queryClient.invalidateQueries({
      queryKey: GA4_EVENTS_KEYS.list(connectionId, dateRange, filters),
    });
    await queryClient.invalidateQueries({
      queryKey: GA4_EVENTS_KEYS.tracking(connectionId, dateRange),
    });
  };

  return {
    events,
    eventTracking,
    conversionEvents,
    isLoading: isLoadingEvents || isLoadingTracking || isLoadingConversions,
    error: (eventsError || trackingError || conversionsError) as Error | null,
    refetch,
    trackEvent: (eventName, parameters) =>
      trackEventMutation.mutateAsync({ eventName, parameters }),
    markAsConversion: (eventName) => markAsConversionMutation.mutateAsync(eventName),
    unmarkConversion: (eventName) => unmarkConversionMutation.mutateAsync(eventName),
  };
}
