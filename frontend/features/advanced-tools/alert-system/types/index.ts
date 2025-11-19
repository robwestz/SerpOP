/**
 * Alert System Types & Interfaces
 * Comprehensive type definitions for alert and monitoring system
 */

// ============================================================================
// Alert Type Enums (40+ Alert Types)
// ============================================================================

export enum AlertType {
  // Ranking Alerts (10 types)
  RANKING_DROP = 'RANKING_DROP',
  RANKING_RISE = 'RANKING_RISE',
  RANKING_VOLATILITY = 'RANKING_VOLATILITY',
  RANKING_OUT_OF_TOP_10 = 'RANKING_OUT_OF_TOP_10',
  RANKING_INTO_TOP_3 = 'RANKING_INTO_TOP_3',
  RANKING_LOST_POSITION = 'RANKING_LOST_POSITION',
  RANKING_GAINED_POSITION = 'RANKING_GAINED_POSITION',
  SERP_FEATURE_LOST = 'SERP_FEATURE_LOST',
  SERP_FEATURE_GAINED = 'SERP_FEATURE_GAINED',
  LOCAL_PACK_POSITION_CHANGE = 'LOCAL_PACK_POSITION_CHANGE',

  // Traffic Alerts (8 types)
  TRAFFIC_DROP = 'TRAFFIC_DROP',
  TRAFFIC_SPIKE = 'TRAFFIC_SPIKE',
  TRAFFIC_ANOMALY = 'TRAFFIC_ANOMALY',
  ORGANIC_TRAFFIC_DROP = 'ORGANIC_TRAFFIC_DROP',
  BOUNCE_RATE_INCREASE = 'BOUNCE_RATE_INCREASE',
  SESSION_DURATION_DROP = 'SESSION_DURATION_DROP',
  CONVERSION_RATE_DROP = 'CONVERSION_RATE_DROP',
  PAGE_VIEWS_ANOMALY = 'PAGE_VIEWS_ANOMALY',

  // Keyword Alerts (6 types)
  KEYWORD_POSITION_CHANGE = 'KEYWORD_POSITION_CHANGE',
  KEYWORD_VOLUME_CHANGE = 'KEYWORD_VOLUME_CHANGE',
  KEYWORD_DIFFICULTY_CHANGE = 'KEYWORD_DIFFICULTY_CHANGE',
  NEW_KEYWORD_OPPORTUNITY = 'NEW_KEYWORD_OPPORTUNITY',
  KEYWORD_CANNIBALIZATION = 'KEYWORD_CANNIBALIZATION',
  KEYWORD_LOST = 'KEYWORD_LOST',

  // Backlink Alerts (7 types)
  BACKLINK_GAINED = 'BACKLINK_GAINED',
  BACKLINK_LOST = 'BACKLINK_LOST',
  TOXIC_BACKLINK_DETECTED = 'TOXIC_BACKLINK_DETECTED',
  HIGH_AUTHORITY_BACKLINK = 'HIGH_AUTHORITY_BACKLINK',
  BACKLINK_PROFILE_CHANGE = 'BACKLINK_PROFILE_CHANGE',
  REFERRING_DOMAINS_DROP = 'REFERRING_DOMAINS_DROP',
  ANCHOR_TEXT_ANOMALY = 'ANCHOR_TEXT_ANOMALY',

  // Technical SEO Alerts (8 types)
  CRAWL_ERROR_INCREASE = 'CRAWL_ERROR_INCREASE',
  INDEXATION_ISSUE = 'INDEXATION_ISSUE',
  CORE_WEB_VITALS_FAIL = 'CORE_WEB_VITALS_FAIL',
  PAGE_SPEED_DROP = 'PAGE_SPEED_DROP',
  BROKEN_LINKS_DETECTED = 'BROKEN_LINKS_DETECTED',
  DUPLICATE_CONTENT = 'DUPLICATE_CONTENT',
  SITEMAP_ERROR = 'SITEMAP_ERROR',
  ROBOTS_TXT_ISSUE = 'ROBOTS_TXT_ISSUE',

  // Competitor Alerts (5 types)
  COMPETITOR_RANKING_CHANGE = 'COMPETITOR_RANKING_CHANGE',
  COMPETITOR_BACKLINK_GAIN = 'COMPETITOR_BACKLINK_GAIN',
  COMPETITOR_CONTENT_PUBLISHED = 'COMPETITOR_CONTENT_PUBLISHED',
  COMPETITOR_KEYWORD_GAP = 'COMPETITOR_KEYWORD_GAP',
  MARKET_SHARE_CHANGE = 'MARKET_SHARE_CHANGE',

