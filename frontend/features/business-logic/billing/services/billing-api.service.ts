/**
 * Billing API Service
 * Handles all billing and payment-related API calls
 *
 * Features:
 * - Idempotency keys for all payment operations
 * - Retry logic with exponential backoff
 * - Request cancellation support
 */

import { apiClient } from '@/lib/api/client'
import { withRetry, RetryStrategies } from '@/lib/api/retry'
import {
  PaymentMethod,
  AddPaymentMethodRequest,
  AddPaymentMethodResponse,
  UpdatePaymentMethodRequest,
  GetPaymentMethodsResponse,
  Invoice,
  GetInvoicesRequest,
  GetInvoicesResponse,
  Transaction,
  GetTransactionHistoryRequest,
  GetTransactionHistoryResponse,
  GetCostBreakdownRequest,
  GetCostBreakdownResponse,
  GetBillingHistoryRequest,
  GetBillingHistoryResponse,
  GetBillingSummaryResponse,
  BillingSettings,
  UpdateBillingSettingsRequest,
  StripeSetupIntent,
} from '../types'

// ============================================================================
// API Endpoints
// ============================================================================

const ENDPOINTS = {
  PAYMENT_METHODS: '/billing/payment-methods',
  INVOICES: '/billing/invoices',
  TRANSACTIONS: '/billing/transactions',
  COST_BREAKDOWN: '/billing/cost-breakdown',
  BILLING_HISTORY: '/billing/history',
  BILLING_SUMMARY: '/billing/summary',
  BILLING_SETTINGS: '/billing/settings',
  STRIPE_SETUP_INTENT: '/billing/stripe/setup-intent',
} as const

// ============================================================================
// Idempotency Key Management
// ============================================================================

/**
 * Generate a unique idempotency key
 */
function generateIdempotencyKey(operation: string, userId: string): string {
  // Generate UUID v4 (simplified implementation)
  const uuid = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })

  return `${operation}-${userId}-${uuid}-${Date.now()}`
}

/**
 * Get or create idempotency key for an operation
 * Stores in sessionStorage to survive page refresh
 */
function getOrCreateIdempotencyKey(operation: string, userId: string): string {
  if (typeof window === 'undefined') {
    return generateIdempotencyKey(operation, userId)
  }

  const storageKey = `idempotency-${operation}-${userId}`
  let key = sessionStorage.getItem(storageKey)

  if (!key) {
    key = generateIdempotencyKey(operation, userId)
    sessionStorage.setItem(storageKey, key)
  }

  return key
}

/**
 * Clear idempotency key after successful operation
 */
function clearIdempotencyKey(operation: string, userId: string): void {
  if (typeof window === 'undefined') return

  const storageKey = `idempotency-${operation}-${userId}`
  sessionStorage.removeItem(storageKey)
}

/**
 * Get current user ID from localStorage
 */
function getCurrentUserId(): string {
  if (typeof window === 'undefined') return 'anonymous'
  return localStorage.getItem('userId') || 'anonymous'
}

/**
 * Add idempotency header to config
 */
function withIdempotency(operation: string, config: any = {}) {
  const userId = getCurrentUserId()
  const idempotencyKey = getOrCreateIdempotencyKey(operation, userId)

  return {
    ...config,
    headers: {
      ...config.headers,
      'Idempotency-Key': idempotencyKey,
    },
  }
}

/**
 * Clear idempotency key after successful operation
 */
function onIdempotentSuccess(operation: string): void {
  const userId = getCurrentUserId()
  clearIdempotencyKey(operation, userId)
}

// ============================================================================
// Payment Methods API
// ============================================================================

/**
 * Get all payment methods for the current user
 */
export const getPaymentMethods = async (): Promise<GetPaymentMethodsResponse> => {
  try {
    const response = await apiClient.get<GetPaymentMethodsResponse>(
      ENDPOINTS.PAYMENT_METHODS
    )
    return response
  } catch (error) {
    console.error('Error fetching payment methods:', error)
    throw error
  }
}

/**
 * Get a specific payment method by ID
 */
export const getPaymentMethod = async (
  paymentMethodId: string
): Promise<PaymentMethod> => {
  try {
    const response = await apiClient.get<PaymentMethod>(
      `${ENDPOINTS.PAYMENT_METHODS}/${paymentMethodId}`
    )
    return response
  } catch (error) {
    console.error('Error fetching payment method:', error)
    throw error
  }
}

