/**
 * AlertConfigurator Component
 * 4-step wizard for creating and configuring alert rules
 */

'use client'

import React, { useState } from 'react'
import {
  Bell,
  ChevronRight,
  ChevronLeft,
  Check,
  Mail,
  MessageSquare,
  Webhook,
  Smartphone,
  TestTube,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Activity,
  Link2,
  Search,
  DollarSign,
  Shield,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { cn } from '@/lib/utils'
import { useCreateAlertRule, useTestAlertRule, useAlertRuleTemplates } from '../../hooks/use-alert-rules'
import {
  AlertType,
  AlertCategory,
  AlertSeverity,
  ComparisonOperator,
  MetricType,
  TimeWindow,
  CheckFrequency,
  NotificationChannel,
  AlertConditionGroup,
  AlertCondition,
  CreateAlertRuleRequest,
  EmailNotificationConfig,
  SMSNotificationConfig,
  SlackNotificationConfig,
  WebhookNotificationConfig,
  EscalationLevel,
} from '../../types'

// ============================================================================
// Alert Type Categories Configuration
// ============================================================================

const ALERT_TYPE_CATEGORIES = [
  {
    category: AlertCategory.RANKING,
    icon: TrendingUp,
    color: 'text-blue-600',
    types: [
      { type: AlertType.RANKING_DROP, label: 'Ranking Drop', description: 'Alert when ranking position drops' },
      { type: AlertType.RANKING_RISE, label: 'Ranking Rise', description: 'Alert when ranking position improves' },
      { type: AlertType.RANKING_VOLATILITY, label: 'Ranking Volatility', description: 'Alert on high ranking fluctuations' },
      { type: AlertType.RANKING_OUT_OF_TOP_10, label: 'Out of Top 10', description: 'Alert when dropping out of top 10' },
      { type: AlertType.RANKING_INTO_TOP_3, label: 'Into Top 3', description: 'Alert when entering top 3 positions' },
      { type: AlertType.SERP_FEATURE_LOST, label: 'SERP Feature Lost', description: 'Alert when losing SERP feature' },
      { type: AlertType.SERP_FEATURE_GAINED, label: 'SERP Feature Gained', description: 'Alert when gaining SERP feature' },
    ],
  },
  {
    category: AlertCategory.TRAFFIC,
    icon: Activity,
    color: 'text-green-600',
    types: [
      { type: AlertType.TRAFFIC_DROP, label: 'Traffic Drop', description: 'Alert on significant traffic decrease' },
      { type: AlertType.TRAFFIC_SPIKE, label: 'Traffic Spike', description: 'Alert on unusual traffic increase' },
      { type: AlertType.TRAFFIC_ANOMALY, label: 'Traffic Anomaly', description: 'Detect unusual traffic patterns' },
      { type: AlertType.ORGANIC_TRAFFIC_DROP, label: 'Organic Traffic Drop', description: 'Alert on organic traffic decline' },
      { type: AlertType.BOUNCE_RATE_INCREASE, label: 'Bounce Rate Increase', description: 'Alert on high bounce rate' },
      { type: AlertType.CONVERSION_RATE_DROP, label: 'Conversion Rate Drop', description: 'Alert on conversion decline' },
    ],
  },
  {
    category: AlertCategory.KEYWORDS,
    icon: Search,
    color: 'text-purple-600',
    types: [
      { type: AlertType.KEYWORD_POSITION_CHANGE, label: 'Position Change', description: 'Alert on keyword position changes' },
      { type: AlertType.KEYWORD_VOLUME_CHANGE, label: 'Volume Change', description: 'Alert on search volume changes' },
      { type: AlertType.NEW_KEYWORD_OPPORTUNITY, label: 'New Opportunity', description: 'Alert on new keyword opportunities' },
      { type: AlertType.KEYWORD_CANNIBALIZATION, label: 'Cannibalization', description: 'Detect keyword cannibalization' },
      { type: AlertType.KEYWORD_LOST, label: 'Keyword Lost', description: 'Alert when losing keyword rankings' },
    ],
  },
  {
    category: AlertCategory.BACKLINKS,
    icon: Link2,
    color: 'text-orange-600',
    types: [
      { type: AlertType.BACKLINK_GAINED, label: 'Backlink Gained', description: 'Alert on new backlinks' },
      { type: AlertType.BACKLINK_LOST, label: 'Backlink Lost', description: 'Alert when losing backlinks' },
      { type: AlertType.TOXIC_BACKLINK_DETECTED, label: 'Toxic Backlink', description: 'Alert on toxic backlinks' },
      { type: AlertType.HIGH_AUTHORITY_BACKLINK, label: 'High Authority Link', description: 'Alert on high DA backlinks' },
      { type: AlertType.BACKLINK_PROFILE_CHANGE, label: 'Profile Change', description: 'Alert on backlink profile changes' },
    ],
  },
  {
    category: AlertCategory.TECHNICAL_SEO,
    icon: AlertTriangle,
    color: 'text-red-600',
    types: [
      { type: AlertType.CRAWL_ERROR_INCREASE, label: 'Crawl Errors', description: 'Alert on crawl error increase' },
      { type: AlertType.INDEXATION_ISSUE, label: 'Indexation Issue', description: 'Alert on indexation problems' },
      { type: AlertType.CORE_WEB_VITALS_FAIL, label: 'Core Web Vitals', description: 'Alert on CWV failures' },
      { type: AlertType.PAGE_SPEED_DROP, label: 'Page Speed Drop', description: 'Alert on page speed decline' },
      { type: AlertType.BROKEN_LINKS_DETECTED, label: 'Broken Links', description: 'Alert on broken links' },
      { type: AlertType.DUPLICATE_CONTENT, label: 'Duplicate Content', description: 'Detect duplicate content' },
    ],
  },
  {
    category: AlertCategory.COMPETITORS,
    icon: TrendingDown,
    color: 'text-yellow-600',
    types: [
      { type: AlertType.COMPETITOR_RANKING_CHANGE, label: 'Competitor Ranking', description: 'Alert on competitor movements' },
      { type: AlertType.COMPETITOR_BACKLINK_GAIN, label: 'Competitor Backlinks', description: 'Alert on competitor backlinks' },
      { type: AlertType.COMPETITOR_CONTENT_PUBLISHED, label: 'New Content', description: 'Alert on competitor content' },
      { type: AlertType.COMPETITOR_KEYWORD_GAP, label: 'Keyword Gap', description: 'Identify keyword gaps' },
    ],
  },
  {
    category: AlertCategory.BUDGET,
    icon: DollarSign,
    color: 'text-pink-600',
    types: [
      { type: AlertType.BUDGET_THRESHOLD_EXCEEDED, label: 'Budget Exceeded', description: 'Alert on budget overage' },
      { type: AlertType.USAGE_LIMIT_APPROACHING, label: 'Usage Limit', description: 'Alert when approaching limits' },
      { type: AlertType.CREDIT_BALANCE_LOW, label: 'Low Credits', description: 'Alert on low credit balance' },
    ],
  },
  {
    category: AlertCategory.DOMAIN,
    icon: Shield,
    color: 'text-indigo-600',
    types: [
      { type: AlertType.DOMAIN_EXPIRING, label: 'Domain Expiring', description: 'Alert on domain expiration' },
      { type: AlertType.SSL_CERTIFICATE_EXPIRING, label: 'SSL Expiring', description: 'Alert on SSL expiration' },
      { type: AlertType.SECURITY_ISSUE_DETECTED, label: 'Security Issue', description: 'Alert on security problems' },
    ],
  },
]

// ============================================================================
// Alert Configurator Steps
// ============================================================================

const WIZARD_STEPS = [
  { id: 1, title: 'Select Type', description: 'Choose alert type' },
  { id: 2, title: 'Configure Conditions', description: 'Set thresholds' },
  { id: 3, title: 'Notification Channels', description: 'Choose channels' },
  { id: 4, title: 'Escalation & Review', description: 'Final settings' },
]

// ============================================================================
// AlertConfigurator Component
// ============================================================================

interface AlertConfiguratorProps {
  onComplete?: (rule: any) => void
  onCancel?: () => void
  defaultValues?: Partial<CreateAlertRuleRequest>
}

export const AlertConfigurator: React.FC<AlertConfiguratorProps> = ({
  onComplete,
  onCancel,
  defaultValues,
}) => {
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<Partial<CreateAlertRuleRequest>>({
    name: '',
    description: '',
    type: undefined,
    category: undefined,
    severity: AlertSeverity.MEDIUM,
    frequency: CheckFrequency.EVERY_HOUR,
    notificationChannels: [NotificationChannel.EMAIL, NotificationChannel.IN_APP],
    ...defaultValues,
  })

  const [conditions, setConditions] = useState<AlertCondition[]>([
    {
      id: '1',
      metricType: MetricType.RANKING_POSITION,
      metric: 'position',
      operator: ComparisonOperator.GREATER_THAN,
      threshold: 10,
      timeWindow: TimeWindow.LAST_24_HOURS,
    },
  ])

  const [emailConfig, setEmailConfig] = useState<EmailNotificationConfig>({
    enabled: true,
    recipients: [],
    subject: 'SEO Alert: {{alert_name}}',
    template: 'default',
    includeCharts: true,
    includeRecommendations: true,
  })

  const [slackConfig, setSlackConfig] = useState<SlackNotificationConfig>({
    enabled: false,
    webhookUrl: '',
    channel: '#alerts',
    username: 'SEO Alert Bot',
  })

  const [escalationLevels, setEscalationLevels] = useState<EscalationLevel[]>([])

  const createMutation = useCreateAlertRule()
  const testMutation = useTestAlertRule()
  const { data: templates } = useAlertRuleTemplates()

  // Step 1: Select Alert Type
  const renderTypeSelection = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Choose Alert Type</h3>
        <p className="text-sm text-muted-foreground">
          Select the type of alert you want to create from 40+ available options
        </p>
      </div>

      <Tabs defaultValue={AlertCategory.RANKING} className="w-full">
        <ScrollArea className="w-full">
          <TabsList className="w-full justify-start">
            {ALERT_TYPE_CATEGORIES.map((cat) => {
              const IconComponent = cat.icon
              return (
                <TabsTrigger key={cat.category} value={cat.category} className="gap-2">
                  <IconComponent className={cn('w-4 h-4', cat.color)} />
                  {cat.category.replace('_', ' ')}
                </TabsTrigger>
              )
            })}
          </TabsList>
        </ScrollArea>

        {ALERT_TYPE_CATEGORIES.map((cat) => (
          <TabsContent key={cat.category} value={cat.category} className="mt-6">
            <div className="grid gap-4 md:grid-cols-2">
              {cat.types.map((alertType) => (
                <Card
                  key={alertType.type}
                  className={cn(
                    'cursor-pointer transition-all hover:shadow-md',
                    formData.type === alertType.type && 'ring-2 ring-primary'
                  )}
                  onClick={() =>
                    setFormData({
                      ...formData,
                      type: alertType.type,
                      category: cat.category,
                      name: alertType.label,
                    })
                  }
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <CardTitle className="text-base">{alertType.label}</CardTitle>
                      {formData.type === alertType.type && (
                        <Badge variant="default">
                          <Check className="w-3 h-3 mr-1" />
                          Selected
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-sm">
                      {alertType.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>

      {/* Popular Templates */}
      {templates && templates.filter((t) => t.popular).length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Badge variant="secondary">Popular</Badge>
            <span className="text-sm text-muted-foreground">Quick start templates</span>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {templates
              .filter((t) => t.popular)
              .slice(0, 3)
              .map((template) => (
                <Card
                  key={template.id}
                  className="cursor-pointer hover:shadow-md transition-all"
                  onClick={() => {
                    setFormData({
                      ...formData,
                      type: template.type,
                      category: template.category,
                      name: template.name,
                      severity: template.severity,
                    })
                  }}
                >
                  <CardHeader>
                    <CardTitle className="text-sm">{template.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {template.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              ))}
          </div>
        </div>
      )}
    </div>
  )

  // Step 2: Configure Conditions
  const renderConditionConfiguration = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Configure Alert Conditions</h3>
        <p className="text-sm text-muted-foreground">
          Set the thresholds and conditions that will trigger this alert
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Alert Name</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Rankings dropped below position 10"
            />
          </div>

          <div className="space-y-2">
            <Label>Severity</Label>
            <Select
              value={formData.severity}
              onValueChange={(value) =>
                setFormData({ ...formData, severity: value as AlertSeverity })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AlertSeverity.LOW}>Low</SelectItem>
                <SelectItem value={AlertSeverity.MEDIUM}>Medium</SelectItem>
                <SelectItem value={AlertSeverity.HIGH}>High</SelectItem>
                <SelectItem value={AlertSeverity.CRITICAL}>Critical</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Description (Optional)</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Add a detailed description of this alert..."
            rows={3}
          />
        </div>

        <Separator />

        {/* Conditions */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Conditions</Label>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setConditions([
                  ...conditions,
                  {
                    id: String(conditions.length + 1),
                    metricType: MetricType.RANKING_POSITION,
                    metric: 'position',
                    operator: ComparisonOperator.GREATER_THAN,
                    threshold: 0,
                    timeWindow: TimeWindow.LAST_24_HOURS,
                  },
                ])
              }
            >
              Add Condition
            </Button>
          </div>

          {conditions.map((condition, index) => (
            <Card key={condition.id}>
              <CardContent className="pt-6">
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="space-y-2">
                    <Label>Metric</Label>
                    <Select value={condition.metric}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="position">Position</SelectItem>
                        <SelectItem value="traffic">Traffic</SelectItem>
                        <SelectItem value="clicks">Clicks</SelectItem>
                        <SelectItem value="impressions">Impressions</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Operator</Label>
                    <Select value={condition.operator}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={ComparisonOperator.GREATER_THAN}>
                          Greater than
                        </SelectItem>
                        <SelectItem value={ComparisonOperator.LESS_THAN}>
                          Less than
                        </SelectItem>
                        <SelectItem value={ComparisonOperator.EQUAL_TO}>
                          Equal to
                        </SelectItem>
                        <SelectItem value={ComparisonOperator.BETWEEN}>
                          Between
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Threshold</Label>
                    <Input
                      type="number"
                      value={condition.threshold}
                      onChange={(e) => {
                        const newConditions = [...conditions]
                        newConditions[index].threshold = Number(e.target.value)
                        setConditions(newConditions)
                      }}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Time Window</Label>
                    <Select value={condition.timeWindow}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={TimeWindow.LAST_HOUR}>Last Hour</SelectItem>
                        <SelectItem value={TimeWindow.LAST_24_HOURS}>
                          Last 24 Hours
                        </SelectItem>
                        <SelectItem value={TimeWindow.LAST_7_DAYS}>
                          Last 7 Days
                        </SelectItem>
                        <SelectItem value={TimeWindow.LAST_30_DAYS}>
                          Last 30 Days
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="space-y-2">
          <Label>Check Frequency</Label>
          <Select
            value={formData.frequency}
            onValueChange={(value) =>
              setFormData({ ...formData, frequency: value as CheckFrequency })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CheckFrequency.EVERY_5_MINUTES}>
                Every 5 Minutes
              </SelectItem>
              <SelectItem value={CheckFrequency.EVERY_15_MINUTES}>
                Every 15 Minutes
              </SelectItem>
              <SelectItem value={CheckFrequency.EVERY_HOUR}>Every Hour</SelectItem>
              <SelectItem value={CheckFrequency.EVERY_6_HOURS}>
                Every 6 Hours
              </SelectItem>
              <SelectItem value={CheckFrequency.DAILY}>Daily</SelectItem>
              <SelectItem value={CheckFrequency.WEEKLY}>Weekly</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )

  // Step 3: Notification Channels
  const renderNotificationChannels = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Notification Channels</h3>
        <p className="text-sm text-muted-foreground">
          Choose how you want to be notified when this alert triggers
        </p>
      </div>

      <div className="grid gap-4">
        {/* Email */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-blue-600" />
                <div>
                  <CardTitle className="text-base">Email</CardTitle>
                  <CardDescription className="text-sm">
                    Receive alerts via email
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={formData.notificationChannels?.includes(
                  NotificationChannel.EMAIL
                )}
                onCheckedChange={(checked) => {
                  const channels = formData.notificationChannels || []
                  setFormData({
                    ...formData,
                    notificationChannels: checked
                      ? [...channels, NotificationChannel.EMAIL]
                      : channels.filter((c) => c !== NotificationChannel.EMAIL),
                  })
                  setEmailConfig({ ...emailConfig, enabled: checked })
                }}
              />
            </div>
          </CardHeader>
          {formData.notificationChannels?.includes(NotificationChannel.EMAIL) && (
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Recipients</Label>
                <Input
                  placeholder="email@example.com (comma separated)"
                  value={emailConfig.recipients.join(', ')}
                  onChange={(e) =>
                    setEmailConfig({
                      ...emailConfig,
                      recipients: e.target.value.split(',').map((s) => s.trim()),
                    })
                  }
                />
              </div>
            </CardContent>
          )}
        </Card>

        {/* Slack */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MessageSquare className="w-5 h-5 text-purple-600" />
                <div>
                  <CardTitle className="text-base">Slack</CardTitle>
                  <CardDescription className="text-sm">
                    Send alerts to Slack channel
                  </CardDescription>
                </div>
              </div>
              <Switch
                checked={formData.notificationChannels?.includes(
                  NotificationChannel.SLACK
                )}
                onCheckedChange={(checked) => {
                  const channels = formData.notificationChannels || []
                  setFormData({
                    ...formData,
                    notificationChannels: checked
                      ? [...channels, NotificationChannel.SLACK]
                      : channels.filter((c) => c !== NotificationChannel.SLACK),
                  })
                  setSlackConfig({ ...slackConfig, enabled: checked })
                }}
              />
            </div>
          </CardHeader>
          {formData.notificationChannels?.includes(NotificationChannel.SLACK) && (
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Webhook URL</Label>
                <Input
                  placeholder="https://hooks.slack.com/..."
                  value={slackConfig.webhookUrl}
                  onChange={(e) =>
                    setSlackConfig({ ...slackConfig, webhookUrl: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Channel</Label>
                <Input
                  placeholder="#alerts"
                  value={slackConfig.channel}
                  onChange={(e) =>
                    setSlackConfig({ ...slackConfig, channel: e.target.value })
                  }
                />
              </div>
            </CardContent>
          )}
        </Card>

        {/* In-App Always Enabled */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-yellow-600" />
                <div>
                  <CardTitle className="text-base">In-App Notification</CardTitle>
                  <CardDescription className="text-sm">
                    Always enabled - View in notification center
                  </CardDescription>
                </div>
              </div>
              <Badge variant="secondary">Always On</Badge>
            </div>
          </CardHeader>
        </Card>
      </div>
    </div>
  )

  // Step 4: Review & Create
  const renderReviewAndCreate = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Review & Create</h3>
        <p className="text-sm text-muted-foreground">
          Review your alert configuration before creating
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{formData.name || 'Untitled Alert'}</CardTitle>
          <CardDescription>{formData.description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label className="text-sm text-muted-foreground">Type</Label>
              <p className="font-medium">{formData.type?.replace(/_/g, ' ')}</p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Severity</Label>
              <Badge
                variant={
                  formData.severity === AlertSeverity.CRITICAL
                    ? 'destructive'
                    : 'secondary'
                }
              >
                {formData.severity}
              </Badge>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Frequency</Label>
              <p className="font-medium">
                {formData.frequency?.replace(/_/g, ' ')}
              </p>
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Conditions</Label>
              <p className="font-medium">{conditions.length} condition(s)</p>
            </div>
          </div>

          <Separator />

          <div>
            <Label className="text-sm text-muted-foreground">
              Notification Channels
            </Label>
            <div className="flex gap-2 mt-2">
              {formData.notificationChannels?.map((channel) => (
                <Badge key={channel} variant="outline">
                  {channel}
                </Badge>
              ))}
            </div>
          </div>
        </CardContent>
        <CardFooter className="flex gap-2">
          <Button
            variant="outline"
            className="gap-2"
            onClick={() => {
              // Test alert
              if (formData.type) {
                testMutation.mutate({
                  ruleId: 'test',
                  channels: formData.notificationChannels,
                })
              }
            }}
            disabled={testMutation.isPending}
          >
            <TestTube className="w-4 h-4" />
            Test Alert
          </Button>
        </CardFooter>
      </Card>
    </div>
  )

  // Handle navigation
  const handleNext = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1)
    }
  }

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const handleCreate = () => {
    if (!formData.type || !formData.category) return

    const conditionGroup: AlertConditionGroup = {
      id: '1',
      operator: 'AND',
      conditions,
    }

    const payload: CreateAlertRuleRequest = {
      name: formData.name!,
      description: formData.description,
      type: formData.type,
      category: formData.category,
      severity: formData.severity!,
      conditions: conditionGroup,
      frequency: formData.frequency!,
      notificationChannels: formData.notificationChannels!,
      emailConfig,
      slackConfig,
    }

    createMutation.mutate(payload, {
      onSuccess: (data) => {
        onComplete?.(data)
      },
    })
  }

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between">
        {WIZARD_STEPS.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center font-semibold',
                  currentStep >= step.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {currentStep > step.id ? (
                  <Check className="w-5 h-5" />
                ) : (
                  step.id
                )}
              </div>
              <div className="mt-2 text-center">
                <p className="text-sm font-medium">{step.title}</p>
                <p className="text-xs text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </div>
            {index < WIZARD_STEPS.length - 1 && (
              <ChevronRight className="w-6 h-6 mx-4 text-muted-foreground" />
            )}
          </div>
        ))}
      </div>

      <Separator />

      {/* Step Content */}
      <div className="min-h-[500px]">
        {currentStep === 1 && renderTypeSelection()}
        {currentStep === 2 && renderConditionConfiguration()}
        {currentStep === 3 && renderNotificationChannels()}
        {currentStep === 4 && renderReviewAndCreate()}
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between pt-6 border-t">
        <Button
          variant="outline"
          onClick={currentStep === 1 ? onCancel : handlePrevious}
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          {currentStep === 1 ? 'Cancel' : 'Previous'}
        </Button>

        <Button
          onClick={currentStep === 4 ? handleCreate : handleNext}
          disabled={
            (currentStep === 1 && !formData.type) ||
            (currentStep === 4 && createMutation.isPending)
          }
        >
          {currentStep === 4 ? (
            createMutation.isPending ? (
              'Creating...'
            ) : (
              'Create Alert'
            )
          ) : (
            <>
              Next
              <ChevronRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

export default AlertConfigurator
