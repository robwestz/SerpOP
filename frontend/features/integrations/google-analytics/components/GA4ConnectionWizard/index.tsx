/**
 * GA4 Connection Wizard Component
 *
 * Multi-step wizard for connecting Google Analytics 4 properties.
 * Handles OAuth flow, property selection, data stream configuration,
 * and connection validation.
 */

'use client';

import React, { useState, useEffect } from 'react';
import { useGA4Connection } from '../../hooks/use-ga4-connection';
import type {
  GA4ConnectionWizardProps,
  GA4Property,
  GA4DataStream,
  GA4ConnectionConfig,
} from '../../types';
import { ga4ApiService } from '../../services/ga4-api.service';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import {
  CheckCircle2,
  Circle,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  Loader2,
  ExternalLink,
  Globe,
  BarChart3,
  Settings,
} from 'lucide-react';

type WizardStep = 'oauth' | 'property' | 'datastream' | 'configure' | 'verify';

interface StepConfig {
  id: WizardStep;
  title: string;
  description: string;
  icon: React.ReactNode;
}

const WIZARD_STEPS: StepConfig[] = [
  {
    id: 'oauth',
    title: 'Authenticate',
    description: 'Connect your Google account',
    icon: <Globe className="w-5 h-5" />,
  },
  {
    id: 'property',
    title: 'Select Property',
    description: 'Choose your GA4 property',
    icon: <BarChart3 className="w-5 h-5" />,
  },
  {
    id: 'datastream',
    title: 'Data Stream',
    description: 'Select data stream',
    icon: <Settings className="w-5 h-5" />,
  },
  {
    id: 'configure',
    title: 'Configure',
    description: 'Setup sync preferences',
    icon: <Settings className="w-5 h-5" />,
  },
  {
    id: 'verify',
    title: 'Verify',
    description: 'Test connection',
    icon: <CheckCircle2 className="w-5 h-5" />,
  },
];