/**
 * Create Stripe Setup Intent for adding payment method
 * Uses idempotency key to prevent duplicate setup intents
 */
export const createSetupIntent = async (): Promise<StripeSetupIntent> => {
  const operation = 'create-setup-intent'

  try {
    const response = await withRetry(
      () =>
        apiClient.post<StripeSetupIntent>(
          ENDPOINTS.STRIPE_SETUP_INTENT,
          {},
          withIdempotency(operation)
        ),
      RetryStrategies.standard
    )

    onIdempotentSuccess(operation)
    return response
  } catch (error) {
    console.error('Error creating setup intent:', error)
    throw error
  }
}

/**
 * Add a new payment method
 * Uses idempotency key to prevent duplicate payment methods
 */
export const addPaymentMethod = async (
  request: AddPaymentMethodRequest
): Promise<AddPaymentMethodResponse> => {
  const operation = `add-payment-method-${request.stripePaymentMethodId || 'new'}`

  try {
    const response = await withRetry(
      () =>
        apiClient.post<AddPaymentMethodResponse>(
          ENDPOINTS.PAYMENT_METHODS,
          request,
          withIdempotency(operation)
        ),
      RetryStrategies.standard
    )

    onIdempotentSuccess(operation)
    return response
  } catch (error) {
    console.error('Error adding payment method:', error)
    throw error
  }
}

/**
 * Update an existing payment method
 * Uses idempotency key to prevent duplicate updates
 */
export const updatePaymentMethod = async (
  paymentMethodId: string,
  request: UpdatePaymentMethodRequest
): Promise<PaymentMethod> => {
  const operation = `update-payment-method-${paymentMethodId}`

  try {
    const response = await withRetry(
      () =>
        apiClient.put<PaymentMethod>(
          `${ENDPOINTS.PAYMENT_METHODS}/${paymentMethodId}`,
          request,
          withIdempotency(operation)
        ),
      RetryStrategies.standard
    )

    onIdempotentSuccess(operation)
    return response
  } catch (error) {
    console.error('Error updating payment method:', error)
    throw error
  }
}

/**
 * Set a payment method as default
 * Uses idempotency key to prevent duplicate default updates
 */
export const setDefaultPaymentMethod = async (
  paymentMethodId: string
): Promise<PaymentMethod> => {
  const operation = `set-default-payment-${paymentMethodId}`

  try {
    const response = await withRetry(
      () =>
        apiClient.post<PaymentMethod>(
          `${ENDPOINTS.PAYMENT_METHODS}/${paymentMethodId}/set-default`,
          {},
          withIdempotency(operation)
        ),
      RetryStrategies.standard
    )

    onIdempotentSuccess(operation)
    return response
  } catch (error) {
    console.error('Error setting default payment method:', error)
    throw error
  }
}

/**
 * Delete a payment method
 */
export const deletePaymentMethod = async (
  paymentMethodId: string
): Promise<void> => {
  try {
    await apiClient.delete(`${ENDPOINTS.PAYMENT_METHODS}/${paymentMethodId}`)
  } catch (error) {
    console.error('Error deleting payment method:', error)
    throw error
  }
}

// ============================================================================
// Invoices API
// ============================================================================

/**
 * Get invoices with optional filters
 */
export const getInvoices = async (
  request?: GetInvoicesRequest
): Promise<GetInvoicesResponse> => {
  try {
    const response = await apiClient.get<GetInvoicesResponse>(
      ENDPOINTS.INVOICES,
      { params: request }
    )
    return response
  } catch (error) {
    console.error('Error fetching invoices:', error)
    throw error
  }
}

/**
 * Get a specific invoice by ID
 */
export const getInvoice = async (invoiceId: string): Promise<Invoice> => {
  try {
    const response = await apiClient.get<Invoice>(
      `${ENDPOINTS.INVOICES}/${invoiceId}`
    )
    return response
  } catch (error) {
    console.error('Error fetching invoice:', error)
    throw error
  }
}

/**
 * Download invoice PDF
 */
export const downloadInvoicePdf = async (
  invoiceId: string
): Promise<Blob> => {
  try {
    const response = await apiClient.get<Blob>(
      `${ENDPOINTS.INVOICES}/${invoiceId}/pdf`,
      {
        responseType: 'blob',
      }
    )
    return response
  } catch (error) {
    console.error('Error downloading invoice PDF:', error)
    throw error
  }
}

