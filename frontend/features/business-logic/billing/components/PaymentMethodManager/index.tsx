/**
 * PaymentMethodManager Component
 * Manage payment methods with Stripe Elements integration
 */

'use client'

import React, { useState } from 'react'
import { CreditCard, Plus, Trash2, Check, AlertCircle, Loader2, Star } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import {
  usePaymentMethods,
  useAddPaymentMethod,
  useSetDefaultPaymentMethod,
  useDeletePaymentMethod,
  useCreateSetupIntent,
  formatCardDisplay,
  formatExpiryDate,
  isCardExpiringSoon,
  isCardExpired,
} from '../../hooks/use-payment-methods'
import { PaymentMethod, CardBrand } from '../../types'
import { loadStripe, StripeElementsOptions } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'

// Initialize Stripe
const stripePromise = loadStripe(
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''
)

// ============================================================================
// Card Brand Icons
// ============================================================================

const CARD_BRAND_CONFIG = {
  [CardBrand.VISA]: {
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  [CardBrand.MASTERCARD]: {
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
  },
  [CardBrand.AMEX]: {
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
  },
  [CardBrand.DISCOVER]: {
    color: 'text-orange-500',
    bgColor: 'bg-orange-50',
  },
  [CardBrand.DINERS]: {
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
  },
  [CardBrand.JCB]: {
    color: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  [CardBrand.UNIONPAY]: {
    color: 'text-red-600',
    bgColor: 'bg-red-50',
  },
  [CardBrand.UNKNOWN]: {
    color: 'text-gray-600',
    bgColor: 'bg-gray-50',
  },
}

// ============================================================================
// Payment Method Card Component
// ============================================================================

interface PaymentMethodCardProps {
  paymentMethod: PaymentMethod
  onSetDefault: (id: string) => void
  onDelete: (id: string) => void
  isLoading?: boolean
}

const PaymentMethodCard: React.FC<PaymentMethodCardProps> = ({
  paymentMethod,
  onSetDefault,
  onDelete,
  isLoading,
}) => {
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)

  if (!paymentMethod.card) return null

  const { card } = paymentMethod
  const brandConfig = CARD_BRAND_CONFIG[card.brand]
  const expiringSoon = isCardExpiringSoon(paymentMethod)
  const expired = isCardExpired(paymentMethod)

  return (
    <>
      <Card
        className={cn(
          'relative transition-all hover:shadow-md',
          paymentMethod.isDefault && 'ring-2 ring-primary',
          expired && 'opacity-60'
        )}
      >
        {/* Default Badge */}
        {paymentMethod.isDefault && (
          <div className="absolute -top-2 -right-2">
            <Badge className="bg-primary">
              <Star className="w-3 h-3 mr-1 fill-current" />
              Default
            </Badge>
          </div>
        )}

        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {/* Card Icon */}
              <div
                className={cn(
                  'p-2 rounded-lg',
                  brandConfig.bgColor
                )}
              >
                <CreditCard className={cn('w-6 h-6', brandConfig.color)} />
              </div>

              {/* Card Info */}
              <div>
                <CardTitle className="text-base">
                  {formatCardDisplay(paymentMethod)}
                </CardTitle>
                <CardDescription className="text-xs mt-1">
                  Expires {formatExpiryDate(paymentMethod)}
                  {expiringSoon && !expired && (
                    <Badge variant="outline" className="ml-2 text-xs">
                      Expiring Soon
                    </Badge>
                  )}
                  {expired && (
                    <Badge variant="destructive" className="ml-2 text-xs">
                      Expired
                    </Badge>
                  )}
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Billing Details */}
          {paymentMethod.billingDetails?.name && (
            <p className="text-sm text-muted-foreground">
              {paymentMethod.billingDetails.name}
            </p>
          )}
          {paymentMethod.billingDetails?.address && (
            <p className="text-xs text-muted-foreground mt-1">
              {paymentMethod.billingDetails.address.city},{' '}
              {paymentMethod.billingDetails.address.country}
            </p>
          )}

          {/* Warnings */}
          {(expiringSoon || expired) && (
            <Alert variant={expired ? 'destructive' : 'default'} className="mt-3">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                {expired
                  ? 'This card has expired. Please update your payment method.'
                  : 'This card will expire soon. Consider updating your payment method.'}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="flex gap-2">
          {!paymentMethod.isDefault && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onSetDefault(paymentMethod.id)}
              disabled={isLoading || expired}
              className="flex-1"
            >
              {isLoading ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <>
                  <Check className="w-3 h-3 mr-1" />
                  Set as Default
                </>
              )}
            </Button>
          )}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
            disabled={isLoading}
            className={paymentMethod.isDefault ? 'flex-1' : ''}
          >
            <Trash2 className="w-3 h-3 mr-1" />
            Remove
          </Button>
        </CardFooter>
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Payment Method</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this payment method?
              {paymentMethod.isDefault && (
                <span className="block mt-2 text-orange-600 font-medium">
                  This is your default payment method. You'll need to set
                  another card as default after removing this one.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete(paymentMethod.id)
                setShowDeleteDialog(false)
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// ============================================================================
// Add Payment Method Form Component
// ============================================================================

interface AddPaymentMethodFormProps {
  onSuccess: () => void
  onCancel: () => void
}

const AddPaymentMethodForm: React.FC<AddPaymentMethodFormProps> = ({
  onSuccess,
  onCancel,
}) => {
  const stripe = useStripe()
  const elements = useElements()
  const [isProcessing, setIsProcessing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addPaymentMethodMutation = useAddPaymentMethod()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!stripe || !elements) {
      return
    }

    setIsProcessing(true)
    setError(null)

    try {
      // Confirm the setup
      const { error: submitError, setupIntent } = await elements.submit()

      if (submitError) {
        setError(submitError.message || 'An error occurred')
        setIsProcessing(false)
        return
      }

      // Add payment method via API
      addPaymentMethodMutation.mutate(
        {
          stripePaymentMethodId: setupIntent!.payment_method as string,
          setAsDefault: false,
        },
        {
          onSuccess: () => {
            onSuccess()
          },
          onError: (err: Error) => {
            setError(err.message)
          },
          onSettled: () => {
            setIsProcessing(false)
          },
        }
      )
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
      setIsProcessing(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <PaymentElement />
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isProcessing}
          className="flex-1"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || !elements || isProcessing}
          className="flex-1"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            'Add Payment Method'
          )}
        </Button>
      </div>
    </form>
  )
}