  // Budget & Usage Alerts (4 types)
  BUDGET_THRESHOLD_EXCEEDED = 'BUDGET_THRESHOLD_EXCEEDED',
  USAGE_LIMIT_APPROACHING = 'USAGE_LIMIT_APPROACHING',
  CREDIT_BALANCE_LOW = 'CREDIT_BALANCE_LOW',
  API_RATE_LIMIT_REACHED = 'API_RATE_LIMIT_REACHED',

  // Domain & Security Alerts (4 types)
  DOMAIN_EXPIRING = 'DOMAIN_EXPIRING',
  SSL_CERTIFICATE_EXPIRING = 'SSL_CERTIFICATE_EXPIRING',
  SECURITY_ISSUE_DETECTED = 'SECURITY_ISSUE_DETECTED',
  DNS_CONFIGURATION_CHANGE = 'DNS_CONFIGURATION_CHANGE',
}

// ============================================================================
// Alert Status & Severity
// ============================================================================

export enum AlertStatus {
  ACTIVE = 'ACTIVE',
  SNOOZED = 'SNOOZED',
  DISMISSED = 'DISMISSED',
  RESOLVED = 'RESOLVED',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
}

export enum AlertSeverity {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

export enum AlertCategory {
  RANKING = 'RANKING',
  TRAFFIC = 'TRAFFIC',
  KEYWORDS = 'KEYWORDS',
  BACKLINKS = 'BACKLINKS',
  TECHNICAL_SEO = 'TECHNICAL_SEO',
  COMPETITORS = 'COMPETITORS',
  BUDGET = 'BUDGET',
  DOMAIN = 'DOMAIN',
}

// ============================================================================
// Condition & Threshold Types
// ============================================================================

export enum ComparisonOperator {
  GREATER_THAN = 'GREATER_THAN',
  LESS_THAN = 'LESS_THAN',
  EQUAL_TO = 'EQUAL_TO',
  GREATER_THAN_OR_EQUAL = 'GREATER_THAN_OR_EQUAL',
  LESS_THAN_OR_EQUAL = 'LESS_THAN_OR_EQUAL',
  BETWEEN = 'BETWEEN',
  NOT_EQUAL = 'NOT_EQUAL',
  CONTAINS = 'CONTAINS',
  NOT_CONTAINS = 'NOT_CONTAINS',
  REGEX_MATCH = 'REGEX_MATCH',
}

export enum MetricType {
  RANKING_POSITION = 'RANKING_POSITION',
  TRAFFIC_COUNT = 'TRAFFIC_COUNT',
  PERCENTAGE = 'PERCENTAGE',
  COUNT = 'COUNT',
  SCORE = 'SCORE',
  DURATION = 'DURATION',
  CURRENCY = 'CURRENCY',
  BOOLEAN = 'BOOLEAN',
}

export enum TimeWindow {
  LAST_HOUR = 'LAST_HOUR',
  LAST_24_HOURS = 'LAST_24_HOURS',
  LAST_7_DAYS = 'LAST_7_DAYS',
  LAST_30_DAYS = 'LAST_30_DAYS',
  CUSTOM = 'CUSTOM',
}

export enum CheckFrequency {
  EVERY_5_MINUTES = 'EVERY_5_MINUTES',
  EVERY_15_MINUTES = 'EVERY_15_MINUTES',
  EVERY_HOUR = 'EVERY_HOUR',
  EVERY_6_HOURS = 'EVERY_6_HOURS',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
}

// ============================================================================
// Notification Channel Types
// ============================================================================

export enum NotificationChannel {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  SLACK = 'SLACK',
  WEBHOOK = 'WEBHOOK',
  IN_APP = 'IN_APP',
  PUSH = 'PUSH',
  MICROSOFT_TEAMS = 'MICROSOFT_TEAMS',
  DISCORD = 'DISCORD',
}

export interface EmailNotificationConfig {
  enabled: boolean
  recipients: string[]
  subject: string
  template: string
  includeCharts: boolean
  includeRecommendations: boolean
}

export interface SMSNotificationConfig {
  enabled: boolean
  phoneNumbers: string[]
  provider: 'twilio' | 'vonage'
  twilioAccountSid?: string
  twilioAuthToken?: string
  twilioPhoneNumber?: string
}

export interface SlackNotificationConfig {
  enabled: boolean
  webhookUrl: string
  channel: string
  username?: string
  iconEmoji?: string
  mentionUsers?: string[]
}

export interface WebhookNotificationConfig {
  enabled: boolean
  url: string
  method: 'POST' | 'PUT'
  headers?: Record<string, string>
  customPayload?: boolean
  payloadTemplate?: string
  authentication?: {
    type: 'none' | 'basic' | 'bearer' | 'api_key'
    username?: string
    password?: string
    token?: string
    apiKey?: string
  }
}

export interface TeamsNotificationConfig {
  enabled: boolean
  webhookUrl: string
  title?: string
  themeColor?: string
}

export interface PushNotificationConfig {
  enabled: boolean
  devices: string[]
  sound: boolean
  badge: boolean
}

// ============================================================================
// Alert Condition Types
// ============================================================================

export interface AlertCondition {
  id: string
  metricType: MetricType
  metric: string
  operator: ComparisonOperator
  threshold: number | string
  thresholdMax?: number
  unit?: string
  timeWindow: TimeWindow
  customTimeWindow?: {
    start: Date
    end: Date
  }
}

export interface AlertConditionGroup {
  id: string
  operator: 'AND' | 'OR'
  conditions: AlertCondition[]
  groups?: AlertConditionGroup[]
}

// ============================================================================
// Alert Rule Types
// ============================================================================

export interface AlertRule {
  id: string
  name: string
  description?: string
  type: AlertType
  category: AlertCategory
  severity: AlertSeverity
  enabled: boolean
  conditions: AlertConditionGroup
  frequency: CheckFrequency
  notificationChannels: NotificationChannel[]
  emailConfig?: EmailNotificationConfig
  smsConfig?: SMSNotificationConfig
  slackConfig?: SlackNotificationConfig
  webhookConfig?: WebhookNotificationConfig
  teamsConfig?: TeamsNotificationConfig
  pushConfig?: PushNotificationConfig
  escalation?: AlertEscalation
  filters?: AlertFilters
  cooldownMinutes?: number
  autoResolve?: boolean
  autoResolveMinutes?: number
  tags?: string[]
  metadata?: Record<string, any>
  createdAt: Date
  updatedAt: Date
  createdBy: string
  lastTriggered?: Date
  triggerCount: number
}

export interface AlertEscalation {
  enabled: boolean
  levels: EscalationLevel[]
}

export interface EscalationLevel {
  id: string
  level: number
  delayMinutes: number
  channels: NotificationChannel[]
  recipients: string[]
  message?: string
}

export interface AlertFilters {
  projects?: string[]
  domains?: string[]
  keywords?: string[]
  urls?: string[]
  locations?: string[]
}

// ============================================================================
// Alert Instance Types
// ============================================================================

export interface Alert {
  id: string
  ruleId: string
  rule: AlertRule
  status: AlertStatus
  severity: AlertSeverity
  type: AlertType
  title: string
  message: string
  details?: Record<string, any>
  affectedResources?: {
    type: 'keyword' | 'url' | 'domain' | 'project'
    id: string
    name: string
    value?: any
  }[]
  triggeredAt: Date
  acknowledgedAt?: Date
  acknowledgedBy?: string
  resolvedAt?: Date
  resolvedBy?: string
  dismissedAt?: Date
  dismissedBy?: string
  snoozedUntil?: Date
  snoozedBy?: string
  escalationLevel?: number
  notificationsSent: {
    channel: NotificationChannel
    sentAt: Date
    success: boolean
    error?: string
  }[]
  metadata?: Record<string, any>
}

// ============================================================================
// Alert History & Statistics
// ============================================================================

export interface AlertHistory {
  id: string
  alertId: string
  action: AlertHistoryAction
  performedBy: string
  performedAt: Date
  previousValue?: any
  newValue?: any
  comment?: string
}

export enum AlertHistoryAction {
  TRIGGERED = 'TRIGGERED',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
  SNOOZED = 'SNOOZED',
  ESCALATED = 'ESCALATED',
  NOTIFICATION_SENT = 'NOTIFICATION_SENT',
  NOTIFICATION_FAILED = 'NOTIFICATION_FAILED',
  AUTO_RESOLVED = 'AUTO_RESOLVED',
}

export interface AlertStatistics {
  totalAlerts: number
  activeAlerts: number
  resolvedAlerts: number
  dismissedAlerts: number
  snoozedAlerts: number
  severityBreakdown: Record<AlertSeverity, number>
  categoryBreakdown: Record<AlertCategory, number>
  averageResolutionTime: number
  topAlertTypes: {
    type: AlertType
    count: number
    percentage: number
  }[]
  alertTrend: {
    date: Date
    count: number
    severity: AlertSeverity
  }[]
}

// ============================================================================
// Alert Templates
// ============================================================================

export interface AlertRuleTemplate {
  id: string
  name: string
  description: string
  type: AlertType
  category: AlertCategory
  severity: AlertSeverity
  defaultConditions: AlertConditionGroup
  defaultFrequency: CheckFrequency
  suggestedChannels: NotificationChannel[]
  icon?: string
  popular?: boolean
  tags?: string[]
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface CreateAlertRuleRequest {
  name: string
  description?: string
  type: AlertType
  category: AlertCategory
  severity: AlertSeverity
  conditions: AlertConditionGroup
  frequency: CheckFrequency
  notificationChannels: NotificationChannel[]
  emailConfig?: EmailNotificationConfig
  smsConfig?: SMSNotificationConfig
  slackConfig?: SlackNotificationConfig
  webhookConfig?: WebhookNotificationConfig
  escalation?: AlertEscalation
  filters?: AlertFilters
  tags?: string[]
}

export interface UpdateAlertRuleRequest extends Partial<CreateAlertRuleRequest> {
  enabled?: boolean
}

export interface GetAlertsRequest {
  status?: AlertStatus[]
  severity?: AlertSeverity[]
  category?: AlertCategory[]
  type?: AlertType[]
  startDate?: Date
  endDate?: Date
  limit?: number
  offset?: number
  sortBy?: 'triggeredAt' | 'severity' | 'status'
  sortOrder?: 'asc' | 'desc'
}

export interface GetAlertsResponse {
  alerts: Alert[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

export interface GetAlertRulesRequest {
  enabled?: boolean
  category?: AlertCategory[]
  type?: AlertType[]
  limit?: number
  offset?: number
}

export interface GetAlertRulesResponse {
  rules: AlertRule[]
  total: number
  page: number
  pageSize: number
}

export interface GetAlertStatisticsRequest {
  startDate?: Date
  endDate?: Date
  category?: AlertCategory[]
  severity?: AlertSeverity[]
}

export interface GetAlertStatisticsResponse {
  statistics: AlertStatistics
  period: {
    start: Date
    end: Date
  }
}

export interface SnoozeAlertRequest {
  alertId: string
  duration: number
  unit: 'minutes' | 'hours' | 'days'
  reason?: string
}

export interface BulkAlertActionRequest {
  alertIds: string[]
  action: 'acknowledge' | 'resolve' | 'dismiss' | 'snooze'
  reason?: string
  snoozeDuration?: number
}

export interface TestAlertRuleRequest {
  ruleId: string
  channels?: NotificationChannel[]
}

export interface TestAlertRuleResponse {
  success: boolean
  results: {
    channel: NotificationChannel
    success: boolean
    message?: string
    error?: string
  }[]
}

// ============================================================================
// Real-time Alert Types
// ============================================================================

export interface RealtimeAlertEvent {
  type: 'alert.triggered' | 'alert.resolved' | 'alert.acknowledged'
  alert: Alert
  timestamp: Date
}

export interface AlertSubscription {
  categories?: AlertCategory[]
  severities?: AlertSeverity[]
  ruleIds?: string[]
}

// ============================================================================
// Export Types
// ============================================================================

export type {
  AlertRule,
  Alert,
  AlertCondition,
  AlertConditionGroup,
  AlertEscalation,
  EscalationLevel,
  AlertFilters,
  AlertHistory,
  AlertStatistics,
  AlertRuleTemplate,
  EmailNotificationConfig,
  SMSNotificationConfig,
  SlackNotificationConfig,
  WebhookNotificationConfig,
  TeamsNotificationConfig,
  PushNotificationConfig,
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
  RealtimeAlertEvent,
  AlertSubscription,
}