/**
 * Get invoice download URL
 */
export const getInvoiceDownloadUrl = async (
  invoiceId: string
): Promise<string> => {
  try {
    const response = await apiClient.get<{ url: string }>(
      `${ENDPOINTS.INVOICES}/${invoiceId}/download-url`
    )
    return response.url
  } catch (error) {
    console.error('Error getting invoice download URL:', error)
    throw error
  }
}

/**
 * Pay an open invoice
 * Uses idempotency key to prevent duplicate charges - CRITICAL!
 */
export const payInvoice = async (
  invoiceId: string,
  paymentMethodId?: string
): Promise<Invoice> => {
  const operation = `pay-invoice-${invoiceId}`

  try {
    const response = await withRetry(
      () =>
        apiClient.post<Invoice>(
          `${ENDPOINTS.INVOICES}/${invoiceId}/pay`,
          { paymentMethodId },
          withIdempotency(operation)
        ),
      {
        ...RetryStrategies.aggressive,
        // Don't retry on 4xx errors (except 408, 429)
        shouldRetry: (error: any) => {
          const status = error?.response?.status
          if (!status) return true // Network errors - retry
          if ([408, 429, 500, 502, 503, 504].includes(status)) return true
          return false // Don't retry other errors
        },
      }
    )

    onIdempotentSuccess(operation)
    return response
  } catch (error) {
    console.error('Error paying invoice:', error)
    throw error
  }
}

/**
 * Void an invoice
 */
export const voidInvoice = async (invoiceId: string): Promise<Invoice> => {
  try {
    const response = await apiClient.post<Invoice>(
      `${ENDPOINTS.INVOICES}/${invoiceId}/void`
    )
    return response
  } catch (error) {
    console.error('Error voiding invoice:', error)
    throw error
  }
}

// ============================================================================
// Transactions API
// ============================================================================

/**
 * Get transaction history
 */
export const getTransactionHistory = async (
  request?: GetTransactionHistoryRequest
): Promise<GetTransactionHistoryResponse> => {
  try {
    const response = await apiClient.get<GetTransactionHistoryResponse>(
      ENDPOINTS.TRANSACTIONS,
      { params: request }
    )
    return response
  } catch (error) {
    console.error('Error fetching transaction history:', error)
    throw error
  }
}

/**
 * Get a specific transaction by ID
 */
export const getTransaction = async (
  transactionId: string
): Promise<Transaction> => {
  try {
    const response = await apiClient.get<Transaction>(
      `${ENDPOINTS.TRANSACTIONS}/${transactionId}`
    )
    return response
  } catch (error) {
    console.error('Error fetching transaction:', error)
    throw error
  }
}

/**
 * Retry a failed transaction
 * Uses idempotency key to prevent duplicate retry attempts - CRITICAL!
 */
export const retryTransaction = async (
  transactionId: string
): Promise<Transaction> => {
  const operation = `retry-transaction-${transactionId}`

  try {
    const response = await withRetry(
      () =>
        apiClient.post<Transaction>(
          `${ENDPOINTS.TRANSACTIONS}/${transactionId}/retry`,
          {},
          withIdempotency(operation)
        ),
      {
        ...RetryStrategies.aggressive,
        // Custom retry logic for payment retries
        shouldRetry: (error: any) => {
          const status = error?.response?.status
          if (!status) return true // Network errors - retry
          if ([408, 429, 500, 502, 503, 504].includes(status)) return true
          return false // Don't retry 4xx errors
        },
      }
    )

    onIdempotentSuccess(operation)
    return response
  } catch (error) {
    console.error('Error retrying transaction:', error)
    throw error
  }
}

// ============================================================================
// Cost Breakdown API
// ============================================================================

/**
 * Get cost breakdown and analytics
 */
export const getCostBreakdown = async (
  request?: GetCostBreakdownRequest
): Promise<GetCostBreakdownResponse> => {
  try {
    const response = await apiClient.get<GetCostBreakdownResponse>(
      ENDPOINTS.COST_BREAKDOWN,
      { params: request }
    )
    return response
  } catch (error) {
    console.error('Error fetching cost breakdown:', error)
    throw error
  }
}

/**
 * Get monthly cost summary
 */