export function GA4ConnectionWizard({
  onComplete,
  onCancel,
  existingConnections = [],
}: GA4ConnectionWizardProps) {
  const { toast } = useToast();
  const { properties, connect } = useGA4Connection();

  const [currentStep, setCurrentStep] = useState<WizardStep>('oauth');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<GA4Property | null>(null);
  const [dataStreams, setDataStreams] = useState<GA4DataStream[]>([]);
  const [selectedDataStream, setSelectedDataStream] = useState<GA4DataStream | null>(null);
  const [isLoadingStreams, setIsLoadingStreams] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [config, setConfig] = useState<GA4ConnectionConfig>({
    propertyId: '',
    autoSync: true,
    syncFrequency: 'daily',
    enableRealtimeData: true,
    enableEnhancedMeasurement: true,
  });

  // Handle OAuth callback
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const state = urlParams.get('state');

    if (code && state) {
      handleOAuthCallback(code, state);
    }
  }, []);

  const handleOAuthCallback = async (code: string, state: string) => {
    try {
      setIsAuthenticating(true);
      await ga4ApiService.completeOAuthFlow(code, state);
      setIsAuthenticated(true);
      setCurrentStep('property');
      toast({
        title: 'Authentication Successful',
        description: 'You can now select your GA4 property',
      });
    } catch (error) {
      toast({
        title: 'Authentication Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleStartOAuth = async () => {
    try {
      setIsAuthenticating(true);
      const { authUrl } = await ga4ApiService.initiateOAuthFlow(window.location.origin);
      window.location.href = authUrl;
    } catch (error) {
      toast({
        title: 'OAuth Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
      setIsAuthenticating(false);
    }
  };

  const handlePropertySelect = async (property: GA4Property) => {
    setSelectedProperty(property);
    setIsLoadingStreams(true);

    try {
      const streams = await ga4ApiService.getDataStreams(property.id);
      setDataStreams(streams);

      // Auto-select if only one stream
      if (streams.length === 1) {
        setSelectedDataStream(streams[0]);
      }
    } catch (error) {
      toast({
        title: 'Failed to Load Data Streams',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingStreams(false);
    }
  };

  const handleVerifyAndConnect = async () => {
    if (!selectedProperty || !selectedDataStream) return;

    setIsVerifying(true);

    try {
      const finalConfig: GA4ConnectionConfig = {
        ...config,
        propertyId: selectedProperty.id,
        dataStreamId: selectedDataStream.id,
      };

      const connection = await connect(finalConfig);

      // Test the connection
      const testResult = await ga4ApiService.testConnection(connection.id);

      if (testResult.healthy) {
        toast({
          title: 'Connection Successful',
          description: `Successfully connected to ${selectedProperty.displayName}`,
        });
        onComplete(connection);
      } else {
        throw new Error(testResult.message || 'Connection test failed');
      }
    } catch (error) {
      toast({
        title: 'Connection Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  const canProceed = (): boolean => {
    switch (currentStep) {
      case 'oauth':
        return isAuthenticated;
      case 'property':
        return selectedProperty !== null;
      case 'datastream':
        return selectedDataStream !== null;
      case 'configure':
        return true;
      case 'verify':
        return false;
      default:
        return false;
    }
  };

  const handleNext = () => {
    const currentIndex = WIZARD_STEPS.findIndex((s) => s.id === currentStep);
    if (currentIndex < WIZARD_STEPS.length - 1) {
      setCurrentStep(WIZARD_STEPS[currentIndex + 1].id);
    }
  };

  const handleBack = () => {
    const currentIndex = WIZARD_STEPS.findIndex((s) => s.id === currentStep);
    if (currentIndex > 0) {
      setCurrentStep(WIZARD_STEPS[currentIndex - 1].id);
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 'oauth':
        return (
          <div className="space-y-6">
            <div className="text-center py-8">
              <Globe className="w-16 h-16 mx-auto mb-4 text-primary" />
              <h3 className="text-xl font-semibold mb-2">Connect to Google Analytics</h3>
              <p className="text-muted-foreground mb-6">
                Authorize access to your Google Analytics 4 properties
              </p>
              <Button
                onClick={handleStartOAuth}
                disabled={isAuthenticating}
                size="lg"
                className="gap-2"
              >
                {isAuthenticating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Authenticating...
                  </>
                ) : (
                  <>
                    <ExternalLink className="w-5 h-5" />
                    Sign in with Google
                  </>
                )}
              </Button>
            </div>
            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Required Permissions:</h4>
              <ul className="space-y-1 text-sm text-muted-foreground">
                <li>• View and download your Google Analytics data</li>
                <li>• See and download your Google Analytics entity metadata</li>
                <li>• Manage Google Analytics account users</li>
              </ul>
            </div>
          </div>
        );

      case 'property':
        return (
          <div className="space-y-4">
            <div>
              <Label>Select GA4 Property</Label>
              <p className="text-sm text-muted-foreground mb-3">
                Choose the Google Analytics 4 property you want to connect
              </p>
            </div>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {properties.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No GA4 properties found</p>
                  <p className="text-sm">Make sure you have access to at least one GA4 property</p>
                </div>
              ) : (
                properties.map((property) => {
                  const isConnected = existingConnections.some(
                    (conn) => conn.propertyId === property.id
                  );

                  return (
                    <Card
                      key={property.id}
                      className={`cursor-pointer transition-all ${
                        selectedProperty?.id === property.id
                          ? 'border-primary ring-2 ring-primary/20'
                          : 'hover:border-primary/50'
                      } ${isConnected ? 'opacity-50' : ''}`}
                      onClick={() => !isConnected && handlePropertySelect(property)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-medium">{property.displayName}</h4>
                              {isConnected && <Badge variant="secondary">Connected</Badge>}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Property ID: {property.id}
                            </p>
                            <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                              <span>Currency: {property.currencyCode}</span>
                              <span>Timezone: {property.timeZone}</span>
                            </div>
                          </div>
                          {selectedProperty?.id === property.id && (
                            <CheckCircle2 className="w-5 h-5 text-primary" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </div>
        );

      case 'datastream':
        return (
          <div className="space-y-4">
            <div>
              <Label>Select Data Stream</Label>
              <p className="text-sm text-muted-foreground mb-3">
                Choose the data stream for tracking
              </p>
            </div>
            {isLoadingStreams ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : dataStreams.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No data streams found for this property</p>
              </div>
            ) : (
              <div className="space-y-2">
                {dataStreams.map((stream) => (
                  <Card
                    key={stream.id}
                    className={`cursor-pointer transition-all ${
                      selectedDataStream?.id === stream.id
                        ? 'border-primary ring-2 ring-primary/20'
                        : 'hover:border-primary/50'
                    }`}
                    onClick={() => setSelectedDataStream(stream)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-medium">{stream.name}</h4>
                            <Badge variant="outline">{stream.type.toUpperCase()}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Measurement ID: {stream.measurementId}
                          </p>
                          {stream.webStreamData && (
                            <p className="text-sm text-muted-foreground mt-1">
                              URL: {stream.webStreamData.defaultUri}
                            </p>
                          )}
                        </div>
                        {selectedDataStream?.id === stream.id && (
                          <CheckCircle2 className="w-5 h-5 text-primary" />
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        );

      case 'configure':
        return (
          <div className="space-y-6">
            <div>
              <Label>Sync Configuration</Label>
              <p className="text-sm text-muted-foreground mb-4">
                Configure how data should be synchronized
              </p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="auto-sync">Auto Sync</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically sync data at regular intervals
                  </p>
                </div>
                <Switch
                  id="auto-sync"
                  checked={config.autoSync}
                  onCheckedChange={(checked) => setConfig({ ...config, autoSync: checked })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="sync-frequency">Sync Frequency</Label>
                <Select
                  value={config.syncFrequency}
                  onValueChange={(value: any) => setConfig({ ...config, syncFrequency: value })}
                >
                  <SelectTrigger id="sync-frequency">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="realtime">Real-time</SelectItem>
                    <SelectItem value="hourly">Hourly</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="realtime-data">Enable Real-time Data</Label>
                  <p className="text-sm text-muted-foreground">
                    Access real-time analytics data
                  </p>
                </div>
                <Switch
                  id="realtime-data"
                  checked={config.enableRealtimeData}
                  onCheckedChange={(checked) =>
                    setConfig({ ...config, enableRealtimeData: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="enhanced-measurement">Enhanced Measurement</Label>
                  <p className="text-sm text-muted-foreground">
                    Track scrolls, outbound clicks, site search, and more
                  </p>
                </div>
                <Switch
                  id="enhanced-measurement"
                  checked={config.enableEnhancedMeasurement}
                  onCheckedChange={(checked) =>
                    setConfig({ ...config, enableEnhancedMeasurement: checked })
                  }
                />
              </div>
            </div>
          </div>
        );

      case 'verify':
        return (
          <div className="space-y-6">
            <div className="text-center py-4">
              <CheckCircle2 className="w-16 h-16 mx-auto mb-4 text-primary" />
              <h3 className="text-xl font-semibold mb-2">Ready to Connect</h3>
              <p className="text-muted-foreground">
                Review your configuration and complete the setup
              </p>
            </div>

            <div className="space-y-3 bg-muted/50 rounded-lg p-4">
              <div className="flex justify-between">
                <span className="text-sm font-medium">Property:</span>
                <span className="text-sm">{selectedProperty?.displayName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Data Stream:</span>
                <span className="text-sm">{selectedDataStream?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Sync Frequency:</span>
                <span className="text-sm capitalize">{config.syncFrequency}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm font-medium">Real-time Data:</span>
                <span className="text-sm">{config.enableRealtimeData ? 'Enabled' : 'Disabled'}</span>
              </div>
            </div>

            <Button
              onClick={handleVerifyAndConnect}
              disabled={isVerifying}
              className="w-full"
              size="lg"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Verifying Connection...
                </>
              ) : (
                'Complete Setup'
              )}
            </Button>
          </div>
        );

      default:
        return null;
    }
  };

  const currentStepIndex = WIZARD_STEPS.findIndex((s) => s.id === currentStep);

  return (
    <Card className="w-full max-w-3xl mx-auto">
      <CardHeader>
        <CardTitle>Connect Google Analytics 4</CardTitle>
        <CardDescription>
          Follow the steps to connect your GA4 property to the platform
        </CardDescription>
      </CardHeader>

      <CardContent>
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            {WIZARD_STEPS.map((step, index) => (
              <React.Fragment key={step.id}>
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                      index < currentStepIndex
                        ? 'bg-primary text-primary-foreground'
                        : index === currentStepIndex
                        ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {index < currentStepIndex ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      step.icon
                    )}
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium">{step.title}</p>
                    <p className="text-xs text-muted-foreground">{step.description}</p>
                  </div>
                </div>
                {index < WIZARD_STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 mx-2 transition-colors ${
                      index < currentStepIndex ? 'bg-primary' : 'bg-muted'
                    }`}
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Step Content */}
        <div className="min-h-[400px]">{renderStepContent()}</div>
      </CardContent>

      <CardFooter className="flex justify-between">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <div className="flex gap-2">
          {currentStepIndex > 0 && currentStep !== 'verify' && (
            <Button variant="outline" onClick={handleBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          )}
          {currentStep !== 'verify' && (
            <Button onClick={handleNext} disabled={!canProceed()}>
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  );
}
