/**
 * Billing Types & Interfaces
 * Comprehensive type definitions for billing and payment management
 */

// ============================================================================
// Payment Method Types
// ============================================================================

export enum PaymentMethodType {
  CARD = 'CARD',
  BANK_ACCOUNT = 'BANK_ACCOUNT',
  PAYPAL = 'PAYPAL',
  OTHER = 'OTHER',
}

export enum CardBrand {
  VISA = 'VISA',
  MASTERCARD = 'MASTERCARD',
  AMEX = 'AMEX',
  DISCOVER = 'DISCOVER',
  DINERS = 'DINERS',
  JCB = 'JCB',
  UNIONPAY = 'UNIONPAY',
  UNKNOWN = 'UNKNOWN',
}

export interface PaymentMethod {
  id: string
  type: PaymentMethodType
  isDefault: boolean
  stripePaymentMethodId: string
  createdAt: Date
  updatedAt: Date

  // Card-specific fields
  card?: {
    brand: CardBrand
    last4: string
    expMonth: number
    expYear: number
    funding: 'credit' | 'debit' | 'prepaid' | 'unknown'
    country?: string
    fingerprint?: string
  }

  // Bank account-specific fields
  bankAccount?: {
    bankName?: string
    last4: string
    accountType: 'checking' | 'savings'
    country: string
  }

  // Billing details
  billingDetails?: {
    name?: string
    email?: string
    phone?: string
    address?: {
      line1?: string
      line2?: string
      city?: string
      state?: string
      postalCode?: string
      country?: string
    }
  }
}

export interface AddPaymentMethodRequest {
  stripePaymentMethodId: string
  setAsDefault?: boolean
  billingDetails?: PaymentMethod['billingDetails']
}

export interface UpdatePaymentMethodRequest {
  billingDetails?: PaymentMethod['billingDetails']
  setAsDefault?: boolean
}

// ============================================================================
// Invoice Types
// ============================================================================

export enum InvoiceStatus {
  DRAFT = 'DRAFT',
  OPEN = 'OPEN',
  PAID = 'PAID',
  VOID = 'VOID',
  UNCOLLECTIBLE = 'UNCOLLECTIBLE',
}

export interface InvoiceLineItem {
  id: string
  description: string
  quantity: number
  unitAmount: number
  amount: number
  currency: string
  period?: {
    start: Date
    end: Date
  }
  prorated?: boolean
  metadata?: Record<string, any>
}

export interface Invoice {
  id: string
  invoiceNumber: string
  status: InvoiceStatus
  stripeInvoiceId: string

  // Amounts
  subtotal: number
  tax: number
  total: number
  amountDue: number
  amountPaid: number
  currency: string

  // Line items
  lineItems: InvoiceLineItem[]

  // Dates
  created: Date
  dueDate?: Date
  paidAt?: Date
  periodStart: Date
  periodEnd: Date

  // Payment details
  paymentMethod?: PaymentMethod
  paymentIntentId?: string

  // URLs
  invoicePdf?: string
  hostedInvoiceUrl?: string

  // Metadata
  description?: string
  customerEmail?: string
  customerName?: string
  metadata?: Record<string, any>
}

export interface InvoiceFilters {
  status?: InvoiceStatus
  startDate?: Date
  endDate?: Date
  minAmount?: number
  maxAmount?: number
  search?: string
}

// ============================================================================
// Transaction Types
// ============================================================================

export enum TransactionType {
  PAYMENT = 'PAYMENT',
  REFUND = 'REFUND',
  ADJUSTMENT = 'ADJUSTMENT',
  CREDIT = 'CREDIT',
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  SUCCEEDED = 'SUCCEEDED',
  FAILED = 'FAILED',
  CANCELED = 'CANCELED',
}

export interface Transaction {
  id: string
  type: TransactionType
  status: TransactionStatus
  amount: number
  currency: string
  description: string
  createdAt: Date
  completedAt?: Date

  // Related entities
  invoiceId?: string
  subscriptionId?: string
  paymentMethodId?: string

  // Stripe references
  stripeChargeId?: string
  stripeRefundId?: string
  stripePaymentIntentId?: string

  // Failure details
  failureCode?: string
  failureMessage?: string

  // Metadata
  metadata?: Record<string, any>
}

export interface TransactionFilters {
  type?: TransactionType
  status?: TransactionStatus
  startDate?: Date
  endDate?: Date
  minAmount?: number
  maxAmount?: number
  search?: string
}

// ============================================================================
// Cost Breakdown Types
// ============================================================================

export interface CostBreakdownItem {
  id: string
  category: string
  subcategory?: string
  amount: number
  percentage: number
  description: string
  unit?: string
  quantity?: number
  unitPrice?: number
}

export interface CostBreakdown {
  period: {
    start: Date
    end: Date
  }
  totalAmount: number
  currency: string
  items: CostBreakdownItem[]
  breakdown: {
    subscriptionCosts: number
    usageBasedCosts: number
    additionalFeatures: number
    taxes: number
    credits: number
  }
}

export interface MonthlyCostData {
  month: string
  year: number
  totalCost: number
  subscriptionCost: number
  usageCost: number
  additionalCosts: number
  date: Date
}

export interface CostProjection {
  currentMonthEstimate: number
  nextMonthProjection: number
  quarterProjection: number
  yearProjection: number
  confidence: number
  factors: string[]
}

export interface CostOptimizationTip {
  id: string
  category: string
  title: string
  description: string
  potentialSavings: number
  implementationEffort: 'low' | 'medium' | 'high'
  priority: 'low' | 'medium' | 'high'
  actionUrl?: string
}

// ============================================================================
// Billing Summary Types
// ============================================================================

