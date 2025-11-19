/**
 * useAlertRules Hook
 * React Query hooks for alert rule management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult } from '@tanstack/react-query'
import { useToast } from '@/hooks/use-toast'
import { alertService } from '../services/alert-api.service'
import {
  AlertRule,
  AlertRuleTemplate,
  CreateAlertRuleRequest,
  UpdateAlertRuleRequest,
  GetAlertRulesRequest,
  GetAlertRulesResponse,
  TestAlertRuleRequest,
  TestAlertRuleResponse,
} from '../types'

// ============================================================================
// Query Keys
// ============================================================================

export const alertRuleKeys = {
  all: ['alert-rules'] as const,
  lists: () => [...alertRuleKeys.all, 'list'] as const,
  list: (filters: GetAlertRulesRequest) =>
    [...alertRuleKeys.lists(), filters] as const,
  details: () => [...alertRuleKeys.all, 'detail'] as const,
  detail: (id: string) => [...alertRuleKeys.details(), id] as const,
  templates: () => [...alertRuleKeys.all, 'templates'] as const,
  template: (id: string) => [...alertRuleKeys.templates(), id] as const,
  recommendations: () => [...alertRuleKeys.all, 'recommendations'] as const,
}

// ============================================================================
// Get Alert Rules Hook
// ============================================================================

export interface UseAlertRulesOptions extends GetAlertRulesRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch alert rules with filters
 */
export const useAlertRules = (
  options: UseAlertRulesOptions = {}
): UseQueryResult<GetAlertRulesResponse, Error> => {
  const { enabled = true, refetchInterval, ...filters } = options

  return useQuery({
    queryKey: alertRuleKeys.list(filters),
    queryFn: () => alertService.getAlertRules(filters),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Get Single Alert Rule Hook
// ============================================================================

export interface UseAlertRuleOptions {
  enabled?: boolean
}

/**
 * Hook to fetch a single alert rule by ID
 */
export const useAlertRule = (
  ruleId: string,
  options: UseAlertRuleOptions = {}
): UseQueryResult<AlertRule, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: alertRuleKeys.detail(ruleId),
    queryFn: () => alertService.getAlertRule(ruleId),
    enabled: enabled && !!ruleId,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Alert Rule Templates Hook
// ============================================================================

/**
 * Hook to fetch alert rule templates
 */
export const useAlertRuleTemplates = (
  options: { enabled?: boolean } = {}
): UseQueryResult<AlertRuleTemplate[], Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: alertRuleKeys.templates(),
    queryFn: () => alertService.getAlertRuleTemplates(),
    enabled,
    staleTime: 10 * 60 * 1000, // 10 minutes
    gcTime: 30 * 60 * 1000, // 30 minutes
    retry: 2,
  })
}

// ============================================================================
// Get Single Alert Rule Template Hook
// ============================================================================

/**
 * Hook to fetch a single alert rule template
 */
export const useAlertRuleTemplate = (
  templateId: string,
  options: { enabled?: boolean } = {}
): UseQueryResult<AlertRuleTemplate, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: alertRuleKeys.template(templateId),
    queryFn: () => alertService.getAlertRuleTemplate(templateId),
    enabled: enabled && !!templateId,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Get Recommended Alert Rules Hook
// ============================================================================

/**
 * Hook to fetch recommended alert rules
 */
export const useRecommendedAlertRules = (
  options: { enabled?: boolean } = {}
): UseQueryResult<
  {
    recommendations: {
      template: AlertRuleTemplate
      reason: string
      priority: number
    }[]
  },
  Error
> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: alertRuleKeys.recommendations(),
    queryFn: () => alertService.getRecommendedAlertRules(),
    enabled,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 15 * 60 * 1000, // 15 minutes
    retry: 2,
  })
}

// ============================================================================
// Create Alert Rule Mutation
// ============================================================================

/**
 * Hook to create a new alert rule
 */
