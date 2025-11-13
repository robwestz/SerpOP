/**
 * GoogleAdsConnect Component
 *
 * Multi-step wizard for connecting Google Ads accounts
 * Features:
 * - OAuth authentication
 * - Account selection
 * - Configuration setup
 * - Connection testing
 * - Integration with GSC (optional)
 */

'use client';

import React, { useState, useCallback } from 'react';
import { AlertCircle, Check, Loader2, ExternalLink, Link2, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { useGoogleAdsConnection } from '../../hooks/use-google-ads-connection';
import { googleAdsApiService } from '../../services/google-ads-api.service';
import type { GoogleAdsConnectionConfig, GoogleAdsConnectProps } from '../../types';

type WizardStep = 'oauth' | 'account' | 'config' | 'test' | 'complete';

export default function GoogleAdsConnect({
  onComplete,
  onCancel,
  existingConnections = [],
}: GoogleAdsConnectProps) {
  const [currentStep, setCurrentStep] = useState<WizardStep>('oauth');
  const [customerId, setCustomerId] = useState('');
  const [customerIdError, setCustomerIdError] = useState('');
  const [config, setConfig] = useState<GoogleAdsConnectionConfig>({
    customerId: '',
    autoSync: true,
    syncFrequency: 'daily',
    trackConversions: true,
    linkToGSC: false,
  });
  const [testResult, setTestResult] = useState<{ healthy: boolean; message?: string } | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { connect, initiateOAuth } = useGoogleAdsConnection();

  // Check if customer ID already exists
  const customerIdExists = useCallback(
    (id: string) => {
      return existingConnections.some((conn) => conn.customerId === id);
    },
    [existingConnections]
  );

  // Validate customer ID format
  const validateCustomerId = useCallback((id: string): boolean => {
    setCustomerIdError('');

    if (!id.trim()) {
      setCustomerIdError('Customer ID is required');
      return false;
    }

    if (!googleAdsApiService.validateCustomerId(id)) {
      setCustomerIdError('Invalid format. Use XXX-XXX-XXXX or XXXXXXXXXX');
      return false;
    }

    if (customerIdExists(id)) {
      setCustomerIdError('This account is already connected');
      return false;
    }

    return true;
  }, [customerIdExists]);

  // Handle OAuth flow
  const handleOAuthConnect = async () => {
    setIsAuthenticating(true);
    setError(null);

    try {
      const authUrl = await initiateOAuth();
      // Open OAuth popup or redirect
      window.location.href = authUrl;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to initiate OAuth');
      setIsAuthenticating(false);
    }
  };

  // Handle account setup
  const handleAccountSetup = () => {
    if (!validateCustomerId(customerId)) {
      return;
    }

    const formattedId = googleAdsApiService.formatCustomerId(customerId);
    setCustomerId(formattedId);
    setConfig((prev) => ({ ...prev, customerId: formattedId }));
    setCurrentStep('config');
  };

  // Handle configuration
  const handleConfigSubmit = () => {
    setCurrentStep('test');
    // Auto-proceed to connection test
    handleTestConnection();
  };

  // Test connection
  const handleTestConnection = async () => {
    setIsConnecting(true);
    setError(null);

    try {
      // Create connection
      await connect(config);
      setTestResult({ healthy: true, message: 'Connection successful!' });
      setCurrentStep('complete');

      // Auto-complete after short delay
      setTimeout(() => {
        onComplete({
          id: 'temp-id',
          tenantId: 'temp-tenant',
          customerId: config.customerId,
          customerName: 'Google Ads Account',
          accountName: config.customerId,
          currency: 'USD',
          timezone: 'UTC',
          isManagerAccount: false,
          permissionLevel: 'admin',
          connectedAt: new Date().toISOString(),
          syncStatus: 'active',
          syncFrequency: config.syncFrequency,
          healthStatus: 'healthy',
        });
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect');
      setTestResult({ healthy: false, message: 'Connection failed' });
      setCurrentStep('config');
    } finally {
      setIsConnecting(false);
    }
  };

  // Render step content
  const renderStepContent = () => {
    switch (currentStep) {
      case 'oauth':
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <Link2 className="w-8 h-8 text-blue-600" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold">Connect Your Google Ads Account</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Sign in with Google to authorize access to your Google Ads data.
                  We'll request read-only permissions to fetch your campaign data.
                </p>
              </div>
            </div>

            {existingConnections.length > 0 && (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  You have {existingConnections.length} existing connection{existingConnections.length !== 1 ? 's' : ''}.
                  You can connect multiple accounts.
                </AlertDescription>
              </Alert>
            )}

            <Button
              onClick={handleOAuthConnect}
              disabled={isAuthenticating}
              className="w-full"
              size="lg"
            >
              {isAuthenticating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Redirecting to Google...
                </>
              ) : (
                <>
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Sign in with Google
                </>
              )}
            </Button>

            <div className="text-xs text-muted-foreground text-center space-y-1">
              <p>By connecting, you agree to our Terms of Service and Privacy Policy.</p>
              <p>We follow Google's API Services User Data Policy.</p>
            </div>
          </div>
        );

      case 'account':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold">Enter Customer ID</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Your Google Ads Customer ID can be found in the top corner of your Google Ads dashboard.
              </p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="customerId">Customer ID</Label>
                <Input
                  id="customerId"
                  placeholder="123-456-7890"
                  value={customerId}
                  onChange={(e) => {
                    setCustomerId(e.target.value);
                    setCustomerIdError('');
                  }}
                  className={customerIdError ? 'border-red-500' : ''}
                />
                {customerIdError && (
                  <p className="text-sm text-red-500">{customerIdError}</p>
                )}
                <p className="text-xs text-muted-foreground">
                  Format: XXX-XXX-XXXX or XXXXXXXXXX
                </p>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Make sure you have access to this account. We'll verify your permissions in the next step.
                </AlertDescription>
              </Alert>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setCurrentStep('oauth')} className="flex-1">
                Back
              </Button>
              <Button onClick={handleAccountSetup} className="flex-1">
                Continue
              </Button>
            </div>
          </div>
        );

      case 'config':
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold">Configure Integration</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Customize how we sync and track your Google Ads data.
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto Sync</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically sync data at regular intervals
                  </p>
                </div>
                <Switch
                  checked={config.autoSync}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, autoSync: checked }))
                  }
                />
              </div>

              <Separator />

              <div className="space-y-2">
                <Label>Sync Frequency</Label>
                <Select
                  value={config.syncFrequency}
                  onValueChange={(value: 'realtime' | 'hourly' | 'daily') =>
                    setConfig((prev) => ({ ...prev, syncFrequency: value }))
                  }
                  disabled={!config.autoSync}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="realtime">Real-time</SelectItem>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Track Conversions</Label>
                  <p className="text-sm text-muted-foreground">
                    Monitor conversion actions and values
                  </p>
                </div>
                <Switch
                  checked={config.trackConversions}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, trackConversions: checked }))
                  }
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Link to Google Search Console</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable PPC vs Organic comparison
                  </p>
                </div>
                <Switch
                  checked={config.linkToGSC}
                  onCheckedChange={(checked) =>
                    setConfig((prev) => ({ ...prev, linkToGSC: checked }))
                  }
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setCurrentStep('account')} className="flex-1">
                Back
              </Button>
              <Button onClick={handleConfigSubmit} className="flex-1">
                Connect Account
              </Button>
            </div>
          </div>
        );

      case 'test':
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
                  <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold">Testing Connection</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  We're verifying your Google Ads account and permissions...
                </p>
              </div>
            </div>
          </div>
        );

      case 'complete':
        return (
          <div className="space-y-6">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <Check className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold">Connection Successful!</h3>
                <p className="text-sm text-muted-foreground mt-2">
                  Your Google Ads account has been connected successfully.
                  We'll start syncing your data shortly.
                </p>
              </div>
            </div>

            {testResult && (
              <Alert>
                <Check className="h-4 w-4 text-green-600" />
                <AlertDescription>{testResult.message}</AlertDescription>
              </Alert>
            )}

            <div className="bg-muted p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Customer ID:</span>
                <span className="font-mono">{config.customerId}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Sync Frequency:</span>
                <Badge variant="outline">{config.syncFrequency}</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Conversion Tracking:</span>
                <Badge variant={config.trackConversions ? 'default' : 'secondary'}>
                  {config.trackConversions ? 'Enabled' : 'Disabled'}
                </Badge>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>Google Ads Integration</CardTitle>
        <CardDescription>
          Connect your Google Ads account to track campaigns, keywords, and PPC performance.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && (
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {renderStepContent()}

        {currentStep !== 'test' && currentStep !== 'complete' && (
          <div className="mt-6 pt-6 border-t">
            <Button variant="ghost" onClick={onCancel} className="w-full">
              Cancel Setup
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
