/**
 * Alert API Service
 * Service layer for alert and monitoring operations
 */

import axios, { AxiosResponse } from 'axios'
import {
  Alert,
  AlertRule,
  AlertStatistics,
  AlertRuleTemplate,
  CreateAlertRuleRequest,
  UpdateAlertRuleRequest,
  GetAlertsRequest,
  GetAlertsResponse,
  GetAlertRulesRequest,
  GetAlertRulesResponse,
  GetAlertStatisticsRequest,
  GetAlertStatisticsResponse,
  SnoozeAlertRequest,
  BulkAlertActionRequest,
  TestAlertRuleRequest,
  TestAlertRuleResponse,
  AlertHistory,
  NotificationChannel,
  EmailNotificationConfig,
  SMSNotificationConfig,
  SlackNotificationConfig,
  WebhookNotificationConfig,
} from '../types'

// ============================================================================
// API Configuration
// ============================================================================

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'
const ALERTS_ENDPOINT = `${API_BASE_URL}/api/alerts`
const RULES_ENDPOINT = `${API_BASE_URL}/api/alert-rules`

// ============================================================================
// Alert Rule CRUD Operations
// ============================================================================

/**
 * Create a new alert rule
 */
const createAlertRule = async (
  data: CreateAlertRuleRequest
): Promise<AlertRule> => {
  const response: AxiosResponse<AlertRule> = await axios.post(
    RULES_ENDPOINT,
    data
  )
  return response.data
}

/**
 * Get all alert rules
 */
const getAlertRules = async (
  params?: GetAlertRulesRequest
): Promise<GetAlertRulesResponse> => {
  const response: AxiosResponse<GetAlertRulesResponse> = await axios.get(
    RULES_ENDPOINT,
    { params }
  )
  return response.data
}

/**
 * Get a single alert rule by ID
 */
const getAlertRule = async (ruleId: string): Promise<AlertRule> => {
  const response: AxiosResponse<AlertRule> = await axios.get(
    `${RULES_ENDPOINT}/${ruleId}`
  )
  return response.data
}

/**
 * Update an alert rule
 */
const updateAlertRule = async (
  ruleId: string,
  data: UpdateAlertRuleRequest
): Promise<AlertRule> => {
  const response: AxiosResponse<AlertRule> = await axios.patch(
    `${RULES_ENDPOINT}/${ruleId}`,
    data
  )
  return response.data
}

/**
 * Delete an alert rule
 */
const deleteAlertRule = async (ruleId: string): Promise<void> => {
  await axios.delete(`${RULES_ENDPOINT}/${ruleId}`)
}

/**
 * Enable/disable an alert rule
 */
const toggleAlertRule = async (
  ruleId: string,
  enabled: boolean
): Promise<AlertRule> => {
  const response: AxiosResponse<AlertRule> = await axios.patch(
    `${RULES_ENDPOINT}/${ruleId}/toggle`,
    { enabled }
  )
  return response.data
}

/**
 * Test an alert rule
 */
const testAlertRule = async (
  data: TestAlertRuleRequest
): Promise<TestAlertRuleResponse> => {
  const response: AxiosResponse<TestAlertRuleResponse> = await axios.post(
    `${RULES_ENDPOINT}/${data.ruleId}/test`,
    data
  )
  return response.data
}

/**
 * Duplicate an alert rule
 */
const duplicateAlertRule = async (ruleId: string): Promise<AlertRule> => {
  const response: AxiosResponse<AlertRule> = await axios.post(
    `${RULES_ENDPOINT}/${ruleId}/duplicate`
  )
  return response.data
}

// ============================================================================
// Alert Instance Operations
// ============================================================================

/**
 * Get all alerts
 */
const getAlerts = async (
  params?: GetAlertsRequest
): Promise<GetAlertsResponse> => {
  const response: AxiosResponse<GetAlertsResponse> = await axios.get(
    ALERTS_ENDPOINT,
    { params }
  )
  return response.data
}

/**
 * Get a single alert by ID
 */
const getAlert = async (alertId: string): Promise<Alert> => {
  const response: AxiosResponse<Alert> = await axios.get(
    `${ALERTS_ENDPOINT}/${alertId}`
  )
  return response.data
}

/**
 * Acknowledge an alert
 */
const acknowledgeAlert = async (
  alertId: string,
  comment?: string
): Promise<Alert> => {
  const response: AxiosResponse<Alert> = await axios.post(
    `${ALERTS_ENDPOINT}/${alertId}/acknowledge`,
    { comment }
  )
  return response.data
}