export const useCreateAlertRule = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (data: CreateAlertRuleRequest) =>
      alertService.createAlertRule(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.lists() })

      toast({
        title: 'Alert rule created',
        description: `Alert rule "${data.name}" has been created successfully.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create alert rule.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Update Alert Rule Mutation
// ============================================================================

/**
 * Hook to update an alert rule
 */
export const useUpdateAlertRule = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({
      ruleId,
      data,
    }: {
      ruleId: string
      data: UpdateAlertRuleRequest
    }) => alertService.updateAlertRule(ruleId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.detail(data.id) })

      toast({
        title: 'Alert rule updated',
        description: `Alert rule "${data.name}" has been updated successfully.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to update alert rule.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Delete Alert Rule Mutation
// ============================================================================

/**
 * Hook to delete an alert rule
 */
export const useDeleteAlertRule = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (ruleId: string) => alertService.deleteAlertRule(ruleId),
    onSuccess: (_, ruleId) => {
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.lists() })
      queryClient.removeQueries({ queryKey: alertRuleKeys.detail(ruleId) })

      toast({
        title: 'Alert rule deleted',
        description: 'The alert rule has been deleted successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete alert rule.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Toggle Alert Rule Mutation
// ============================================================================

/**
 * Hook to enable/disable an alert rule
 */
export const useToggleAlertRule = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ ruleId, enabled }: { ruleId: string; enabled: boolean }) =>
      alertService.toggleAlertRule(ruleId, enabled),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.lists() })
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.detail(data.id) })

      toast({
        title: data.enabled ? 'Alert rule enabled' : 'Alert rule disabled',
        description: `Alert rule "${data.name}" has been ${
          data.enabled ? 'enabled' : 'disabled'
        }.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to toggle alert rule.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Test Alert Rule Mutation
// ============================================================================

/**
 * Hook to test an alert rule
 */
export const useTestAlertRule = () => {
  const { toast } = useToast()

  return useMutation({
    mutationFn: (data: TestAlertRuleRequest) =>
      alertService.testAlertRule(data),
    onSuccess: (data: TestAlertRuleResponse) => {
      const successCount = data.results.filter((r) => r.success).length
      const totalCount = data.results.length

      toast({
        title: 'Alert test completed',
        description: `${successCount} of ${totalCount} notifications sent successfully.`,
        variant: successCount === totalCount ? 'default' : 'destructive',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to test alert rule.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Duplicate Alert Rule Mutation
// ============================================================================

/**
 * Hook to duplicate an alert rule
 */
export const useDuplicateAlertRule = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (ruleId: string) => alertService.duplicateAlertRule(ruleId),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.lists() })

      toast({
        title: 'Alert rule duplicated',
        description: `Alert rule "${data.name}" has been duplicated successfully.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to duplicate alert rule.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Create Alert Rule from Template Mutation
// ============================================================================

/**
 * Hook to create an alert rule from a template
 */
export const useCreateAlertRuleFromTemplate = () => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({
      templateId,
      customizations,
    }: {
      templateId: string
      customizations?: Partial<CreateAlertRuleRequest>
    }) => alertService.createAlertRuleFromTemplate(templateId, customizations),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: alertRuleKeys.lists() })

      toast({
        title: 'Alert rule created from template',
        description: `Alert rule "${data.name}" has been created successfully.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create alert rule from template.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get enabled alert rules
 */
export const getEnabledRules = (rules: AlertRule[]): AlertRule[] => {
  return rules.filter((rule) => rule.enabled)
}

/**
 * Get disabled alert rules
 */
export const getDisabledRules = (rules: AlertRule[]): AlertRule[] => {
  return rules.filter((rule) => !rule.enabled)
}

/**
 * Sort rules by trigger count
 */
export const sortRulesByTriggerCount = (rules: AlertRule[]): AlertRule[] => {
  return [...rules].sort((a, b) => b.triggerCount - a.triggerCount)
}

/**
 * Sort rules by name
 */
export const sortRulesByName = (rules: AlertRule[]): AlertRule[] => {
  return [...rules].sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Group rules by category
 */
export const groupRulesByCategory = (
  rules: AlertRule[]
): Record<string, AlertRule[]> => {
  return rules.reduce((acc, rule) => {
    const category = rule.category
    if (!acc[category]) {
      acc[category] = []
    }
    acc[category].push(rule)
    return acc
  }, {} as Record<string, AlertRule[]>)
}