export const getMonthlyCostSummary = async (
  year?: number,
  month?: number
): Promise<{
  month: string
  year: number
  totalCost: number
  breakdown: Record<string, number>
}> => {
  try {
    const response = await apiClient.get(
      `${ENDPOINTS.COST_BREAKDOWN}/monthly`,
      { params: { year, month } }
    )
    return response
  } catch (error) {
    console.error('Error fetching monthly cost summary:', error)
    throw error
  }
}

/**
 * Get cost projections
 */
export const getCostProjections = async (): Promise<{
  currentMonth: number
  nextMonth: number
  quarter: number
  year: number
}> => {
  try {
    const response = await apiClient.get(
      `${ENDPOINTS.COST_BREAKDOWN}/projections`
    )
    return response
  } catch (error) {
    console.error('Error fetching cost projections:', error)
    throw error
  }
}

/**
 * Get cost optimization recommendations
 */
export const getCostOptimizationTips = async (): Promise<any[]> => {
  try {
    const response = await apiClient.get(
      `${ENDPOINTS.COST_BREAKDOWN}/optimization-tips`
    )
    return response
  } catch (error) {
    console.error('Error fetching optimization tips:', error)
    throw error
  }
}

// ============================================================================
// Billing History API
// ============================================================================

/**
 * Get billing history
 */
export const getBillingHistory = async (
  request?: GetBillingHistoryRequest
): Promise<GetBillingHistoryResponse> => {
  try {
    const response = await apiClient.get<GetBillingHistoryResponse>(
      ENDPOINTS.BILLING_HISTORY,
      { params: request }
    )
    return response
  } catch (error) {
    console.error('Error fetching billing history:', error)
    throw error
  }
}

/**
 * Export billing history to CSV
 */
export const exportBillingHistory = async (
  request?: GetBillingHistoryRequest
): Promise<Blob> => {
  try {
    const response = await apiClient.get<Blob>(
      `${ENDPOINTS.BILLING_HISTORY}/export`,
      {
        params: request,
        responseType: 'blob',
      }
    )
    return response
  } catch (error) {
    console.error('Error exporting billing history:', error)
    throw error
  }
}

// ============================================================================
// Billing Summary API
// ============================================================================

/**
 * Get billing summary dashboard data
 */
export const getBillingSummary = async (): Promise<GetBillingSummaryResponse> => {
  try {
    const response = await apiClient.get<GetBillingSummaryResponse>(
      ENDPOINTS.BILLING_SUMMARY
    )
    return response
  } catch (error) {
    console.error('Error fetching billing summary:', error)
    throw error
  }
}

// ============================================================================
// Billing Settings API
// ============================================================================

/**
 * Get billing settings
 */
export const getBillingSettings = async (): Promise<BillingSettings> => {
  try {
    const response = await apiClient.get<BillingSettings>(
      ENDPOINTS.BILLING_SETTINGS
    )
    return response
  } catch (error) {
    console.error('Error fetching billing settings:', error)
    throw error
  }
}

/**
 * Update billing settings
 */
export const updateBillingSettings = async (
  request: UpdateBillingSettingsRequest
): Promise<BillingSettings> => {
  try {
    const response = await apiClient.put<BillingSettings>(
      ENDPOINTS.BILLING_SETTINGS,
      request
    )
    return response
  } catch (error) {
    console.error('Error updating billing settings:', error)
    throw error
  }
}

// ============================================================================
// Billing Service Export
// ============================================================================

export const billingService = {
  // Payment methods
  getPaymentMethods,
  getPaymentMethod,
  createSetupIntent,
  addPaymentMethod,
  updatePaymentMethod,
  setDefaultPaymentMethod,
  deletePaymentMethod,

  // Invoices
  getInvoices,
  getInvoice,
  downloadInvoicePdf,
  getInvoiceDownloadUrl,
  payInvoice,
  voidInvoice,

  // Transactions
  getTransactionHistory,
  getTransaction,
  retryTransaction,

  // Cost breakdown
  getCostBreakdown,
  getMonthlyCostSummary,
  getCostProjections,
  getCostOptimizationTips,

  // Billing history
  getBillingHistory,
  exportBillingHistory,

  // Billing summary
  getBillingSummary,

  // Settings
  getBillingSettings,
  updateBillingSettings,
}

export default billingService
