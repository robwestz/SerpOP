/**
 * UpgradeDowngradeWizard Component
 * Multi-step wizard for upgrading or downgrading subscriptions
 */

'use client'

import React, { useState, useEffect } from 'react'
import {
  Check,
  ChevronRight,
  ChevronLeft,
  CreditCard,
  Calendar,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import {
  usePreviewSubscriptionChange,
  useUpgradeSubscription,
  useDowngradeSubscription,
} from '../../hooks/use-subscription-management'
import { useCurrentSubscription } from '../../hooks/use-current-subscription'
import {
  SubscriptionPlan,
  BillingCycle,
  SubscriptionChangePreview,
  ChangeType,
} from '../../types'

// ============================================================================
// Types
// ============================================================================

interface UpgradeDowngradeWizardProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  targetPlan: SubscriptionPlan
  onSuccess?: () => void
}

enum WizardStep {
  PLAN_CONFIRMATION = 'plan_confirmation',
  BILLING_CYCLE = 'billing_cycle',
  PREVIEW = 'preview',
  PAYMENT = 'payment',
  CONFIRMATION = 'confirmation',
}

// ============================================================================
// Step Configuration
// ============================================================================

const STEPS = [
  {
    id: WizardStep.PLAN_CONFIRMATION,
    title: 'Confirm Plan',
    description: 'Review your plan selection',
  },
  {
    id: WizardStep.BILLING_CYCLE,
    title: 'Billing Cycle',
    description: 'Choose your billing frequency',
  },
  {
    id: WizardStep.PREVIEW,
    title: 'Review Changes',
    description: 'Preview pricing and features',
  },
  {
    id: WizardStep.PAYMENT,
    title: 'Payment',
    description: 'Confirm payment method',
  },
  {
    id: WizardStep.CONFIRMATION,
    title: 'Complete',
    description: 'Subscription updated',
  },
]

// ============================================================================
// Step 1: Plan Confirmation
// ============================================================================

interface PlanConfirmationStepProps {
  currentPlan: SubscriptionPlan
  targetPlan: SubscriptionPlan
  onNext: () => void
  onCancel: () => void
}

