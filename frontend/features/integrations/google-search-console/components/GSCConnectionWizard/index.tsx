/**
 * GSC Connection Wizard Component
 *
 * Multi-step wizard for connecting Google Search Console properties.
 * Guides users through property selection, OAuth flow, and verification.
 *
 * Features:
 * - 4-step wizard flow
 * - Property type selection (domain vs URL prefix)
 * - OAuth 2.0 integration
 * - Verification status check
 * - Success/error handling
 * - Responsive design
 */

'use client';

import React, { useState, useEffect } from 'react';
import { FeatureErrorBoundary } from '@/components/FeatureErrorBoundary';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  useInitiateGSCOAuth,
  useCompleteGSCOAuth,
  useCreateGSCConnection,
  useGSCConnections
} from '../../hooks/use-gsc-connection';
import type {
  GSCConnectionWizardProps,
  GSCConnectionConfig,
  GSCConnection
} from '../../types';
import {
  CheckCircle2,
  XCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Globe,
  Link2,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';

// ============================================================================
// Types
// ============================================================================

type WizardStep = 'property-type' | 'property-url' | 'oauth' | 'verification';

interface WizardState {
  step: WizardStep;
  propertyType: 'domain' | 'url_prefix';
  siteUrl: string;
  autoSync: boolean;
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  isVerifying: boolean;
  error: string | null;
}

// ============================================================================
// Main Component
// ============================================================================

function GSCConnectionWizardContent({
  onComplete,
  onCancel,
  existingConnections = [],
}: GSCConnectionWizardProps) {
  // State management
  const [wizardState, setWizardState] = useState<WizardState>({
    step: 'property-type',
    propertyType: 'url_prefix',
    siteUrl: '',
    autoSync: true,
    syncFrequency: 'daily',
    isVerifying: false,
    error: null,
  });

  // Hooks
  const initiateOAuth = useInitiateGSCOAuth();
  const completeOAuth = useCompleteGSCOAuth();
  const createConnection = useCreateGSCConnection();
  const { data: connections, refetch: refetchConnections } = useGSCConnections();

  // Handle OAuth callback
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      const state = params.get('state');

      if (code && state && wizardState.step === 'oauth') {
        handleOAuthCallback(code, state);
      }
    }
  }, [wizardState.step]);

  // ============================================================================
  // Event Handlers
  // ============================================================================

  const handleOAuthCallback = async (code: string, state: string) => {
    try {
      setWizardState(prev => ({ ...prev, isVerifying: true, error: null }));

      const connection = await completeOAuth.mutateAsync({ code, state });

      // Move to verification step
      setWizardState(prev => ({ ...prev, step: 'verification', isVerifying: false }));

      // Complete the wizard with the connection
      // No setTimeout - complete immediately after verification
      onComplete(connection);
    } catch (error) {
      setWizardState(prev => ({
        ...prev,
        isVerifying: false,
        error: error instanceof Error ? error.message : 'OAuth flow failed',
      }));
    }
  };

  const handlePropertyTypeSelect = (type: 'domain' | 'url_prefix') => {
    setWizardState(prev => ({ ...prev, propertyType: type }));
  };

  const handleSiteUrlChange = (url: string) => {
    setWizardState(prev => ({ ...prev, siteUrl: url, error: null }));
  };

  const handleNextStep = () => {
    const steps: WizardStep[] = ['property-type', 'property-url', 'oauth', 'verification'];
    const currentIndex = steps.indexOf(wizardState.step);

    // Validation
    if (wizardState.step === 'property-url') {
      if (!validateSiteUrl(wizardState.siteUrl, wizardState.propertyType)) {
        setWizardState(prev => ({
          ...prev,
          error: 'Please enter a valid site URL',
        }));
        return;
      }

      // Check for duplicate
      const isDuplicate = existingConnections.some(
        conn => conn.siteUrl === wizardState.siteUrl
      );
      if (isDuplicate) {
        setWizardState(prev => ({
          ...prev,
          error: 'This property is already connected',
        }));
        return;
      }
    }

    if (currentIndex < steps.length - 1) {
      setWizardState(prev => ({ ...prev, step: steps[currentIndex + 1], error: null }));
    }
  };

  const handlePreviousStep = () => {
    const steps: WizardStep[] = ['property-type', 'property-url', 'oauth', 'verification'];
    const currentIndex = steps.indexOf(wizardState.step);

    if (currentIndex > 0) {
      setWizardState(prev => ({ ...prev, step: steps[currentIndex - 1], error: null }));
    }
  };

  const handleStartOAuth = async () => {
    try {
      setWizardState(prev => ({ ...prev, isVerifying: true, error: null }));

      const config: GSCConnectionConfig = {
        siteUrl: wizardState.siteUrl,
        propertyType: wizardState.propertyType,
        autoSync: wizardState.autoSync,
        syncFrequency: wizardState.syncFrequency,
      };

      await initiateOAuth.mutateAsync(config);
      // User will be redirected to Google OAuth page
    } catch (error) {
      setWizardState(prev => ({
        ...prev,
        isVerifying: false,
        error: error instanceof Error ? error.message : 'Failed to start OAuth flow',
      }));
    }
  };

  // ============================================================================
  // Render Steps
  // ============================================================================

  const renderPropertyTypeStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Select Property Type</h3>
        <p className="text-sm text-muted-foreground">
          Choose the type of property you want to connect
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* URL Prefix Option */}
        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${
            wizardState.propertyType === 'url_prefix'
              ? 'border-primary ring-2 ring-primary'
              : ''
          }`}
          onClick={() => handlePropertyTypeSelect('url_prefix')}
        >
          <CardHeader>
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">URL Prefix</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-sm">
              Track a specific URL path and all its subpaths. Best for single sites or specific sections.
            </CardDescription>
            <div className="mt-4 space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Examples:</div>
              <div className="text-xs space-y-1">
                <div className="font-mono bg-muted p-2 rounded">https://example.com/</div>
                <div className="font-mono bg-muted p-2 rounded">https://blog.example.com/</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Domain Property Option */}
        <Card
          className={`cursor-pointer transition-all hover:shadow-md ${
            wizardState.propertyType === 'domain'
              ? 'border-primary ring-2 ring-primary'
              : ''
          }`}
          onClick={() => handlePropertyTypeSelect('domain')}
        >
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Domain Property</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <CardDescription className="text-sm">
              Track all URLs across all subdomains and protocols. Best for comprehensive tracking.
            </CardDescription>
            <div className="mt-4 space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Examples:</div>
              <div className="text-xs space-y-1">
                <div className="font-mono bg-muted p-2 rounded">sc-domain:example.com</div>
              </div>
              <Badge variant="secondary" className="text-xs">Requires DNS verification</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );

  const renderPropertyUrlStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Enter Property URL</h3>
        <p className="text-sm text-muted-foreground">
          Enter the {wizardState.propertyType === 'domain' ? 'domain' : 'URL'} you want to connect
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="siteUrl">
            {wizardState.propertyType === 'domain' ? 'Domain' : 'Site URL'}
          </Label>
          <Input
            id="siteUrl"
            type="text"
            placeholder={
              wizardState.propertyType === 'domain'
                ? 'sc-domain:example.com'
                : 'https://example.com/'
            }
            value={wizardState.siteUrl}
            onChange={(e) => handleSiteUrlChange(e.target.value)}
            className={wizardState.error ? 'border-destructive' : ''}
          />
          {wizardState.error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />
              <span>{wizardState.error}</span>
            </div>
          )}
        </div>

        <Separator />

        <div className="space-y-3">
          <Label>Sync Settings</Label>

          <div className="space-y-2">
            <Label htmlFor="syncFrequency" className="text-sm font-normal">
              Sync Frequency
            </Label>
            <Tabs
              value={wizardState.syncFrequency}
              onValueChange={(value) =>
                setWizardState(prev => ({
                  ...prev,
                  syncFrequency: value as 'realtime' | 'hourly' | 'daily',
                }))
              }
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="daily">Daily</TabsTrigger>
                <TabsTrigger value="hourly">Hourly</TabsTrigger>
                <TabsTrigger value="realtime">Real-time</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        <div className="bg-muted p-4 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
            <div className="text-sm">
              <p className="font-medium mb-1">Before you continue:</p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Make sure you have access to this property in Google Search Console</li>
                <li>You'll need to authorize access in the next step</li>
                <li>
                  {wizardState.propertyType === 'domain'
                    ? 'Domain properties require DNS verification'
                    : 'URL prefix properties can use multiple verification methods'}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderOAuthStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Authorize Access</h3>
        <p className="text-sm text-muted-foreground">
          Connect to Google Search Console to authorize access to your property
        </p>
      </div>

      <Card className="border-dashed">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">OAuth Authorization</CardTitle>
            </div>
            <Badge variant="outline">Secure</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2 text-sm">
            <p className="font-medium">Property Details:</p>
            <div className="bg-muted p-3 rounded-md font-mono text-xs">
              {wizardState.siteUrl}
            </div>
          </div>

          <Separator />

          <div className="space-y-2 text-sm">
            <p className="font-medium">What we'll access:</p>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Search performance data</li>
              <li>Index coverage status</li>
              <li>Sitemap information</li>
              <li>Mobile usability issues</li>
            </ul>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-900">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div className="text-sm text-blue-900 dark:text-blue-100">
                <p className="font-medium mb-1">Secure Connection</p>
                <p className="text-blue-700 dark:text-blue-300">
                  You'll be redirected to Google's secure login page. We never have access to your Google password.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter>
          <Button
            onClick={handleStartOAuth}
            disabled={wizardState.isVerifying || initiateOAuth.isPending}
            className="w-full"
          >
            {wizardState.isVerifying || initiateOAuth.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <ExternalLink className="mr-2 h-4 w-4" />
                Continue with Google
              </>
            )}
          </Button>
        </CardFooter>
      </Card>

      {wizardState.error && (
        <div className="flex items-center gap-2 p-4 bg-destructive/10 border border-destructive rounded-lg">
          <XCircle className="h-5 w-5 text-destructive" />
          <p className="text-sm text-destructive">{wizardState.error}</p>
        </div>
      )}
    </div>
  );

  const renderVerificationStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="flex justify-center mb-4">
          {wizardState.isVerifying ? (
            <Loader2 className="h-12 w-12 text-primary animate-spin" />
          ) : wizardState.error ? (
            <XCircle className="h-12 w-12 text-destructive" />
          ) : (
            <CheckCircle2 className="h-12 w-12 text-green-500" />
          )}
        </div>
        <h3 className="text-lg font-semibold mb-2">
          {wizardState.isVerifying
            ? 'Verifying Connection...'
            : wizardState.error
            ? 'Connection Failed'
            : 'Connection Successful!'}
        </h3>
        <p className="text-sm text-muted-foreground">
          {wizardState.isVerifying
            ? 'Please wait while we verify your Google Search Console connection'
            : wizardState.error
            ? 'There was an issue connecting to Google Search Console'
            : 'Your Google Search Console property has been connected successfully'}
        </p>
      </div>

      {!wizardState.isVerifying && !wizardState.error && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Connected Property</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
              <div>
                <div className="font-mono text-sm">{wizardState.siteUrl}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {wizardState.propertyType === 'domain' ? 'Domain Property' : 'URL Prefix'}
                </div>
              </div>
              <Badge variant="default" className="bg-green-500">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Connected
              </Badge>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-muted-foreground">Sync Frequency</div>
                <div className="font-medium capitalize">{wizardState.syncFrequency}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Auto Sync</div>
                <div className="font-medium">{wizardState.autoSync ? 'Enabled' : 'Disabled'}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {wizardState.error && (
        <div className="p-4 bg-destructive/10 border border-destructive rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="h-5 w-5 text-destructive" />
            <p className="font-medium text-destructive">Error Details</p>
          </div>
          <p className="text-sm text-destructive">{wizardState.error}</p>
        </div>
      )}
    </div>
  );

  // ============================================================================
  // Main Render
  // ============================================================================

  const currentStepIndex = ['property-type', 'property-url', 'oauth', 'verification'].indexOf(
    wizardState.step
  );

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Connect Google Search Console</CardTitle>
        <CardDescription>
          Follow the steps below to connect your Google Search Console property
        </CardDescription>

        {/* Progress Indicator */}
        <div className="flex items-center justify-between mt-4">
          {['Property Type', 'Site URL', 'Authorization', 'Verification'].map((label, index) => (
            <div key={label} className="flex items-center">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full border-2 ${
                  index <= currentStepIndex
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-muted bg-background text-muted-foreground'
                }`}
              >
                {index < currentStepIndex ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <span className="text-xs font-medium">{index + 1}</span>
                )}
              </div>
              <div
                className={`ml-2 text-xs font-medium hidden md:block ${
                  index <= currentStepIndex ? 'text-foreground' : 'text-muted-foreground'
                }`}
              >
                {label}
              </div>
              {index < 3 && (
                <div
                  className={`w-8 md:w-16 h-0.5 mx-2 ${
                    index < currentStepIndex ? 'bg-primary' : 'bg-muted'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </CardHeader>

      <CardContent className="min-h-[400px]">
        {wizardState.step === 'property-type' && renderPropertyTypeStep()}
        {wizardState.step === 'property-url' && renderPropertyUrlStep()}
        {wizardState.step === 'oauth' && renderOAuthStep()}
        {wizardState.step === 'verification' && renderVerificationStep()}
      </CardContent>

      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={wizardState.step === 'property-type' ? onCancel : handlePreviousStep}
          disabled={wizardState.isVerifying || wizardState.step === 'verification'}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {wizardState.step === 'property-type' ? 'Cancel' : 'Back'}
        </Button>

        {wizardState.step !== 'oauth' && wizardState.step !== 'verification' && (
          <Button onClick={handleNextStep} disabled={wizardState.isVerifying}>
            Next
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

// ============================================================================
// Helper Functions
// ============================================================================

function validateSiteUrl(url: string, propertyType: 'domain' | 'url_prefix'): boolean {
  if (!url) return false;

  if (propertyType === 'domain') {
    // Domain property format: sc-domain:example.com
    return /^sc-domain:[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(url);
  } else {
    // URL prefix format: https://example.com/
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }
}

// Export wrapped with error boundary
export default function GSCConnectionWizard(props: GSCConnectionWizardProps) {
  return (
    <FeatureErrorBoundary featureName="GSC Connection Wizard">
      <GSCConnectionWizardContent {...props} />
    </FeatureErrorBoundary>
  );
}