// ============================================================================
// Add Payment Method Dialog Component
// ============================================================================

interface AddPaymentMethodDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const AddPaymentMethodDialog: React.FC<AddPaymentMethodDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const createSetupIntentMutation = useCreateSetupIntent()
  const [clientSecret, setClientSecret] = useState<string | null>(null)

  // Create setup intent when dialog opens
  React.useEffect(() => {
    if (open && !clientSecret) {
      createSetupIntentMutation.mutate(undefined, {
        onSuccess: (data) => {
          setClientSecret(data.clientSecret)
        },
      })
    }
  }, [open])

  // Reset when dialog closes
  React.useEffect(() => {
    if (!open) {
      setClientSecret(null)
    }
  }, [open])

  const elementsOptions: StripeElementsOptions = {
    clientSecret: clientSecret || '',
    appearance: {
      theme: 'stripe',
    },
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add Payment Method</DialogTitle>
          <DialogDescription>
            Add a new payment method to your account securely with Stripe
          </DialogDescription>
        </DialogHeader>

        {createSetupIntentMutation.isPending && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        )}

        {createSetupIntentMutation.error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {createSetupIntentMutation.error.message}
            </AlertDescription>
          </Alert>
        )}

        {clientSecret && (
          <Elements stripe={stripePromise} options={elementsOptions}>
            <AddPaymentMethodForm
              onSuccess={() => onOpenChange(false)}
              onCancel={() => onOpenChange(false)}
            />
          </Elements>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ============================================================================
// Main PaymentMethodManager Component
// ============================================================================

export interface PaymentMethodManagerProps {
  className?: string
}

export const PaymentMethodManager: React.FC<PaymentMethodManagerProps> = ({
  className,
}) => {
  const [showAddDialog, setShowAddDialog] = useState(false)

  const { data: paymentMethodsData, isLoading } = usePaymentMethods()
  const setDefaultMutation = useSetDefaultPaymentMethod()
  const deleteMutation = useDeletePaymentMethod()

  const paymentMethods = paymentMethodsData?.paymentMethods || []

  const handleSetDefault = (paymentMethodId: string) => {
    setDefaultMutation.mutate(paymentMethodId)
  }

  const handleDelete = (paymentMethodId: string) => {
    deleteMutation.mutate(paymentMethodId)
  }

  // Loading state
  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Payment Methods</h2>
          <p className="text-muted-foreground mt-1">
            Manage your payment methods and billing information
          </p>
        </div>
        <Button onClick={() => setShowAddDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Add Payment Method
        </Button>
      </div>

      {/* No Payment Methods */}
      {paymentMethods.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <CreditCard className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">
              No Payment Methods
            </h3>
            <p className="text-sm text-muted-foreground text-center max-w-md mb-6">
              Add a payment method to enable automatic billing and ensure
              uninterrupted service
            </p>
            <Button onClick={() => setShowAddDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Payment Method
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Payment Methods Grid */}
      {paymentMethods.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {paymentMethods.map((method) => (
            <PaymentMethodCard
              key={method.id}
              paymentMethod={method}
              onSetDefault={handleSetDefault}
              onDelete={handleDelete}
              isLoading={
                setDefaultMutation.isPending || deleteMutation.isPending
              }
            />
          ))}
        </div>
      )}

      {/* Security Notice */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Secure Payment Processing</AlertTitle>
        <AlertDescription>
          All payment information is securely processed and stored by Stripe.
          We never store your full card details on our servers.
        </AlertDescription>
      </Alert>

      {/* Add Payment Method Dialog */}
      <AddPaymentMethodDialog
        open={showAddDialog}
        onOpenChange={setShowAddDialog}
      />
    </div>
  )
}

export default PaymentMethodManager
