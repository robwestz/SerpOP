/**
 * useBillingHistory Hook
 * React Query hooks for billing history and transactions
 */

import { useQuery, useMutation, UseQueryResult, UseMutationResult } from '@tantml:react-query'
import { billingService } from '../services/billing-api.service'
import {
  Transaction,
  GetTransactionHistoryRequest,
  GetTransactionHistoryResponse,
  GetBillingHistoryRequest,
  GetBillingHistoryResponse,
  GetBillingSummaryResponse,
  TransactionStatus,
  TransactionType,
} from '../types'
import { useToast } from '@/hooks/use-toast'

// ============================================================================
// Query Keys
// ============================================================================

export const billingHistoryKeys = {
  all: ['billing-history'] as const,
  transactions: () => [...billingHistoryKeys.all, 'transactions'] as const,
  transaction: (params: Record<string, any>) =>
    [...billingHistoryKeys.transactions(), params] as const,
  history: () => [...billingHistoryKeys.all, 'history'] as const,
  historyList: (params: Record<string, any>) =>
    [...billingHistoryKeys.history(), params] as const,
  summary: () => [...billingHistoryKeys.all, 'summary'] as const,
}

// ============================================================================
// Transaction History
// ============================================================================

export interface UseTransactionHistoryOptions
  extends GetTransactionHistoryRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch transaction history
 */
export const useTransactionHistory = (
  options: UseTransactionHistoryOptions = {}
): UseQueryResult<GetTransactionHistoryResponse, Error> => {
  const { enabled = true, refetchInterval, ...requestParams } = options

  return useQuery({
    queryKey: billingHistoryKeys.transaction(requestParams),
    queryFn: () => billingService.getTransactionHistory(requestParams),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    retry: 2,
  })
}

/**
 * Hook to fetch a single transaction
 */
export const useTransaction = (
  transactionId: string,
  options: { enabled?: boolean } = {}
): UseQueryResult<Transaction, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: [...billingHistoryKeys.transactions(), transactionId],
    queryFn: () => billingService.getTransaction(transactionId),
    enabled: enabled && !!transactionId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Billing History
// ============================================================================

export interface UseBillingHistoryOptions extends GetBillingHistoryRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch billing history
 */
export const useBillingHistory = (
  options: UseBillingHistoryOptions = {}
): UseQueryResult<GetBillingHistoryResponse, Error> => {
  const { enabled = true, refetchInterval, ...requestParams } = options

  return useQuery({
    queryKey: billingHistoryKeys.historyList(requestParams),
    queryFn: () => billingService.getBillingHistory(requestParams),
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchInterval,
    retry: 2,
  })
}

/**
 * Hook to export billing history
 */
export const useExportBillingHistory = (): UseMutationResult<
  Blob,
  Error,
  GetBillingHistoryRequest | undefined
> => {
  const { toast } = useToast()

  return useMutation({
    mutationFn: (request?: GetBillingHistoryRequest) =>
      billingService.exportBillingHistory(request),
    onSuccess: (blob) => {
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `billing-history-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      toast({
        title: 'Export Complete',
        description: 'Your billing history has been exported.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Export Failed',
        description: error.message || 'Failed to export billing history.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Billing Summary
// ============================================================================

/**
 * Hook to fetch billing summary
 */
export const useBillingSummary = (
  options: { enabled?: boolean; refetchInterval?: number } = {}
): UseQueryResult<GetBillingSummaryResponse, Error> => {
  const { enabled = true, refetchInterval } = options

  return useQuery({
    queryKey: billingHistoryKeys.summary(),
    queryFn: () => billingService.getBillingSummary(),
    enabled,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchInterval,
    retry: 2,
  })
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format transaction type for display
 */
export const formatTransactionType = (type: TransactionType): string => {
  const typeMap: Record<TransactionType, string> = {
    [TransactionType.PAYMENT]: 'Payment',
    [TransactionType.REFUND]: 'Refund',
    [TransactionType.ADJUSTMENT]: 'Adjustment',
    [TransactionType.CREDIT]: 'Credit',
  }
  return typeMap[type] || type
}

/**
 * Format transaction status for display
 */
export const formatTransactionStatus = (status: TransactionStatus): string => {
  const statusMap: Record<TransactionStatus, string> = {
    [TransactionStatus.PENDING]: 'Pending',
    [TransactionStatus.SUCCEEDED]: 'Succeeded',
    [TransactionStatus.FAILED]: 'Failed',
    [TransactionStatus.CANCELED]: 'Canceled',
  }
  return statusMap[status] || status
}

/**
 * Get transaction status color
 */
export const getTransactionStatusColor = (
  status: TransactionStatus
): string => {
  const colorMap: Record<TransactionStatus, string> = {
    [TransactionStatus.PENDING]: 'yellow',
    [TransactionStatus.SUCCEEDED]: 'green',
    [TransactionStatus.FAILED]: 'red',
    [TransactionStatus.CANCELED]: 'gray',
  }
  return colorMap[status] || 'gray'
}

/**
 * Get transaction type icon color
 */
export const getTransactionTypeColor = (type: TransactionType): string => {
  const colorMap: Record<TransactionType, string> = {
    [TransactionType.PAYMENT]: 'red', // Money out
    [TransactionType.REFUND]: 'green', // Money in
    [TransactionType.ADJUSTMENT]: 'blue',
    [TransactionType.CREDIT]: 'green',
  }
  return colorMap[type] || 'gray'
}

/**
 * Check if transaction is debit (money out)
 */
export const isDebitTransaction = (type: TransactionType): boolean => {
  return type === TransactionType.PAYMENT
}

/**
 * Check if transaction is credit (money in)
 */
export const isCreditTransaction = (type: TransactionType): boolean => {
  return [
    TransactionType.REFUND,
    TransactionType.CREDIT,
  ].includes(type)
}

/**
 * Format transaction amount with sign
 */
export const formatTransactionAmount = (
  transaction: Transaction
): string => {
  const amount = transaction.amount / 100
  const formattedAmount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: transaction.currency,
  }).format(Math.abs(amount))

  const sign = isDebitTransaction(transaction.type) ? '-' : '+'
  return `${sign}${formattedAmount}`
}

/**
 * Get transaction display color (red for debit, green for credit)
 */
export const getTransactionAmountColor = (
  type: TransactionType
): string => {
  return isDebitTransaction(type) ? 'text-red-600' : 'text-green-600'
}
