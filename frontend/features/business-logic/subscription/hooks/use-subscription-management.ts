/**
 * useSubscriptionManagement Hook
 * React Query mutations for subscription management actions
 */

import { useMutation, useQueryClient, UseMutationResult } from '@tantml:react-query'
import { subscriptionService } from '../services/subscription-api.service'
import {
  CreateSubscriptionRequest,
  CreateSubscriptionResponse,
  UpdateSubscriptionRequest,
  UpdateSubscriptionResponse,
  UpgradeDowngradeRequest,
  SubscriptionChangePreview,
  CancelSubscriptionRequest,
  CancelSubscriptionResponse,
  ResumeSubscriptionRequest,
  PauseSubscriptionRequest,
  CurrentSubscription,
  BillingCycle,
} from '../types'
import { currentSubscriptionKeys } from './use-current-subscription'
import { subscriptionPlanKeys } from './use-subscription-plans'
import { useToast } from '@/hooks/use-toast'

// ============================================================================
// Create Subscription
// ============================================================================

/**
 * Hook to create a new subscription
 */
export const useCreateSubscription = (): UseMutationResult<
  CreateSubscriptionResponse,
  Error,
  CreateSubscriptionRequest
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request: CreateSubscriptionRequest) =>
      subscriptionService.createSubscription(request),
    onSuccess: (data) => {
      // Invalidate current subscription query
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Created',
        description: 'Your subscription has been created successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Subscription Creation Failed',
        description: error.message || 'Failed to create subscription.',
        variant: 'destructive',
      })
    },
  })
}

/**
 * Hook to start a trial subscription
 */
export const useStartTrial = (): UseMutationResult<
  CreateSubscriptionResponse,
  Error,
  { planId: string; trialDays?: number }
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ planId, trialDays }) =>
      subscriptionService.startTrial(planId, trialDays),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Trial Started',
        description: 'Your free trial has been activated.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Trial Activation Failed',
        description: error.message || 'Failed to start trial.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Update Subscription
// ============================================================================

/**
 * Hook to update existing subscription
 */
export const useUpdateSubscription = (): UseMutationResult<
  UpdateSubscriptionResponse,
  Error,
  { subscriptionId: string; request: UpdateSubscriptionRequest }
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ subscriptionId, request }) =>
      subscriptionService.updateSubscription(subscriptionId, request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Updated',
        description: 'Your subscription has been updated successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Update Failed',
        description: error.message || 'Failed to update subscription.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Upgrade Subscription
// ============================================================================

/**
 * Hook to upgrade subscription
 */
export const useUpgradeSubscription = (): UseMutationResult<
  UpdateSubscriptionResponse,
  Error,
  UpgradeDowngradeRequest
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request: UpgradeDowngradeRequest) =>
      subscriptionService.upgradeSubscription(request),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Upgraded',
        description: 'Your subscription has been upgraded successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Upgrade Failed',
        description: error.message || 'Failed to upgrade subscription.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Downgrade Subscription
// ============================================================================

/**
 * Hook to downgrade subscription
 */