/**
 * Resolve an alert
 */
const resolveAlert = async (
  alertId: string,
  comment?: string
): Promise<Alert> => {
  const response: AxiosResponse<Alert> = await axios.post(
    `${ALERTS_ENDPOINT}/${alertId}/resolve`,
    { comment }
  )
  return response.data
}

/**
 * Dismiss an alert
 */
const dismissAlert = async (
  alertId: string,
  reason?: string
): Promise<Alert> => {
  const response: AxiosResponse<Alert> = await axios.post(
    `${ALERTS_ENDPOINT}/${alertId}/dismiss`,
    { reason }
  )
  return response.data
}

/**
 * Snooze an alert
 */
const snoozeAlert = async (data: SnoozeAlertRequest): Promise<Alert> => {
  const response: AxiosResponse<Alert> = await axios.post(
    `${ALERTS_ENDPOINT}/${data.alertId}/snooze`,
    {
      duration: data.duration,
      unit: data.unit,
      reason: data.reason,
    }
  )
  return response.data
}

/**
 * Bulk alert actions
 */
const bulkAlertAction = async (
  data: BulkAlertActionRequest
): Promise<Alert[]> => {
  const response: AxiosResponse<Alert[]> = await axios.post(
    `${ALERTS_ENDPOINT}/bulk-action`,
    data
  )
  return response.data
}

// ============================================================================
// Alert History Operations
// ============================================================================

/**
 * Get alert history
 */
const getAlertHistory = async (alertId: string): Promise<AlertHistory[]> => {
  const response: AxiosResponse<AlertHistory[]> = await axios.get(
    `${ALERTS_ENDPOINT}/${alertId}/history`
  )
  return response.data
}

/**
 * Get all alert history (for all alerts)
 */
const getAllAlertHistory = async (params?: {
  startDate?: Date
  endDate?: Date
  limit?: number
  offset?: number
}): Promise<AlertHistory[]> => {
  const response: AxiosResponse<AlertHistory[]> = await axios.get(
    `${ALERTS_ENDPOINT}/history`,
    { params }
  )
  return response.data
}

// ============================================================================
// Alert Statistics & Analytics
// ============================================================================

/**
 * Get alert statistics
 */
const getAlertStatistics = async (
  params?: GetAlertStatisticsRequest
): Promise<GetAlertStatisticsResponse> => {
  const response: AxiosResponse<GetAlertStatisticsResponse> = await axios.get(
    `${ALERTS_ENDPOINT}/statistics`,
    { params }
  )
  return response.data
}

/**
 * Get alert trends
 */
const getAlertTrends = async (params?: {
  startDate?: Date
  endDate?: Date
  groupBy?: 'hour' | 'day' | 'week' | 'month'
}): Promise<{
  date: Date
  count: number
  severity: string
}[]> => {
  const response = await axios.get(`${ALERTS_ENDPOINT}/trends`, { params })
  return response.data
}

/**
 * Get top alert types
 */
const getTopAlertTypes = async (params?: {
  startDate?: Date
  endDate?: Date
  limit?: number
}): Promise<{
  type: string
  count: number
  percentage: number
}[]> => {
  const response = await axios.get(`${ALERTS_ENDPOINT}/top-types`, { params })
  return response.data
}

// ============================================================================
// Alert Rule Templates
// ============================================================================

/**
 * Get alert rule templates
 */
const getAlertRuleTemplates = async (): Promise<AlertRuleTemplate[]> => {
  const response: AxiosResponse<AlertRuleTemplate[]> = await axios.get(
    `${RULES_ENDPOINT}/templates`
  )
  return response.data
}

/**
 * Get a single alert rule template
 */
const getAlertRuleTemplate = async (
  templateId: string
): Promise<AlertRuleTemplate> => {
  const response: AxiosResponse<AlertRuleTemplate> = await axios.get(
    `${RULES_ENDPOINT}/templates/${templateId}`
  )
  return response.data
}

/**
 * Create alert rule from template
 */
const createAlertRuleFromTemplate = async (
  templateId: string,
  customizations?: Partial<CreateAlertRuleRequest>
): Promise<AlertRule> => {
  const response: AxiosResponse<AlertRule> = await axios.post(
    `${RULES_ENDPOINT}/templates/${templateId}/create`,
    customizations
  )
  return response.data
}

// ============================================================================
// Notification Channel Operations
// ============================================================================

/**
 * Test email notification
 */
