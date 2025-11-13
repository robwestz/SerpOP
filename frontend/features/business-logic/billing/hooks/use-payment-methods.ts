/**
 * usePaymentMethods Hook
 * React Query hooks for payment method management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult, UseMutationResult } from '@tanstack/react-query'
import { billingService } from '../services/billing-api.service'
import {
  PaymentMethod,
  GetPaymentMethodsResponse,
  AddPaymentMethodRequest,
  AddPaymentMethodResponse,
  UpdatePaymentMethodRequest,
  StripeSetupIntent,
} from '../types'
import { useToast } from '@/hooks/use-toast'

// ============================================================================
// Query Keys
// ============================================================================

export const paymentMethodKeys = {
  all: ['payment-methods'] as const,
  lists: () => [...paymentMethodKeys.all, 'list'] as const,
  details: () => [...paymentMethodKeys.all, 'detail'] as const,
  detail: (id: string) => [...paymentMethodKeys.details(), id] as const,
  setupIntent: () => [...paymentMethodKeys.all, 'setup-intent'] as const,
}

// ============================================================================
// Get Payment Methods
// ============================================================================

export interface UsePaymentMethodsOptions {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch all payment methods
 */
export const usePaymentMethods = (
  options: UsePaymentMethodsOptions = {}
): UseQueryResult<GetPaymentMethodsResponse, Error> => {
  const { enabled = true, refetchInterval } = options

  return useQuery({
    queryKey: paymentMethodKeys.lists(),
    queryFn: () => billingService.getPaymentMethods(),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    retry: 2,
  })
}

/**
 * Hook to fetch a single payment method
 */
export const usePaymentMethod = (
  paymentMethodId: string,
  options: { enabled?: boolean } = {}
): UseQueryResult<PaymentMethod, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: paymentMethodKeys.detail(paymentMethodId),
    queryFn: () => billingService.getPaymentMethod(paymentMethodId),
    enabled: enabled && !!paymentMethodId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Create Setup Intent
// ============================================================================

/**
 * Hook to create Stripe Setup Intent for adding payment method
 */
export const useCreateSetupIntent = (): UseMutationResult<
  StripeSetupIntent,
  Error,
  void
> => {
  return useMutation({
    mutationFn: () => billingService.createSetupIntent(),
  })
}

// ============================================================================
// Add Payment Method
// ============================================================================

/**
 * Hook to add a new payment method
 */
export const useAddPaymentMethod = (): UseMutationResult<
  AddPaymentMethodResponse,
  Error,
  AddPaymentMethodRequest
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request: AddPaymentMethodRequest) =>
      billingService.addPaymentMethod(request),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: paymentMethodKeys.all,
      })

      toast({
        title: 'Payment Method Added',
        description: 'Your payment method has been added successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to Add Payment Method',
        description: error.message || 'An error occurred while adding the payment method.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Update Payment Method
// ============================================================================

/**
 * Hook to update a payment method
 */
export const useUpdatePaymentMethod = (): UseMutationResult<
  PaymentMethod,
  Error,
  { paymentMethodId: string; request: UpdatePaymentMethodRequest }
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ paymentMethodId, request }) =>
      billingService.updatePaymentMethod(paymentMethodId, request),
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: paymentMethodKeys.all,
      })

      toast({
        title: 'Payment Method Updated',
        description: 'Your payment method has been updated successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Update Failed',
        description: error.message || 'Failed to update payment method.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Set Default Payment Method
// ============================================================================

/**
 * Hook to set a payment method as default
 */
export const useSetDefaultPaymentMethod = (): UseMutationResult<
  PaymentMethod,
  Error,
  string
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (paymentMethodId: string) =>
      billingService.setDefaultPaymentMethod(paymentMethodId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: paymentMethodKeys.all,
      })

      toast({
        title: 'Default Payment Method Updated',
        description: 'Your default payment method has been updated.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Update Failed',
        description: error.message || 'Failed to set default payment method.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Delete Payment Method
// ============================================================================

/**
 * Hook to delete a payment method
 */
export const useDeletePaymentMethod = (): UseMutationResult<
  void,
  Error,
  string
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (paymentMethodId: string) =>
      billingService.deletePaymentMethod(paymentMethodId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: paymentMethodKeys.all,
      })

      toast({
        title: 'Payment Method Deleted',
        description: 'Your payment method has been removed.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Delete Failed',
        description: error.message || 'Failed to delete payment method.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get default payment method from list
 */
export const getDefaultPaymentMethod = (
  paymentMethods: PaymentMethod[]
): PaymentMethod | undefined => {
  return paymentMethods.find((pm) => pm.isDefault)
}

/**
 * Format card display
 */
export const formatCardDisplay = (paymentMethod: PaymentMethod): string => {
  if (!paymentMethod.card) return 'Unknown'
  return `${paymentMethod.card.brand} •••• ${paymentMethod.card.last4}`
}

/**
 * Check if card is expiring soon (within 2 months)
 */
export const isCardExpiringSoon = (paymentMethod: PaymentMethod): boolean => {
  if (!paymentMethod.card) return false

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const expiryYear = paymentMethod.card.expYear
  const expiryMonth = paymentMethod.card.expMonth

  // Card expires in current month or next month
  if (expiryYear === currentYear) {
    return expiryMonth <= currentMonth + 2
  }

  // Card expires in next year but within 2 months
  if (expiryYear === currentYear + 1) {
    return currentMonth >= 11 && expiryMonth <= (currentMonth + 2) % 12
  }

  return false
}

/**
 * Check if card is expired
 */
export const isCardExpired = (paymentMethod: PaymentMethod): boolean => {
  if (!paymentMethod.card) return false

  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth() + 1

  const expiryYear = paymentMethod.card.expYear
  const expiryMonth = paymentMethod.card.expMonth

  if (expiryYear < currentYear) return true
  if (expiryYear === currentYear && expiryMonth < currentMonth) return true

  return false
}

/**
 * Format expiry date
 */
export const formatExpiryDate = (paymentMethod: PaymentMethod): string => {
  if (!paymentMethod.card) return 'N/A'
  const month = paymentMethod.card.expMonth.toString().padStart(2, '0')
  const year = paymentMethod.card.expYear.toString().slice(-2)
  return `${month}/${year}`
}
