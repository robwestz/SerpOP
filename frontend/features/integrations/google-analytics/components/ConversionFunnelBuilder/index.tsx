/**
 * Conversion Funnel Builder Component
 *
 * Interactive funnel builder and analyzer for tracking conversion flows:
 * - Visual funnel step builder
 * - Conversion rate display at each step
 * - Drop-off analysis and identification
 * - A/B test comparison
 * - Goal tracking and optimization
 * - Funnel templates and presets
 */

'use client';

import React, { useState, useEffect } from 'react';
import { FeatureErrorBoundary } from '@/components/FeatureErrorBoundary';
import { useGA4Funnels } from '../../hooks/use-ga4-funnels';
import type {
  ConversionFunnelBuilderProps,
  GA4Funnel,
  GA4FunnelStep,
  GA4FunnelCondition,
  GA4FunnelStepData,
} from '../../types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import {
  Plus,
  Trash2,
  Save,
  Play,
  TrendingDown,
  ArrowDown,
  ChevronRight,
  AlertCircle,
  CheckCircle2,
  Edit,
  Copy,
  Download,
  BarChart3,
  Users,
  Target,
  Clock,
  DollarSign,
  Zap,
} from 'lucide-react';

interface FunnelStepCardProps {
  step: GA4FunnelStep;
  stepData?: GA4FunnelStepData;
  stepNumber: number;
  totalSteps: number;
  isEditing: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onUpdate: (updates: Partial<GA4FunnelStep>) => void;
}