const testEmailNotification = async (
  config: EmailNotificationConfig
): Promise<{ success: boolean; message?: string }> => {
  const response = await axios.post(
    `${ALERTS_ENDPOINT}/notifications/email/test`,
    config
  )
  return response.data
}

/**
 * Test SMS notification
 */
const testSMSNotification = async (
  config: SMSNotificationConfig
): Promise<{ success: boolean; message?: string }> => {
  const response = await axios.post(
    `${ALERTS_ENDPOINT}/notifications/sms/test`,
    config
  )
  return response.data
}

/**
 * Test Slack notification
 */
const testSlackNotification = async (
  config: SlackNotificationConfig
): Promise<{ success: boolean; message?: string }> => {
  const response = await axios.post(
    `${ALERTS_ENDPOINT}/notifications/slack/test`,
    config
  )
  return response.data
}

/**
 * Test webhook notification
 */
const testWebhookNotification = async (
  config: WebhookNotificationConfig
): Promise<{ success: boolean; message?: string }> => {
  const response = await axios.post(
    `${ALERTS_ENDPOINT}/notifications/webhook/test`,
    config
  )
  return response.data
}

/**
 * Get notification channel status
 */
const getNotificationChannelStatus = async (): Promise<{
  channels: {
    channel: NotificationChannel
    enabled: boolean
    configured: boolean
    healthy: boolean
    lastSuccess?: Date
    lastFailure?: Date
  }[]
}> => {
  const response = await axios.get(`${ALERTS_ENDPOINT}/notifications/status`)
  return response.data
}

// ============================================================================
// Export Service
// ============================================================================

/**
 * Export alerts to CSV
 */
const exportAlerts = async (params?: GetAlertsRequest): Promise<Blob> => {
  const response = await axios.get(`${ALERTS_ENDPOINT}/export`, {
    params,
    responseType: 'blob',
  })
  return response.data
}

/**
 * Export alert rules to CSV
 */
const exportAlertRules = async (
  params?: GetAlertRulesRequest
): Promise<Blob> => {
  const response = await axios.get(`${RULES_ENDPOINT}/export`, {
    params,
    responseType: 'blob',
  })
  return response.data
}

// ============================================================================
// Batch Import Operations
// ============================================================================

/**
 * Import alert rules from JSON
 */
const importAlertRules = async (
  rules: CreateAlertRuleRequest[]
): Promise<{
  success: number
  failed: number
  errors: string[]
  rules: AlertRule[]
}> => {
  const response = await axios.post(`${RULES_ENDPOINT}/import`, { rules })
  return response.data
}

// ============================================================================
// Real-time Alert Subscription
// ============================================================================

/**
 * Subscribe to real-time alerts
 */
const subscribeToAlerts = async (params?: {
  categories?: string[]
  severities?: string[]
  ruleIds?: string[]
}): Promise<EventSource> => {
  const queryString = new URLSearchParams(params as any).toString()
  const eventSource = new EventSource(
    `${ALERTS_ENDPOINT}/subscribe?${queryString}`
  )
  return eventSource
}

// ============================================================================
// Alert Rule Recommendations
// ============================================================================

/**
 * Get recommended alert rules based on usage
 */
const getRecommendedAlertRules = async (): Promise<{
  recommendations: {
    template: AlertRuleTemplate
    reason: string
    priority: number
  }[]
}> => {
  const response = await axios.get(`${RULES_ENDPOINT}/recommendations`)
  return response.data
}

// ============================================================================
// Alert Service Export
// ============================================================================

export const alertService = {
  // Alert Rules
  createAlertRule,
  getAlertRules,
  getAlertRule,
  updateAlertRule,
  deleteAlertRule,
  toggleAlertRule,
  testAlertRule,
  duplicateAlertRule,

  // Alert Instances
  getAlerts,
  getAlert,
  acknowledgeAlert,
  resolveAlert,
  dismissAlert,
  snoozeAlert,
  bulkAlertAction,

  // Alert History
  getAlertHistory,
  getAllAlertHistory,

  // Statistics & Analytics
  getAlertStatistics,
  getAlertTrends,
  getTopAlertTypes,

  // Templates
  getAlertRuleTemplates,
  getAlertRuleTemplate,
  createAlertRuleFromTemplate,

  // Notification Channels
  testEmailNotification,
  testSMSNotification,
  testSlackNotification,
  testWebhookNotification,
  getNotificationChannelStatus,

  // Export/Import
  exportAlerts,
  exportAlertRules,
  importAlertRules,

  // Real-time
  subscribeToAlerts,

  // Recommendations
  getRecommendedAlertRules,
}

export default alertService
