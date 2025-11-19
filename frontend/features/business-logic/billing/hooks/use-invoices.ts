/**
 * useInvoices Hook
 * React Query hooks for invoice management
 */

import { useQuery, useMutation, useQueryClient, UseQueryResult, UseMutationResult } from '@tanstack/react-query'
import { billingService } from '../services/billing-api.service'
import {
  Invoice,
  GetInvoicesRequest,
  GetInvoicesResponse,
  InvoiceStatus,
} from '../types'
import { useToast } from '@/hooks/use-toast'

// ============================================================================
// Query Keys
// ============================================================================

export const invoiceKeys = {
  all: ['invoices'] as const,
  lists: () => [...invoiceKeys.all, 'list'] as const,
  list: (params: Record<string, any>) =>
    [...invoiceKeys.lists(), params] as const,
  details: () => [...invoiceKeys.all, 'detail'] as const,
  detail: (id: string) => [...invoiceKeys.details(), id] as const,
}

// ============================================================================
// Get Invoices
// ============================================================================

export interface UseInvoicesOptions extends GetInvoicesRequest {
  enabled?: boolean
  refetchInterval?: number
}

/**
 * Hook to fetch invoices with optional filters
 */
export const useInvoices = (
  options: UseInvoicesOptions = {}
): UseQueryResult<GetInvoicesResponse, Error> => {
  const { enabled = true, refetchInterval, ...requestParams } = options

  return useQuery({
    queryKey: invoiceKeys.list(requestParams),
    queryFn: () => billingService.getInvoices(requestParams),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval,
    retry: 2,
  })
}

/**
 * Hook to fetch a single invoice
 */
export const useInvoice = (
  invoiceId: string,
  options: { enabled?: boolean } = {}
): UseQueryResult<Invoice, Error> => {
  const { enabled = true } = options

  return useQuery({
    queryKey: invoiceKeys.detail(invoiceId),
    queryFn: () => billingService.getInvoice(invoiceId),
    enabled: enabled && !!invoiceId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 2,
  })
}

// ============================================================================
// Download Invoice PDF
// ============================================================================

/**
 * Hook to download invoice PDF
 */
export const useDownloadInvoicePdf = (): UseMutationResult<
  Blob,
  Error,
  string
> => {
  const { toast } = useToast()

  return useMutation({
    mutationFn: (invoiceId: string) =>
      billingService.downloadInvoicePdf(invoiceId),
    onSuccess: (blob, invoiceId) => {
      // Create download link
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `invoice-${invoiceId}.pdf`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)

      toast({
        title: 'Invoice Downloaded',
        description: 'Your invoice PDF has been downloaded.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Download Failed',
        description: error.message || 'Failed to download invoice.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Pay Invoice
// ============================================================================

/**
 * Hook to pay an open invoice
 */
export const usePayInvoice = (): UseMutationResult<
  Invoice,
  Error,
  { invoiceId: string; paymentMethodId?: string }
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: ({ invoiceId, paymentMethodId }) =>
      billingService.payInvoice(invoiceId, paymentMethodId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: invoiceKeys.all,
      })

      toast({
        title: 'Invoice Paid',
        description: 'Your invoice has been paid successfully.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Payment Failed',
        description: error.message || 'Failed to pay invoice.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Void Invoice
// ============================================================================

/**
 * Hook to void an invoice
 */
export const useVoidInvoice = (): UseMutationResult<
  Invoice,
  Error,
  string
> => {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation({
    mutationFn: (invoiceId: string) =>
      billingService.voidInvoice(invoiceId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: invoiceKeys.all,
      })

      toast({
        title: 'Invoice Voided',
        description: 'The invoice has been voided.',
      })
    },
    onError: (error: Error) => {
      toast({
        title: 'Void Failed',
        description: error.message || 'Failed to void invoice.',
        variant: 'destructive',
      })
    },
  })
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Format invoice status for display
 */
export const formatInvoiceStatus = (status: InvoiceStatus): string => {
  const statusMap: Record<InvoiceStatus, string> = {
    [InvoiceStatus.DRAFT]: 'Draft',
    [InvoiceStatus.OPEN]: 'Open',
    [InvoiceStatus.PAID]: 'Paid',
    [InvoiceStatus.VOID]: 'Void',
    [InvoiceStatus.UNCOLLECTIBLE]: 'Uncollectible',
  }
  return statusMap[status] || status
}

/**
 * Get status color for UI
 */
export const getInvoiceStatusColor = (status: InvoiceStatus): string => {
  const colorMap: Record<InvoiceStatus, string> = {
    [InvoiceStatus.DRAFT]: 'gray',
    [InvoiceStatus.OPEN]: 'blue',
    [InvoiceStatus.PAID]: 'green',
    [InvoiceStatus.VOID]: 'red',
    [InvoiceStatus.UNCOLLECTIBLE]: 'orange',
  }
  return colorMap[status] || 'gray'
}

/**
 * Check if invoice is overdue
 */
export const isInvoiceOverdue = (invoice: Invoice): boolean => {
  if (invoice.status !== InvoiceStatus.OPEN) return false
  if (!invoice.dueDate) return false

  const now = new Date()
  const dueDate = new Date(invoice.dueDate)
  return dueDate < now
}

/**
 * Get days until due
 */
export const getDaysUntilDue = (invoice: Invoice): number | null => {
  if (!invoice.dueDate) return null

  const now = new Date()
  const dueDate = new Date(invoice.dueDate)
  const diffTime = dueDate.getTime() - now.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  return diffDays
}

/**
 * Format invoice amount
 */
export const formatInvoiceAmount = (
  amount: number,
  currency: string = 'USD'
): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount / 100) // Stripe amounts are in cents
}

/**
 * Format invoice date
 */
export const formatInvoiceDate = (date: Date | string): string => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  return dateObj.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Calculate invoice total with tax
 */
export const calculateInvoiceTotal = (invoice: Invoice): number => {
  return invoice.subtotal + invoice.tax
}

/**
 * Get invoice period display
 */
export const getInvoicePeriodDisplay = (invoice: Invoice): string => {
  const start = formatInvoiceDate(invoice.periodStart)
  const end = formatInvoiceDate(invoice.periodEnd)
  return `${start} - ${end}`
}