function FunnelStepCard({
  step,
  stepData,
  stepNumber,
  totalSteps,
  isEditing,
  onEdit,
  onDelete,
  onUpdate,
}: FunnelStepCardProps) {
  return (
    <div className="relative">
      <Card className={`${isEditing ? 'ring-2 ring-primary' : ''}`}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                {stepNumber}
              </div>
              <div>
                <CardTitle className="text-lg">{step.name}</CardTitle>
                <CardDescription className="text-sm">
                  {step.type === 'page_view' ? 'Page View' : 'Event'}:{' '}
                  {step.condition.value}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {step.isRequired && (
                <Badge variant="default">Required</Badge>
              )}
              {!isEditing && (
                <>
                  <Button variant="ghost" size="sm" onClick={onEdit}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  {totalSteps > 1 && (
                    <Button variant="ghost" size="sm" onClick={onDelete}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </CardHeader>

        {isEditing ? (
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Step Name</Label>
              <Input
                value={step.name}
                onChange={(e) => onUpdate({ name: e.target.value })}
                placeholder="e.g., Product Page View"
              />
            </div>

            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={step.type}
                onValueChange={(value: any) => onUpdate({ type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="page_view">Page View</SelectItem>
                  <SelectItem value="event">Event</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Condition</Label>
              <div className="flex gap-2">
                <Select
                  value={step.condition.operator}
                  onValueChange={(value: any) =>
                    onUpdate({
                      condition: { ...step.condition, operator: value },
                    })
                  }
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="equals">Equals</SelectItem>
                    <SelectItem value="contains">Contains</SelectItem>
                    <SelectItem value="startsWith">Starts With</SelectItem>
                    <SelectItem value="endsWith">Ends With</SelectItem>
                    <SelectItem value="matchesRegex">Regex</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  value={step.condition.value}
                  onChange={(e) =>
                    onUpdate({
                      condition: { ...step.condition, value: e.target.value },
                    })
                  }
                  placeholder="e.g., /product/"
                  className="flex-1"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor={`required-${step.id}`}>Required Step</Label>
              <Switch
                id={`required-${step.id}`}
                checked={step.isRequired}
                onCheckedChange={(checked) => onUpdate({ isRequired: checked })}
              />
            </div>
          </CardContent>
        ) : (
          stepData && (
            <CardContent>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-sm text-muted-foreground">Entries</p>
                  <p className="text-2xl font-bold">{stepData.entriesCount.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Completions</p>
                  <p className="text-2xl font-bold text-green-600">
                    {stepData.completionsCount.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Conversion Rate</span>
                  <span className="font-medium">{(stepData.conversionRate * 100).toFixed(2)}%</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Drop-offs</span>
                  <span className="font-medium text-red-600">
                    {stepData.dropoffsCount.toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Avg. Time</span>
                  <span className="font-medium">
                    {Math.floor(stepData.averageTimeOnStep / 60)}m{' '}
                    {Math.floor(stepData.averageTimeOnStep % 60)}s
                  </span>
                </div>
                {stepData.revenue && stepData.revenue > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Revenue</span>
                    <span className="font-medium">
                      ${stepData.revenue.toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Conversion Rate Bar */}
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Progress to Next Step</span>
                  <span className="font-medium">
                    {(stepData.stepConversionRate * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 to-blue-500 transition-all"
                    style={{ width: `${stepData.stepConversionRate * 100}%` }}
                  />
                </div>
              </div>
            </CardContent>
          )
        )}
      </Card>

      {/* Arrow between steps */}
      {stepNumber < totalSteps && (
        <div className="flex items-center justify-center my-2">
          <div className="flex flex-col items-center gap-1">
            <ArrowDown className="w-6 h-6 text-muted-foreground" />
            {stepData && stepData.stepConversionRate < 0.5 && (
              <Badge variant="destructive" className="text-xs">
                <TrendingDown className="w-3 h-3 mr-1" />
                High Drop-off
              </Badge>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ConversionFunnelBuilderContent({
  connectionId,
  funnel: initialFunnel,
  onSave,
  onCancel,
  mode = 'create',
}: ConversionFunnelBuilderProps) {
  const { toast } = useToast();
  const { funnels, activeFunnel, createFunnel, updateFunnel, deleteFunnel, refreshFunnelData } =
    useGA4Funnels(connectionId);

  const [funnelName, setFunnelName] = useState(initialFunnel?.name || '');
  const [funnelDescription, setFunnelDescription] = useState(initialFunnel?.description || '');
  const [isOpenFunnel, setIsOpenFunnel] = useState(initialFunnel?.isOpen || false);
  const [steps, setSteps] = useState<GA4FunnelStep[]>(
    initialFunnel?.steps || [
      {
        id: '1',
        name: 'Step 1',
        order: 1,
        type: 'page_view',
        condition: {
          type: 'page_path',
          operator: 'contains',
          value: '',
        },
        isRequired: true,
      },
    ]
  );
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<'builder' | 'analysis' | 'comparison'>('builder');

  const addStep = () => {
    const newStep: GA4FunnelStep = {
      id: `${steps.length + 1}`,
      name: `Step ${steps.length + 1}`,
      order: steps.length + 1,
      type: 'page_view',
      condition: {
        type: 'page_path',
        operator: 'contains',
        value: '',
      },
      isRequired: !isOpenFunnel,
    };
    setSteps([...steps, newStep]);
    setEditingStepId(newStep.id);
  };

  const deleteStep = (stepId: string) => {
    if (steps.length <= 1) {
      toast({
        title: 'Cannot Delete',
        description: 'A funnel must have at least one step',
        variant: 'destructive',
      });
      return;
    }
    setSteps(steps.filter((s) => s.id !== stepId));
  };

  const updateStep = (stepId: string, updates: Partial<GA4FunnelStep>) => {
    setSteps(steps.map((s) => (s.id === stepId ? { ...s, ...updates } : s)));
  };

  const handleSave = async () => {
    if (!funnelName.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a funnel name',
        variant: 'destructive',
      });
      return;
    }

    if (steps.some((s) => !s.condition.value.trim())) {
      toast({
        title: 'Validation Error',
        description: 'All steps must have a condition value',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      const funnelData: Omit<GA4Funnel, 'id' | 'createdAt' | 'updatedAt' | 'data'> = {
        name: funnelName,
        description: funnelDescription,
        propertyId: connectionId,
        steps: steps.map((step, index) => ({ ...step, order: index + 1 })),
        isOpen: isOpenFunnel,
        dateRange: { startDate: '7daysAgo', endDate: 'today' },
      };

      if (mode === 'create') {
        const created = await createFunnel(funnelData);
        toast({
          title: 'Funnel Created',
          description: `"${created.name}" has been created successfully`,
        });
        onSave?.(created);
      } else if (mode === 'edit' && initialFunnel) {
        const updated = await updateFunnel(initialFunnel.id, funnelData);
        toast({
          title: 'Funnel Updated',
          description: 'Your changes have been saved',
        });
        onSave?.(updated);
      }
    } catch (error) {
      toast({
        title: 'Save Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const funnelData = initialFunnel?.data || activeFunnel?.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            {mode === 'create' ? 'Create' : mode === 'edit' ? 'Edit' : 'View'} Conversion Funnel
          </h2>
          <p className="text-muted-foreground">
            Build and analyze conversion funnels to optimize user flows
          </p>
        </div>
        <div className="flex items-center gap-2">
          {onCancel && (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          )}
          {mode !== 'view' && (
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Clock className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Save Funnel
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(value: any) => setActiveTab(value)}>
        <TabsList>
          <TabsTrigger value="builder">Builder</TabsTrigger>
          <TabsTrigger value="analysis" disabled={!funnelData}>
            Analysis
          </TabsTrigger>
          <TabsTrigger value="comparison" disabled={!funnelData}>
            Comparison
          </TabsTrigger>
        </TabsList>

        {/* Builder Tab */}
        <TabsContent value="builder" className="space-y-6">
          {/* Funnel Configuration */}
          <Card>
            <CardHeader>
              <CardTitle>Funnel Configuration</CardTitle>
              <CardDescription>Define your funnel's basic settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="funnel-name">Funnel Name</Label>
                  <Input
                    id="funnel-name"
                    value={funnelName}
                    onChange={(e) => setFunnelName(e.target.value)}
                    placeholder="e.g., Checkout Flow"
                    disabled={mode === 'view'}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="funnel-type">Funnel Type</Label>
                  <Select
                    value={isOpenFunnel ? 'open' : 'closed'}
                    onValueChange={(value) => setIsOpenFunnel(value === 'open')}
                    disabled={mode === 'view'}
                  >
                    <SelectTrigger id="funnel-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="closed">Closed (Sequential)</SelectItem>
                      <SelectItem value="open">Open (Non-sequential)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="funnel-description">Description (Optional)</Label>
                <Input
                  id="funnel-description"
                  value={funnelDescription}
                  onChange={(e) => setFunnelDescription(e.target.value)}
                  placeholder="Describe the purpose of this funnel"
                  disabled={mode === 'view'}
                />
              </div>
            </CardContent>
          </Card>

          {/* Funnel Steps */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Funnel Steps</CardTitle>
                  <CardDescription>
                    Define the steps users take in your conversion funnel
                  </CardDescription>
                </div>
                {mode !== 'view' && (
                  <Button onClick={addStep} variant="outline">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Step
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-0">
                {steps.map((step, index) => (
                  <FunnelStepCard
                    key={step.id}
                    step={step}
                    stepData={funnelData?.steps.find((s) => s.stepNumber === index + 1)}
                    stepNumber={index + 1}
                    totalSteps={steps.length}
                    isEditing={editingStepId === step.id}
                    onEdit={() => setEditingStepId(step.id)}
                    onDelete={() => deleteStep(step.id)}
                    onUpdate={(updates) => updateStep(step.id, updates)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Analysis Tab */}
        <TabsContent value="analysis" className="space-y-6">
          {funnelData && (
            <>
              {/* Overall Metrics */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Entries</p>
                        <p className="text-2xl font-bold mt-1">
                          {funnelData.totalEntries.toLocaleString()}
                        </p>
                      </div>
                      <Users className="w-8 h-8 text-primary opacity-20" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Completions</p>
                        <p className="text-2xl font-bold mt-1 text-green-600">
                          {funnelData.totalCompletions.toLocaleString()}
                        </p>
                      </div>
                      <CheckCircle2 className="w-8 h-8 text-green-500 opacity-20" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Conversion Rate</p>
                        <p className="text-2xl font-bold mt-1">
                          {(funnelData.overallConversionRate * 100).toFixed(2)}%
                        </p>
                      </div>
                      <Target className="w-8 h-8 text-primary opacity-20" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Avg. Time</p>
                        <p className="text-2xl font-bold mt-1">
                          {Math.floor(funnelData.averageTimeToConvert / 60)}m
                        </p>
                      </div>
                      <Clock className="w-8 h-8 text-primary opacity-20" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Drop-off Analysis */}
              <Card>
                <CardHeader>
                  <CardTitle>Drop-off Analysis</CardTitle>
                  <CardDescription>
                    Identify where users are leaving your funnel
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <h4 className="font-medium text-red-900">
                            Highest Drop-off: {funnelData.dropoffAnalysis.highestDropoffStep}
                          </h4>
                          <p className="text-sm text-red-700 mt-1">
                            {(funnelData.dropoffAnalysis.dropoffRate * 100).toFixed(1)}% of users drop off at this step
                          </p>
                        </div>
                      </div>
                    </div>

                    {funnelData.dropoffAnalysis.recoveryOpportunities && (
                      <div>
                        <h4 className="font-medium mb-3">Recovery Opportunities</h4>
                        <div className="space-y-2">
                          {funnelData.dropoffAnalysis.recoveryOpportunities.map((opp, index) => (
                            <div key={index} className="p-3 border rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-medium">{opp.segment}</span>
                                <Badge variant="outline">
                                  +{opp.potentialRecovery} potential conversions
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{opp.recommendation}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Comparison Tab */}
        <TabsContent value="comparison" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Funnel Comparison</CardTitle>
              <CardDescription>
                Compare performance across segments or time periods
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <BarChart3 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>Comparison features coming soon</p>
                <p className="text-sm">
                  Compare this funnel across different segments, devices, or time periods
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Export wrapped with error boundary
export function ConversionFunnelBuilder(props: ConversionFunnelBuilderProps) {
  return (
    <FeatureErrorBoundary featureName="Conversion Funnel Builder">
      <ConversionFunnelBuilderContent {...props} />
    </FeatureErrorBoundary>
  );
}