const PlanConfirmationStep: React.FC<PlanConfirmationStepProps> = ({
  currentPlan,
  targetPlan,
  onNext,
  onCancel,
}) => {
  const isUpgrade =
    targetPlan.order > currentPlan.order
  const Icon = isUpgrade ? TrendingUp : TrendingDown

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <div className="flex justify-center">
          <Icon
            className={cn(
              'w-16 h-16',
              isUpgrade ? 'text-green-500' : 'text-orange-500'
            )}
          />
        </div>
        <h3 className="text-2xl font-bold">
          {isUpgrade ? 'Upgrade' : 'Downgrade'} to {targetPlan.name}
        </h3>
        <p className="text-muted-foreground">
          You're about to {isUpgrade ? 'upgrade' : 'downgrade'} from{' '}
          {currentPlan.name} to {targetPlan.name}
        </p>
      </div>

      {/* Plan Comparison */}
      <div className="grid md:grid-cols-2 gap-4">
        {/* Current Plan */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Current Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-bold">{currentPlan.name}</p>
            <p className="text-sm text-muted-foreground">
              {currentPlan.description}
            </p>
          </CardContent>
        </Card>

        {/* Target Plan */}
        <Card className="border-primary">
          <CardHeader>
            <CardTitle className="text-sm font-medium text-primary">
              New Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-2xl font-bold">{targetPlan.name}</p>
            <p className="text-sm text-muted-foreground">
              {targetPlan.description}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Feature Highlights */}
      {isUpgrade && (
        <Card className="bg-green-50 dark:bg-green-950/20">
          <CardHeader>
            <CardTitle className="text-sm">You'll Get Access To:</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {targetPlan.features
                .filter(
                  (f) =>
                    f.included &&
                    !currentPlan.features.find(
                      (cf) => cf.feature.id === f.feature.id && cf.included
                    )
                )
                .slice(0, 5)
                .map((feature) => (
                  <li key={feature.feature.id} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                    <span className="text-sm">{feature.feature.name}</span>
                  </li>
                ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button onClick={onNext} className="flex-1">
          Continue
          <ChevronRight className="ml-2 w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// Step 2: Billing Cycle Selection
// ============================================================================

interface BillingCycleStepProps {
  targetPlan: SubscriptionPlan
  selectedCycle: BillingCycle
  onCycleChange: (cycle: BillingCycle) => void
  onNext: () => void
  onBack: () => void
}

const BillingCycleStep: React.FC<BillingCycleStepProps> = ({
  targetPlan,
  selectedCycle,
  onCycleChange,
  onNext,
  onBack,
}) => {
  const monthlyPrice = targetPlan.pricing.monthly / 100
  const annualPrice = targetPlan.pricing.annual / 100
  const annualMonthlyPrice = annualPrice / 12
  const annualSavings = (monthlyPrice * 12 - annualPrice).toFixed(0)
  const savingsPercent = targetPlan.pricing.annualDiscount

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <Calendar className="w-12 h-12 mx-auto text-primary" />
        <h3 className="text-2xl font-bold">Choose Billing Cycle</h3>
        <p className="text-muted-foreground">
          Select how often you'd like to be billed
        </p>
      </div>

      <RadioGroup
        value={selectedCycle}
        onValueChange={(value) => onCycleChange(value as BillingCycle)}
      >
        {/* Monthly Option */}
        <Card
          className={cn(
            'cursor-pointer transition-all',
            selectedCycle === BillingCycle.MONTHLY && 'ring-2 ring-primary'
          )}
          onClick={() => onCycleChange(BillingCycle.MONTHLY)}
        >
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <RadioGroupItem value={BillingCycle.MONTHLY} id="monthly" />
                <div className="space-y-1">
                  <Label htmlFor="monthly" className="text-lg font-semibold cursor-pointer">
                    Monthly Billing
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Pay month-to-month with flexibility to cancel anytime
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">${monthlyPrice}</p>
                <p className="text-sm text-muted-foreground">/month</p>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Annual Option */}
        <Card
          className={cn(
            'cursor-pointer transition-all relative',
            selectedCycle === BillingCycle.ANNUAL && 'ring-2 ring-primary'
          )}
          onClick={() => onCycleChange(BillingCycle.ANNUAL)}
        >
          {savingsPercent > 0 && (
            <div className="absolute -top-3 right-4">
              <Badge className="bg-green-500">
                Save {savingsPercent}%
              </Badge>
            </div>
          )}
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <RadioGroupItem value={BillingCycle.ANNUAL} id="annual" />
                <div className="space-y-1">
                  <Label htmlFor="annual" className="text-lg font-semibold cursor-pointer">
                    Annual Billing
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Pay annually and save ${annualSavings}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold">${annualMonthlyPrice.toFixed(0)}</p>
                <p className="text-sm text-muted-foreground">/month</p>
                <p className="text-xs text-muted-foreground mt-1">
                  ${annualPrice} billed annually
                </p>
              </div>
            </div>
          </CardHeader>
        </Card>
      </RadioGroup>

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          <ChevronLeft className="mr-2 w-4 h-4" />
          Back
        </Button>
        <Button onClick={onNext} className="flex-1">
          Continue
          <ChevronRight className="ml-2 w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// Step 3: Preview Changes
// ============================================================================

interface PreviewStepProps {
  preview: SubscriptionChangePreview | undefined
  isLoading: boolean
  onNext: () => void
  onBack: () => void
}

const PreviewStep: React.FC<PreviewStepProps> = ({
  preview,
  isLoading,
  onNext,
  onBack,
}) => {
  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 space-y-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Calculating changes...</p>
      </div>
    )
  }

  if (!preview) {
    return null
  }

  const isUpgrade = preview.change.changeType === ChangeType.UPGRADE
  const prorated = preview.estimatedCost

  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold">Review Your Changes</h3>
        <p className="text-muted-foreground">
          Here's what will change with your subscription
        </p>
      </div>

      {/* Pricing Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Pricing Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">Credit from current plan</span>
            <span className="font-semibold text-green-500">
              -${(prorated.credit / 100).toFixed(2)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">New plan charge</span>
            <span className="font-semibold">
              ${(prorated.newCharge / 100).toFixed(2)}
            </span>
          </div>
          <Separator />
          <div className="flex justify-between items-center text-lg">
            <span className="font-semibold">
              {isUpgrade ? 'Amount Due Today' : 'Refund'}
            </span>
            <span className="font-bold">
              ${(Math.abs(prorated.amount) / 100).toFixed(2)}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">
            Next billing date:{' '}
            {new Date(prorated.nextBillingDate).toLocaleDateString()}
          </p>
        </CardContent>
      </Card>

      {/* Feature Changes */}
      {(preview.featureChanges.added.length > 0 ||
        preview.featureChanges.removed.length > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Feature Changes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {preview.featureChanges.added.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-green-600 mb-2">
                  New Features
                </h4>
                <ul className="space-y-1">
                  {preview.featureChanges.added.map((feature) => (
                    <li
                      key={feature.id}
                      className="text-sm flex items-center gap-2"
                    >
                      <Check className="w-3 h-3 text-green-500" />
                      {feature.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {preview.featureChanges.removed.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-orange-600 mb-2">
                  Removed Features
                </h4>
                <ul className="space-y-1">
                  {preview.featureChanges.removed.map((feature) => (
                    <li
                      key={feature.id}
                      className="text-sm flex items-center gap-2"
                    >
                      <AlertCircle className="w-3 h-3 text-orange-500" />
                      {feature.name}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Warnings */}
      {preview.warnings && preview.warnings.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Important Notice</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside space-y-1">
              {preview.warnings.map((warning, idx) => (
                <li key={idx}>{warning}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onBack} className="flex-1">
          <ChevronLeft className="mr-2 w-4 h-4" />
          Back
        </Button>
        <Button onClick={onNext} className="flex-1">
          {isUpgrade ? 'Proceed to Payment' : 'Confirm Downgrade'}
          <ChevronRight className="ml-2 w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

// ============================================================================
// Main Wizard Component
// ============================================================================

export const UpgradeDowngradeWizard: React.FC<UpgradeDowngradeWizardProps> = ({
  open,
  onOpenChange,
  targetPlan,
  onSuccess,
}) => {
  const [currentStep, setCurrentStep] = useState<WizardStep>(
    WizardStep.PLAN_CONFIRMATION
  )
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>(
    BillingCycle.MONTHLY
  )

  const { data: currentData } = useCurrentSubscription()
  const previewMutation = usePreviewSubscriptionChange()
  const upgradeMutation = useUpgradeSubscription()
  const downgradeMutation = useDowngradeSubscription()

  const currentPlan = currentData?.subscription?.plan
  const isUpgrade = targetPlan.order > (currentPlan?.order || 0)

  const currentStepIndex = STEPS.findIndex((s) => s.id === currentStep)
  const progress = ((currentStepIndex + 1) / STEPS.length) * 100

  // Preview changes when reaching preview step
  useEffect(() => {
    if (currentStep === WizardStep.PREVIEW && !previewMutation.data) {
      previewMutation.mutate({
        newPlanId: targetPlan.id,
        newCycle: selectedCycle,
        immediate: true,
      })
    }
  }, [currentStep, targetPlan.id, selectedCycle])

  const handleNext = () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < STEPS.length) {
      setCurrentStep(STEPS[nextIndex].id)
    }
  }

  const handleBack = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      setCurrentStep(STEPS[prevIndex].id)
    }
  }

  const handleConfirm = async () => {
    const mutation = isUpgrade ? upgradeMutation : downgradeMutation

    mutation.mutate(
      {
        newPlanId: targetPlan.id,
        newCycle: selectedCycle,
        immediate: true,
      },
      {
        onSuccess: () => {
          setCurrentStep(WizardStep.CONFIRMATION)
          setTimeout(() => {
            onOpenChange(false)
            onSuccess?.()
          }, 2000)
        },
      }
    )
  }

  if (!currentPlan) {
    return null
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isUpgrade ? 'Upgrade' : 'Downgrade'} Subscription
          </DialogTitle>
          <DialogDescription>
            {STEPS[currentStepIndex]?.description}
          </DialogDescription>
        </DialogHeader>

        {/* Progress Bar */}
        <Progress value={progress} className="h-2" />

        {/* Step Content */}
        <div className="py-6">
          {currentStep === WizardStep.PLAN_CONFIRMATION && (
            <PlanConfirmationStep
              currentPlan={currentPlan}
              targetPlan={targetPlan}
              onNext={handleNext}
              onCancel={() => onOpenChange(false)}
            />
          )}

          {currentStep === WizardStep.BILLING_CYCLE && (
            <BillingCycleStep
              targetPlan={targetPlan}
              selectedCycle={selectedCycle}
              onCycleChange={setSelectedCycle}
              onNext={handleNext}
              onBack={handleBack}
            />
          )}

          {currentStep === WizardStep.PREVIEW && (
            <PreviewStep
              preview={previewMutation.data}
              isLoading={previewMutation.isPending}
              onNext={() => setCurrentStep(WizardStep.PAYMENT)}
              onBack={handleBack}
            />
          )}

          {currentStep === WizardStep.PAYMENT && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <CreditCard className="w-12 h-12 mx-auto text-primary" />
                <h3 className="text-2xl font-bold">Confirm Payment</h3>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Your payment method on file will be charged immediately.
                </AlertDescription>
              </Alert>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={handleBack}
                  className="flex-1"
                >
                  <ChevronLeft className="mr-2 w-4 h-4" />
                  Back
                </Button>
                <Button
                  onClick={handleConfirm}
                  className="flex-1"
                  disabled={
                    upgradeMutation.isPending || downgradeMutation.isPending
                  }
                >
                  {upgradeMutation.isPending || downgradeMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Confirm Change'
                  )}
                </Button>
              </div>
            </div>
          )}

          {currentStep === WizardStep.CONFIRMATION && (
            <div className="text-center space-y-4 py-8">
              <div className="flex justify-center">
                <div className="rounded-full bg-green-100 p-4">
                  <Check className="w-12 h-12 text-green-500" />
                </div>
              </div>
              <h3 className="text-2xl font-bold">Success!</h3>
              <p className="text-muted-foreground">
                Your subscription has been updated to {targetPlan.name}
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default UpgradeDowngradeWizard
