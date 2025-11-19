/**
 * NotificationChannels Component
 * Manage notification channel settings and configurations
 */

'use client'

import React, { useState } from 'react'
import {
  Mail,
  MessageSquare,
  Smartphone,
  Webhook,
  Bell,
  CheckCircle2,
  XCircle,
  TestTube,
  Settings,
  Eye,
  EyeOff,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/hooks/use-toast'
import { cn } from '@/lib/utils'
import { alertService } from '../../services/alert-api.service'
import {
  NotificationChannel,
  EmailNotificationConfig,
  SMSNotificationConfig,
  SlackNotificationConfig,
  WebhookNotificationConfig,
} from '../../types'

// ============================================================================
// Email Configuration Component
// ============================================================================

interface EmailConfigProps {
  config: EmailNotificationConfig
  onChange: (config: EmailNotificationConfig) => void
  onTest: () => Promise<void>
}

const EmailConfig: React.FC<EmailConfigProps> = ({ config, onChange, onTest }) => {
  const [testing, setTesting] = useState(false)
  const { toast } = useToast()

  const handleTest = async () => {
    setTesting(true)
    try {
      await onTest()
      toast({
        title: 'Test successful',
        description: 'Test email sent successfully!',
      })
    } catch (error) {
      toast({
        title: 'Test failed',
        description: 'Failed to send test email.',
        variant: 'destructive',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Mail className="w-6 h-6 text-blue-600" />
            <div>
              <CardTitle>Email Notifications</CardTitle>
              <CardDescription>Configure email alert settings</CardDescription>
            </div>
          </div>
          <Switch
            checked={config.enabled}
            onCheckedChange={(enabled) => onChange({ ...config, enabled })}
          />
        </div>
      </CardHeader>

      {config.enabled && (
        <>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Recipients</Label>
              <Textarea
                placeholder="email1@example.com, email2@example.com"
                value={config.recipients.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...config,
                    recipients: e.target.value.split(',').map((s) => s.trim()),
                  })
                }
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                Separate multiple email addresses with commas
              </p>
            </div>

            <div className="space-y-2">
              <Label>Subject Template</Label>
              <Input
                value={config.subject}
                onChange={(e) => onChange({ ...config, subject: e.target.value })}
                placeholder="SEO Alert: {{alert_name}}"
              />
              <p className="text-xs text-muted-foreground">
                Use {'{{alert_name}}'}, {'{{severity}}'}, {'{{timestamp}}'} as placeholders
              </p>
            </div>

            <div className="space-y-2">
              <Label>Email Template</Label>
              <Select
                value={config.template}
                onValueChange={(template) => onChange({ ...config, template })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default Template</SelectItem>
                  <SelectItem value="detailed">Detailed Template</SelectItem>
                  <SelectItem value="minimal">Minimal Template</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Include Charts</Label>
                <Switch
                  checked={config.includeCharts}
                  onCheckedChange={(includeCharts) =>
                    onChange({ ...config, includeCharts })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label>Include Recommendations</Label>
                <Switch
                  checked={config.includeRecommendations}
                  onCheckedChange={(includeRecommendations) =>
                    onChange({ ...config, includeRecommendations })
                  }
                />
              </div>
            </div>
          </CardContent>

          <CardFooter>
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testing || config.recipients.length === 0}
              className="gap-2"
            >
              <TestTube className="w-4 h-4" />
              {testing ? 'Sending...' : 'Send Test Email'}
            </Button>
          </CardFooter>
        </>
      )}
    </Card>
  )
}

// ============================================================================
// SMS Configuration Component
// ============================================================================

interface SMSConfigProps {
  config: SMSNotificationConfig
  onChange: (config: SMSNotificationConfig) => void
  onTest: () => Promise<void>
}

const SMSConfig: React.FC<SMSConfigProps> = ({ config, onChange, onTest }) => {
  const [testing, setTesting] = useState(false)
  const [showCredentials, setShowCredentials] = useState(false)
  const { toast } = useToast()

  const handleTest = async () => {
    setTesting(true)
    try {
      await onTest()
      toast({
        title: 'Test successful',
        description: 'Test SMS sent successfully!',
      })
    } catch (error) {
      toast({
        title: 'Test failed',
        description: 'Failed to send test SMS.',
        variant: 'destructive',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Smartphone className="w-6 h-6 text-green-600" />
            <div>
              <CardTitle>SMS Notifications</CardTitle>
              <CardDescription>Configure SMS alert settings via Twilio</CardDescription>
            </div>
          </div>
          <Switch
            checked={config.enabled}
            onCheckedChange={(enabled) => onChange({ ...config, enabled })}
          />
        </div>
      </CardHeader>

      {config.enabled && (
        <>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Phone Numbers</Label>
              <Textarea
                placeholder="+1234567890, +0987654321"
                value={config.phoneNumbers.join(', ')}
                onChange={(e) =>
                  onChange({
                    ...config,
                    phoneNumbers: e.target.value.split(',').map((s) => s.trim()),
                  })
                }
                rows={2}
              />
              <p className="text-xs text-muted-foreground">
                Include country code (e.g., +1 for US)
              </p>
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>Provider</Label>
              <Select
                value={config.provider}
                onValueChange={(provider) =>
                  onChange({ ...config, provider: provider as 'twilio' | 'vonage' })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="twilio">Twilio</SelectItem>
                  <SelectItem value="vonage">Vonage</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {config.provider === 'twilio' && (
              <>
                <div className="space-y-2">
                  <Label>Twilio Account SID</Label>
                  <div className="relative">
                    <Input
                      type={showCredentials ? 'text' : 'password'}
                      value={config.twilioAccountSid || ''}
                      onChange={(e) =>
                        onChange({ ...config, twilioAccountSid: e.target.value })
                      }
                      placeholder="AC..."
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0"
                      onClick={() => setShowCredentials(!showCredentials)}
                    >
                      {showCredentials ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Twilio Auth Token</Label>
                  <Input
                    type={showCredentials ? 'text' : 'password'}
                    value={config.twilioAuthToken || ''}
                    onChange={(e) =>
                      onChange({ ...config, twilioAuthToken: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label>Twilio Phone Number</Label>
                  <Input
                    value={config.twilioPhoneNumber || ''}
                    onChange={(e) =>
                      onChange({ ...config, twilioPhoneNumber: e.target.value })
                    }
                    placeholder="+1234567890"
                  />
                </div>
              </>
            )}
          </CardContent>

          <CardFooter>
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testing || config.phoneNumbers.length === 0}
              className="gap-2"
            >
              <TestTube className="w-4 h-4" />
              {testing ? 'Sending...' : 'Send Test SMS'}
            </Button>
          </CardFooter>
        </>
      )}
    </Card>
  )
}

// ============================================================================
// Slack Configuration Component
// ============================================================================

interface SlackConfigProps {
  config: SlackNotificationConfig
  onChange: (config: SlackNotificationConfig) => void
  onTest: () => Promise<void>
}

const SlackConfig: React.FC<SlackConfigProps> = ({ config, onChange, onTest }) => {
  const [testing, setTesting] = useState(false)
  const { toast } = useToast()

  const handleTest = async () => {
    setTesting(true)
    try {
      await onTest()
      toast({
        title: 'Test successful',
        description: 'Test message sent to Slack!',
      })
    } catch (error) {
      toast({
        title: 'Test failed',
        description: 'Failed to send test Slack message.',
        variant: 'destructive',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageSquare className="w-6 h-6 text-purple-600" />
            <div>
              <CardTitle>Slack Notifications</CardTitle>
              <CardDescription>Send alerts to Slack channels</CardDescription>
            </div>
          </div>
          <Switch
            checked={config.enabled}
            onCheckedChange={(enabled) => onChange({ ...config, enabled })}
          />
        </div>
      </CardHeader>

      {config.enabled && (
        <>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Webhook URL</Label>
              <Input
                type="url"
                value={config.webhookUrl}
                onChange={(e) => onChange({ ...config, webhookUrl: e.target.value })}
                placeholder="https://hooks.slack.com/services/..."
              />
              <p className="text-xs text-muted-foreground">
                <a
                  href="https://api.slack.com/messaging/webhooks"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Get your Slack Webhook URL
                </a>
              </p>
            </div>

            <div className="space-y-2">
              <Label>Channel</Label>
              <Input
                value={config.channel}
                onChange={(e) => onChange({ ...config, channel: e.target.value })}
                placeholder="#alerts"
              />
            </div>

            <div className="space-y-2">
              <Label>Bot Username (Optional)</Label>
              <Input
                value={config.username || ''}
                onChange={(e) => onChange({ ...config, username: e.target.value })}
                placeholder="SEO Alert Bot"
              />
            </div>

            <div className="space-y-2">
              <Label>Icon Emoji (Optional)</Label>
              <Input
                value={config.iconEmoji || ''}
                onChange={(e) => onChange({ ...config, iconEmoji: e.target.value })}
                placeholder=":bell:"
              />
            </div>

            <div className="space-y-2">
              <Label>Mention Users (Optional)</Label>
              <Input
                value={config.mentionUsers?.join(', ') || ''}
                onChange={(e) =>
                  onChange({
                    ...config,
                    mentionUsers: e.target.value.split(',').map((s) => s.trim()),
                  })
                }
                placeholder="@username1, @username2"
              />
              <p className="text-xs text-muted-foreground">
                Users to mention for critical alerts
              </p>
            </div>
          </CardContent>

          <CardFooter>
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testing || !config.webhookUrl}
              className="gap-2"
            >
              <TestTube className="w-4 h-4" />
              {testing ? 'Sending...' : 'Send Test Message'}
            </Button>
          </CardFooter>
        </>
      )}
    </Card>
  )
}

// ============================================================================
// Webhook Configuration Component
// ============================================================================

interface WebhookConfigProps {
  config: WebhookNotificationConfig
  onChange: (config: WebhookNotificationConfig) => void
  onTest: () => Promise<void>
}

const WebhookConfig: React.FC<WebhookConfigProps> = ({ config, onChange, onTest }) => {
  const [testing, setTesting] = useState(false)
  const { toast } = useToast()

  const handleTest = async () => {
    setTesting(true)
    try {
      await onTest()
      toast({
        title: 'Test successful',
        description: 'Test webhook request sent!',
      })
    } catch (error) {
      toast({
        title: 'Test failed',
        description: 'Failed to send test webhook.',
        variant: 'destructive',
      })
    } finally {
      setTesting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Webhook className="w-6 h-6 text-orange-600" />
            <div>
              <CardTitle>Webhook Notifications</CardTitle>
              <CardDescription>Send alerts to custom endpoints</CardDescription>
            </div>
          </div>
          <Switch
            checked={config.enabled}
            onCheckedChange={(enabled) => onChange({ ...config, enabled })}
          />
        </div>
      </CardHeader>

      {config.enabled && (
        <>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Webhook URL</Label>
              <Input
                type="url"
                value={config.url}
                onChange={(e) => onChange({ ...config, url: e.target.value })}
                placeholder="https://api.example.com/webhooks/alerts"
              />
            </div>

            <div className="space-y-2">
              <Label>HTTP Method</Label>
              <Select
                value={config.method}
                onValueChange={(method) =>
                  onChange({ ...config, method: method as 'POST' | 'PUT' })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Authentication Type</Label>
              <Select
                value={config.authentication?.type || 'none'}
                onValueChange={(type) =>
                  onChange({
                    ...config,
                    authentication: {
                      ...config.authentication,
                      type: type as any,
                    },
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  <SelectItem value="basic">Basic Auth</SelectItem>
                  <SelectItem value="bearer">Bearer Token</SelectItem>
                  <SelectItem value="api_key">API Key</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {config.authentication?.type === 'bearer' && (
              <div className="space-y-2">
                <Label>Bearer Token</Label>
                <Input
                  type="password"
                  value={config.authentication.token || ''}
                  onChange={(e) =>
                    onChange({
                      ...config,
                      authentication: {
                        ...config.authentication!,
                        token: e.target.value,
                      },
                    })
                  }
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Custom Headers (JSON)</Label>
              <Textarea
                value={JSON.stringify(config.headers || {}, null, 2)}
                onChange={(e) => {
                  try {
                    onChange({ ...config, headers: JSON.parse(e.target.value) })
                  } catch (error) {
                    // Invalid JSON, ignore
                  }
                }}
                rows={4}
                placeholder='{\n  "Content-Type": "application/json"\n}'
              />
            </div>
          </CardContent>

          <CardFooter>
            <Button
              variant="outline"
              onClick={handleTest}
              disabled={testing || !config.url}
              className="gap-2"
            >
              <TestTube className="w-4 h-4" />
              {testing ? 'Sending...' : 'Send Test Webhook'}
            </Button>
          </CardFooter>
        </>
      )}
    </Card>
  )
}

// ============================================================================
// NotificationChannels Component
// ============================================================================

export const NotificationChannels: React.FC = () => {
  const [emailConfig, setEmailConfig] = useState<EmailNotificationConfig>({
    enabled: true,
    recipients: [],
    subject: 'SEO Alert: {{alert_name}}',
    template: 'default',
    includeCharts: true,
    includeRecommendations: true,
  })

  const [smsConfig, setSMSConfig] = useState<SMSNotificationConfig>({
    enabled: false,
    phoneNumbers: [],
    provider: 'twilio',
  })

  const [slackConfig, setSlackConfig] = useState<SlackNotificationConfig>({
    enabled: false,
    webhookUrl: '',
    channel: '#alerts',
    username: 'SEO Alert Bot',
  })

  const [webhookConfig, setWebhookConfig] = useState<WebhookNotificationConfig>({
    enabled: false,
    url: '',
    method: 'POST',
  })

  const handleTestEmail = async () => {
    await alertService.testEmailNotification(emailConfig)
  }

  const handleTestSMS = async () => {
    await alertService.testSMSNotification(smsConfig)
  }

  const handleTestSlack = async () => {
    await alertService.testSlackNotification(slackConfig)
  }

  const handleTestWebhook = async () => {
    await alertService.testWebhookNotification(webhookConfig)
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
          <CardDescription>
            Configure how you want to receive alert notifications
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="space-y-6">
        <EmailConfig
          config={emailConfig}
          onChange={setEmailConfig}
          onTest={handleTestEmail}
        />
        <SMSConfig config={smsConfig} onChange={setSMSConfig} onTest={handleTestSMS} />
        <SlackConfig
          config={slackConfig}
          onChange={setSlackConfig}
          onTest={handleTestSlack}
        />
        <WebhookConfig
          config={webhookConfig}
          onChange={setWebhookConfig}
          onTest={handleTestWebhook}
        />
      </div>
    </div>
  )
}

export default NotificationChannels