export const useDowngradeSubscription = (): UseMutationResult<
  UpdateSubscriptionResponse,
  Error,
  UpgradeDowngradeRequest
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request: UpgradeDowngradeRequest) =>
      subscriptionService.downgradeSubscription(request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Downgraded',
        description: 'Your subscription has been downgraded.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Downgrade Failed',
        description: error.message || 'Failed to downgrade subscription.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Change Billing Cycle
// ============================================================================

/**
 * Hook to change billing cycle
 */
export const useChangeBillingCycle = (): UseMutationResult<
  UpdateSubscriptionResponse,
  Error,
  BillingCycle
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (newCycle: BillingCycle) =>
      subscriptionService.changeBillingCycle(newCycle),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Billing Cycle Changed',
        description: 'Your billing cycle has been updated.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Change Failed',
        description: error.message || 'Failed to change billing cycle.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Preview Subscription Change
// ============================================================================

/**
 * Hook to preview subscription change
 */
export const usePreviewSubscriptionChange = (): UseMutationResult<
  SubscriptionChangePreview,
  Error,
  UpgradeDowngradeRequest
> => {
  return useMutation({
    mutationFn: (request: UpgradeDowngradeRequest) =>
      subscriptionService.previewSubscriptionChange(request),
  })
}

/**
 * Hook to calculate prorated amount
 */
export const useCalculateProration = (): UseMutationResult<
  {
    amount: number
    credit: number
    newCharge: number
    nextBillingDate: Date
  },
  Error,
  { newPlanId: string; newCycle: BillingCycle }
> => {
  return useMutation({
    mutationFn: ({ newPlanId, newCycle }) =>
      subscriptionService.calculateProration(newPlanId, newCycle),
  })
}

// ============================================================================
// Cancel Subscription
// ============================================================================

/**
 * Hook to cancel subscription
 */
export const useCancelSubscription = (): UseMutationResult<
  CancelSubscriptionResponse,
  Error,
  CancelSubscriptionRequest
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request: CancelSubscriptionRequest) =>
      subscriptionService.cancelSubscription(request),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      const message = data.activeUntil
        ? `Your subscription will remain active until ${new Date(
            data.activeUntil
          ).toLocaleDateString()}.`
        : 'Your subscription has been canceled.'

      toast({
        title: 'Subscription Canceled',
        description: message,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Cancellation Failed',
        description: error.message || 'Failed to cancel subscription.',
        variant: 'destructive',
      })
    },
  })
}

/**
 * Hook to cancel subscription at period end
 */
export const useCancelAtPeriodEnd = (): UseMutationResult<
  CancelSubscriptionResponse,
  Error,
  string | undefined
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (reason?: string) =>
      subscriptionService.cancelAtPeriodEnd(reason),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Cancellation Scheduled',
        description: `Your subscription will end on ${new Date(
          data.activeUntil
        ).toLocaleDateString()}.`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Cancellation Failed',
        description: error.message,
        variant: 'destructive',
      })
    },
  })
}

/**
 * Hook to cancel subscription immediately
 */
export const useCancelImmediately = (): UseMutationResult<
  CancelSubscriptionResponse,
  Error,
  string | undefined
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (reason?: string) =>
      subscriptionService.cancelImmediately(reason),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Canceled',
        description: 'Your subscription has been canceled immediately.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Cancellation Failed',
        description: error.message,
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Resume Subscription
// ============================================================================

/**
 * Hook to resume canceled subscription
 */
export const useResumeSubscription = (): UseMutationResult<
  CurrentSubscription,
  Error,
  ResumeSubscriptionRequest | undefined
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request?: ResumeSubscriptionRequest) =>
      subscriptionService.resumeSubscription(request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Resumed',
        description: 'Your subscription has been reactivated.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Resume Failed',
        description: error.message || 'Failed to resume subscription.',
        variant: 'destructive',
      })
    },
  })
}

/**
 * Hook to reactivate expired subscription
 */
export const useReactivateSubscription = (): UseMutationResult<
  CreateSubscriptionResponse,
  Error,
  { planId: string; billingCycle: BillingCycle }
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ planId, billingCycle }) =>
      subscriptionService.reactivateSubscription(planId, billingCycle),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Reactivated',
        description: 'Your subscription has been reactivated.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Reactivation Failed',
        description: error.message,
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Pause Subscription
// ============================================================================

/**
 * Hook to pause subscription
 */
export const usePauseSubscription = (): UseMutationResult<
  CurrentSubscription,
  Error,
  PauseSubscriptionRequest
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request: PauseSubscriptionRequest) =>
      subscriptionService.pauseSubscription(request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Paused',
        description: 'Your subscription has been paused.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Pause Failed',
        description: error.message || 'Failed to pause subscription.',
        variant: 'destructive',
      })
    },
  })
}

/**
 * Hook to unpause subscription
 */
export const useUnpauseSubscription = (): UseMutationResult<
  CurrentSubscription,
  Error,
  void
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: () => subscriptionService.unpauseSubscription(),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: currentSubscriptionKeys.all,
      })

      toast({
        title: 'Subscription Resumed',
        description: 'Your subscription has been resumed.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Resume Failed',
        description: error.message || 'Failed to resume subscription.',
        variant: 'destructive',
      })
    },
  })
}