export interface BillingSummary {
  currentPeriod: {
    start: Date
    end: Date
    amountSpent: number
    projectedTotal: number
  }
  nextBilling: {
    date: Date
    estimatedAmount: number
    paymentMethod?: PaymentMethod
  }
  yearToDate: {
    totalSpent: number
    averageMonthly: number
    invoiceCount: number
  }
  outstandingBalance: number
  availableCredits: number
  currency: string
}

// ============================================================================
// Billing History Types
// ============================================================================

export interface BillingHistoryEntry {
  id: string
  date: Date
  type: 'invoice' | 'payment' | 'refund' | 'adjustment'
  description: string
  amount: number
  status: string
  invoice?: Invoice
  transaction?: Transaction
  metadata?: Record<string, any>
}

export interface BillingHistoryFilters {
  type?: BillingHistoryEntry['type']
  startDate?: Date
  endDate?: Date
  status?: string
  search?: string
}

// ============================================================================
// Stripe Integration Types
// ============================================================================

export interface StripeSetupIntent {
  clientSecret: string
  setupIntentId: string
  status: string
}

export interface StripePaymentIntent {
  clientSecret: string
  paymentIntentId: string
  status: string
  amount: number
  currency: string
}

export interface StripeCustomer {
  id: string
  email?: string
  name?: string
  phone?: string
  address?: {
    line1?: string
    line2?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
  defaultPaymentMethodId?: string
  currency?: string
  balance?: number
  metadata?: Record<string, any>
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GetPaymentMethodsResponse {
  paymentMethods: PaymentMethod[]
  defaultPaymentMethodId?: string
}

export interface AddPaymentMethodResponse {
  paymentMethod: PaymentMethod
  requiresAction: boolean
  clientSecret?: string
}

export interface GetInvoicesRequest {
  filters?: InvoiceFilters
  page?: number
  limit?: number
  sortBy?: 'date' | 'amount' | 'status'
  sortOrder?: 'asc' | 'desc'
}

export interface GetInvoicesResponse {
  invoices: Invoice[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface GetTransactionHistoryRequest {
  filters?: TransactionFilters
  page?: number
  limit?: number
  sortBy?: 'date' | 'amount' | 'type'
  sortOrder?: 'asc' | 'desc'
}

export interface GetTransactionHistoryResponse {
  transactions: Transaction[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface GetCostBreakdownRequest {
  startDate?: Date
  endDate?: Date
  groupBy?: 'category' | 'subcategory' | 'feature'
}

export interface GetCostBreakdownResponse {
  breakdown: CostBreakdown
  monthlyData: MonthlyCostData[]
  projection: CostProjection
  optimizationTips: CostOptimizationTip[]
}

export interface GetBillingHistoryRequest {
  filters?: BillingHistoryFilters
  page?: number
  limit?: number
}

export interface GetBillingHistoryResponse {
  history: BillingHistoryEntry[]
  total: number
  page: number
  limit: number
  hasMore: boolean
}

export interface GetBillingSummaryResponse {
  summary: BillingSummary
  recentInvoices: Invoice[]
  recentTransactions: Transaction[]
}

// ============================================================================
// Billing Notification Types
// ============================================================================

export enum BillingNotificationType {
  PAYMENT_SUCCEEDED = 'PAYMENT_SUCCEEDED',
  PAYMENT_FAILED = 'PAYMENT_FAILED',
  INVOICE_CREATED = 'INVOICE_CREATED',
  INVOICE_PAID = 'INVOICE_PAID',
  INVOICE_PAYMENT_FAILED = 'INVOICE_PAYMENT_FAILED',
  PAYMENT_METHOD_EXPIRING = 'PAYMENT_METHOD_EXPIRING',
  PAYMENT_METHOD_EXPIRED = 'PAYMENT_METHOD_EXPIRED',
  REFUND_PROCESSED = 'REFUND_PROCESSED',
}

export interface BillingNotification {
  id: string
  type: BillingNotificationType
  title: string
  message: string
  severity: 'info' | 'warning' | 'error' | 'success'
  createdAt: Date
  read: boolean
  actionUrl?: string
  actionLabel?: string
  metadata?: Record<string, any>
}

// ============================================================================
// Billing Settings Types
// ============================================================================

export interface BillingSettings {
  autoPayEnabled: boolean
  invoiceEmailEnabled: boolean
  paymentReminderEnabled: boolean
  billingEmail?: string
  taxIdNumber?: string
  companyName?: string
  billingAddress?: {
    line1?: string
    line2?: string
    city?: string
    state?: string
    postalCode?: string
    country?: string
  }
}

export interface UpdateBillingSettingsRequest {
  autoPayEnabled?: boolean
  invoiceEmailEnabled?: boolean
  paymentReminderEnabled?: boolean
  billingEmail?: string
  taxIdNumber?: string
  companyName?: string
  billingAddress?: BillingSettings['billingAddress']
}

// ============================================================================
// Tax Types
// ============================================================================

export interface TaxRate {
  id: string
  displayName: string
  percentage: number
  inclusive: boolean
  jurisdiction: string
  active: boolean
}

export interface TaxCalculation {
  subtotal: number
  taxAmount: number
  total: number
  taxRates: TaxRate[]
  taxInclusive: boolean
}

// ============================================================================
// Export all types
// ============================================================================

export type {
  PaymentMethod,
  AddPaymentMethodRequest,
  UpdatePaymentMethodRequest,
  Invoice,
  InvoiceLineItem,
  InvoiceFilters,
  Transaction,
  TransactionFilters,
  CostBreakdown,
  CostBreakdownItem,
  MonthlyCostData,
  CostProjection,
  CostOptimizationTip,
  BillingSummary,
  BillingHistoryEntry,
  BillingHistoryFilters,
  StripeSetupIntent,
  StripePaymentIntent,
  StripeCustomer,
}
