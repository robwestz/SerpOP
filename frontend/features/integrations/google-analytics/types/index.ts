/**
 * Google Analytics 4 Integration - Type Definitions
 *
 * Comprehensive types for GA4 integration including:
 * - Connection management
 * - Analytics metrics & dimensions
 * - User journey tracking
 * - Conversion funnels
 * - Event tracking
 * - Real-time data
 * - Report generation
 */

// ============================================================================
// Connection Types
// ============================================================================

export interface GA4Connection {
  id: string;
  tenantId: string;
  propertyId: string;
  propertyName: string;
  accountId: string;
  accountName: string;
  dataStreamId?: string;
  dataStreamName?: string;
  websiteUrl: string;
  measurementId: string;
  isConnected: boolean;
  permissionLevel: GA4PermissionLevel;
  connectedAt: string;
  lastSyncAt?: string;
  syncStatus: 'active' | 'paused' | 'error' | 'never_synced';
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  healthStatus: 'healthy' | 'degraded' | 'unhealthy';
  errorMessage?: string;
  currency: string;
  timezone: string;
  industryCategory?: string;
  metadata?: Record<string, any>;
}

export type GA4PermissionLevel = 'viewer' | 'analyst' | 'editor' | 'admin';

export interface GA4ConnectionConfig {
  propertyId: string;
  dataStreamId?: string;
  autoSync: boolean;
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  enableRealtimeData: boolean;
  enableEnhancedMeasurement: boolean;
  customDimensions?: GA4CustomDimension[];
  customMetrics?: GA4CustomMetric[];
}

export interface GA4Property {
  id: string;
  name: string;
  displayName: string;
  accountId: string;
  createTime: string;
  updateTime: string;
  parent: string;
  currencyCode: string;
  timeZone: string;
  industryCategory: string;
  serviceLevel: 'standard' | 'analytics_360';
}

export interface GA4DataStream {
  id: string;
  propertyId: string;
  name: string;
  type: 'web' | 'ios' | 'android';
  measurementId: string;
  createTime: string;
  updateTime: string;
  webStreamData?: {
    measurementId: string;
    defaultUri: string;
    enhancedMeasurementSettings?: any;
  };
}

// ============================================================================
// Analytics Metrics & Dimensions
// ============================================================================

export interface GA4Metrics {
  // User Metrics
  activeUsers: number;
  newUsers: number;
  totalUsers: number;
  returningUsers: number;
  userEngagementDuration: number;
  averageEngagementTime: number;
  engagementRate: number;

  // Session Metrics
  sessions: number;
  sessionsPerUser: number;
  averageSessionDuration: number;
  bounceRate: number;

  // Page/Screen Metrics
  screenPageViews: number;
  screenPageViewsPerSession: number;
  screenPageViewsPerUser: number;

  // Event Metrics
  eventCount: number;
  eventsPerSession: number;
  conversions: number;

  // Revenue Metrics
  totalRevenue: number;
  purchaseRevenue: number;
  averagePurchaseRevenue: number;
  ecommercePurchases: number;
  itemsViewed: number;
  itemsAddedToCart: number;
  cartToViewRate: number;
  purchaseToViewRate: number;

  // Engagement Metrics
  engagedSessions: number;
  engagementRate: number;
  eventValue: number;

  // Custom Metrics
  [key: string]: number;
}

export interface GA4Dimensions {
  // Time Dimensions
  date?: string;
  year?: string;
  month?: string;
  week?: string;
  day?: string;
  hour?: string;
  minute?: string;

  // User Dimensions
  country?: string;
  city?: string;
  region?: string;
  continent?: string;
  language?: string;
  deviceCategory?: string;
  operatingSystem?: string;
  browser?: string;
  screenResolution?: string;
  mobileDeviceModel?: string;

  // Session Dimensions
  sessionSource?: string;
  sessionMedium?: string;
  sessionCampaign?: string;
  sessionDefaultChannelGroup?: string;
  sessionSourceMedium?: string;
  firstUserSource?: string;
  firstUserMedium?: string;
  firstUserCampaign?: string;

  // Content Dimensions
  pagePath?: string;
  pageTitle?: string;
  pageLocation?: string;
  landingPage?: string;
  exitPage?: string;

  // Event Dimensions
  eventName?: string;

  // Ecommerce Dimensions
  itemName?: string;
  itemCategory?: string;
  itemBrand?: string;

  // Custom Dimensions
  [key: string]: string | undefined;
}

export interface GA4CustomDimension {
  parameterName: string;
  displayName: string;
  description?: string;
  scope: 'event' | 'user' | 'item';
  disallowAdsPersonalization?: boolean;
}

export interface GA4CustomMetric {
  parameterName: string;
  displayName: string;
  description?: string;
  measurementUnit: 'standard' | 'currency' | 'feet' | 'meters' | 'kilometers' | 'miles' | 'milliseconds' | 'seconds' | 'minutes' | 'hours';
  scope: 'event';
  restrictedMetricType?: string[];
}

// ============================================================================
// Analytics Report Types
// ============================================================================

export interface GA4Report {
  id: string;
  name: string;
  description?: string;
  propertyId: string;
  dateRange: GA4DateRange;
  dimensions: string[];
  metrics: string[];
  filters?: GA4Filter[];
  orderBys?: GA4OrderBy[];
  limit?: number;
  offset?: number;
  data: GA4ReportData;
  metadata: GA4ReportMetadata;
}

export interface GA4DateRange {
  startDate: string;
  endDate: string;
  name?: string;
}

export interface GA4Filter {
  fieldName: string;
  operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'greaterThan' | 'greaterThanOrEqual' | 'lessThan' | 'lessThanOrEqual' | 'inList' | 'notInList' | 'matchesRegex' | 'notMatchesRegex';
  value: string | number | string[];
  caseSensitive?: boolean;
}

export interface GA4OrderBy {
  fieldName: string;
  orderType: 'alphanumeric' | 'numeric';
  desc?: boolean;
}

export interface GA4ReportData {
  rows: GA4ReportRow[];
  totals?: GA4ReportRow;
  maximums?: GA4ReportRow;
  minimums?: GA4ReportRow;
  rowCount: number;
}

export interface GA4ReportRow {
  dimensionValues: Array<{ value: string }>;
  metricValues: Array<{ value: string | number }>;
}

export interface GA4ReportMetadata {
  currencyCode?: string;
  timeZone?: string;
  dataLossFromOtherRowCount?: number;
  schemaRestrictionResponse?: any;
  subjectToThresholding?: boolean;
}

// ============================================================================
// User Journey Types
// ============================================================================

export interface GA4UserJourney {
  userId?: string;
  sessionId: string;
  startTime: string;
  endTime: string;
  duration: number;
  touchpoints: GA4Touchpoint[];
  conversions: GA4Conversion[];
  source: string;
  medium: string;
  campaign?: string;
  landingPage: string;
  exitPage: string;
  device: string;
  country: string;
  totalEvents: number;
  totalPageViews: number;
  engagementTime: number;
  revenue?: number;
}

export interface GA4Touchpoint {
  timestamp: string;
  type: 'page_view' | 'event' | 'conversion' | 'scroll' | 'click' | 'video_interaction' | 'file_download';
  pagePath?: string;
  pageTitle?: string;
  eventName?: string;
  eventCategory?: string;
  eventAction?: string;
  eventLabel?: string;
  eventValue?: number;
  sequenceNumber: number;
  engagementTime: number;
  metadata?: Record<string, any>;
}

export interface GA4PathAnalysis {
  paths: GA4Path[];
  totalSessions: number;
  averagePathLength: number;
  commonEntryPages: Array<{ page: string; count: number; percentage: number }>;
  commonExitPages: Array<{ page: string; count: number; percentage: number }>;
  dropOffPoints: Array<{ page: string; dropOffRate: number; count: number }>;
}

export interface GA4Path {
  id: string;
  sequence: string[];
  count: number;
  percentage: number;
  averageDuration: number;
  conversionRate: number;
  revenue?: number;
}

export interface GA4SankeyData {
  nodes: Array<{ id: string; name: string; count: number }>;
  links: Array<{ source: string; target: string; value: number; percentage: number }>;
}

// ============================================================================
// Conversion Funnel Types
// ============================================================================

export interface GA4Funnel {
  id: string;
  name: string;
  description?: string;
  propertyId: string;
  steps: GA4FunnelStep[];
  isOpen: boolean; // open vs. closed funnel
  dateRange: GA4DateRange;
  filters?: GA4Filter[];
  data: GA4FunnelData;
  createdAt: string;
  updatedAt: string;
}

export interface GA4FunnelStep {
  id: string;
  name: string;
  order: number;
  type: 'page_view' | 'event';
  condition: GA4FunnelCondition;
  isRequired: boolean; // for open funnels
  allowedSkip?: boolean;
}

export interface GA4FunnelCondition {
  type: 'page_path' | 'event_name' | 'custom';
  operator: 'equals' | 'contains' | 'startsWith' | 'endsWith' | 'matchesRegex';
  value: string;
  additionalConditions?: GA4Filter[];
}

export interface GA4FunnelData {
  totalEntries: number;
  totalCompletions: number;
  overallConversionRate: number;
  steps: GA4FunnelStepData[];
  averageTimeToConvert: number;
  medianTimeToConvert: number;
  dropoffAnalysis: GA4DropoffAnalysis;
}

export interface GA4FunnelStepData {
  stepId: string;
  stepName: string;
  stepNumber: number;
  entriesCount: number;
  completionsCount: number;
  dropoffsCount: number;
  conversionRate: number;
  stepConversionRate: number; // conversion to next step
  averageTimeOnStep: number;
  medianTimeOnStep: number;
  revenue?: number;
  averageRevenuePerUser?: number;
}

export interface GA4DropoffAnalysis {
  highestDropoffStep: string;
  dropoffRate: number;
  dropoffReasons?: Array<{
    reason: string;
    percentage: number;
    count: number;
  }>;
  recoveryOpportunities?: Array<{
    segment: string;
    potentialRecovery: number;
    recommendation: string;
  }>;
}

export interface GA4FunnelComparison {
  funnelId: string;
  segments: GA4FunnelSegmentComparison[];
  dateComparison?: {
    current: GA4FunnelData;
    previous: GA4FunnelData;
    change: {
      conversionRate: number;
      dropoffRate: number;
      completions: number;
    };
  };
}

export interface GA4FunnelSegmentComparison {
  segmentName: string;
  segmentFilter: GA4Filter[];
  data: GA4FunnelData;
  comparisonMetrics: {
    conversionRateDiff: number;
    completionsDiff: number;
    averageTimeDiff: number;
  };
}

// ============================================================================
// Event Tracking Types
// ============================================================================

export interface GA4Event {
  eventName: string;
  eventCount: number;
  eventValue?: number;
  eventParameters?: GA4EventParameter[];
  userCount?: number;
  sessionCount?: number;
  conversions?: number;
  revenue?: number;
  firstSeen?: string;
  lastSeen?: string;
}

export interface GA4EventParameter {
  parameterName: string;
  parameterType: 'string' | 'number' | 'boolean';
  valueCount?: number;
  topValues?: Array<{ value: string | number; count: number }>;
}

export interface GA4EventTracking {
  propertyId: string;
  dateRange: GA4DateRange;
  events: GA4Event[];
  totalEvents: number;
  uniqueEvents: number;
  topEvents: GA4Event[];
  customEvents: GA4Event[];
  recommendedEvents: GA4Event[];
  eventsByCategory: Array<{
    category: string;
    events: GA4Event[];
    totalCount: number;
  }>;
}

export interface GA4ConversionEvent {
  eventName: string;
  isConversion: boolean;
  conversionCount: number;
  conversionValue?: number;
  conversionRate: number;
  countingMethod: 'once_per_event' | 'once_per_session';
  customMetadata?: Record<string, any>;
}

// ============================================================================
// Real-time Data Types
// ============================================================================

export interface GA4RealtimeData {
  activeUsers: number;
  activeUsersTrend: Array<{ timestamp: string; count: number }>;
  screenPageViews: number;
  eventCount: number;
  topEvents: Array<{ eventName: string; count: number }>;
  topPages: Array<{ pagePath: string; pageTitle: string; activeUsers: number }>;
  usersByCountry: Array<{ country: string; activeUsers: number }>;
  usersByDevice: Array<{ deviceCategory: string; activeUsers: number }>;
  usersBySource: Array<{ source: string; medium: string; activeUsers: number }>;
  conversions: number;
  minuteByMinute: Array<{
    minute: string;
    activeUsers: number;
    screenPageViews: number;
    eventCount: number;
  }>;
}

// ============================================================================
// Audience & Segment Types
// ============================================================================

export interface GA4Audience {
  id: string;
  name: string;
  description?: string;
  propertyId: string;
  membershipDuration: number; // days
  filters: GA4Filter[];
  exclusionFilters?: GA4Filter[];
  size?: number;
  growthRate?: number;
  createdAt: string;
  updatedAt: string;
}

export interface GA4Segment {
  id: string;
  name: string;
  type: 'user' | 'session' | 'event';
  conditions: GA4SegmentCondition[];
  users?: number;
  sessions?: number;
  conversionRate?: number;
}

export interface GA4SegmentCondition {
  scope: 'user' | 'session' | 'event';
  filters: GA4Filter[];
  operator: 'and' | 'or';
}

// ============================================================================
// Traffic Source Types
// ============================================================================

export interface GA4TrafficSource {
  source: string;
  medium: string;
  campaign?: string;
  channelGroup: string;
  users: number;
  newUsers: number;
  sessions: number;
  bounceRate: number;
  averageSessionDuration: number;
  conversions: number;
  conversionRate: number;
  revenue?: number;
  cost?: number;
  roas?: number; // Return on ad spend
}

export interface GA4ChannelGrouping {
  channelGroup: string;
  users: number;
  sessions: number;
  bounceRate: number;
  conversionRate: number;
  revenue?: number;
  percentage: number;
}

export interface GA4Attribution {
  model: 'first_click' | 'last_click' | 'linear' | 'time_decay' | 'position_based' | 'data_driven';
  conversions: number;
  revenue?: number;
  touchpointAnalysis: Array<{
    touchpoint: string;
    position: number;
    credit: number;
    creditPercentage: number;
  }>;
}

// ============================================================================
// E-commerce Types
// ============================================================================

export interface GA4EcommerceMetrics {
  itemsViewed: number;
  itemsAddedToCart: number;
  itemsPurchased: number;
  transactions: number;
  revenue: number;
  tax: number;
  shipping: number;
  refunds: number;
  averageOrderValue: number;
  purchaseToViewRate: number;
  cartToViewRate: number;
  abandonmentRate: number;
  itemRevenue: number;
}

export interface GA4Product {
  itemId: string;
  itemName: string;
  itemBrand?: string;
  itemCategory?: string;
  itemVariant?: string;
  price: number;
  quantity: number;
  revenue: number;
  views: number;
  addToCarts: number;
  purchases: number;
  conversionRate: number;
}

export interface GA4Transaction {
  transactionId: string;
  timestamp: string;
  revenue: number;
  tax?: number;
  shipping?: number;
  currency: string;
  items: GA4Product[];
  userId?: string;
  sessionId?: string;
  source?: string;
  medium?: string;
  campaign?: string;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GA4ApiRequest {
  propertyId: string;
  dateRanges: GA4DateRange[];
  dimensions?: string[];
  metrics?: string[];
  dimensionFilter?: GA4FilterExpression;
  metricFilter?: GA4FilterExpression;
  orderBys?: GA4OrderBy[];
  limit?: number;
  offset?: number;
  keepEmptyRows?: boolean;
  returnPropertyQuota?: boolean;
}

export interface GA4FilterExpression {
  andGroup?: { expressions: GA4FilterExpression[] };
  orGroup?: { expressions: GA4FilterExpression[] };
  notExpression?: GA4FilterExpression;
  filter?: GA4Filter;
}

export interface GA4ApiResponse<T = any> {
  data: T;
  metadata?: GA4ReportMetadata;
  propertyQuota?: {
    tokensPerDay?: { consumed: number; remaining: number };
    tokensPerHour?: { consumed: number; remaining: number };
  };
}

// ============================================================================
// UI Component Props
// ============================================================================

export interface GA4ConnectionWizardProps {
  onComplete: (connection: GA4Connection) => void;
  onCancel: () => void;
  existingConnections?: GA4Connection[];
}

export interface GA4DashboardProps {
  connectionId: string;
  dateRange?: GA4DateRange;
  comparisonEnabled?: boolean;
  refreshInterval?: number;
}

export interface UserJourneyVisualizerProps {
  connectionId: string;
  dateRange?: GA4DateRange;
  filters?: GA4Filter[];
  maxPathLength?: number;
  minSessionCount?: number;
}

export interface ConversionFunnelBuilderProps {
  connectionId: string;
  funnel?: GA4Funnel;
  onSave?: (funnel: GA4Funnel) => void;
  onCancel?: () => void;
  mode?: 'create' | 'edit' | 'view';
}

// ============================================================================
// Hook Return Types
// ============================================================================

export interface UseGA4ConnectionReturn {
  connection: GA4Connection | null;
  properties: GA4Property[];
  dataStreams: GA4DataStream[];
  isLoading: boolean;
  error: Error | null;
  connect: (config: GA4ConnectionConfig) => Promise<GA4Connection>;
  disconnect: () => Promise<void>;
  refresh: () => Promise<void>;
  updateConfig: (config: Partial<GA4ConnectionConfig>) => Promise<void>;
  testConnection: () => Promise<{ healthy: boolean; message?: string }>;
}

export interface UseGA4AnalyticsReturn {
  metrics: GA4Metrics | null;
  report: GA4Report | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  setDateRange: (range: GA4DateRange) => void;
  setDimensions: (dimensions: string[]) => void;
  setMetrics: (metrics: string[]) => void;
  setFilters: (filters: GA4Filter[]) => void;
  exportData: (format: 'csv' | 'xlsx' | 'json') => Promise<Blob>;
}

export interface UseGA4JourneysReturn {
  journeys: GA4UserJourney[];
  pathAnalysis: GA4PathAnalysis | null;
  sankeyData: GA4SankeyData | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  setFilters: (filters: GA4Filter[]) => void;
  setDateRange: (range: GA4DateRange) => void;
}

export interface UseGA4FunnelsReturn {
  funnels: GA4Funnel[];
  activeFunnel: GA4Funnel | null;
  isLoading: boolean;
  error: Error | null;
  createFunnel: (funnel: Omit<GA4Funnel, 'id' | 'createdAt' | 'updatedAt' | 'data'>) => Promise<GA4Funnel>;
  updateFunnel: (id: string, updates: Partial<GA4Funnel>) => Promise<GA4Funnel>;
  deleteFunnel: (id: string) => Promise<void>;
  selectFunnel: (id: string) => void;
  refreshFunnelData: (id: string) => Promise<void>;
  compareFunnel: (comparison: Partial<GA4FunnelComparison>) => Promise<GA4FunnelComparison>;
}

export interface UseGA4EventsReturn {
  events: GA4Event[];
  eventTracking: GA4EventTracking | null;
  conversionEvents: GA4ConversionEvent[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  trackEvent: (eventName: string, parameters?: Record<string, any>) => Promise<void>;
  markAsConversion: (eventName: string) => Promise<void>;
  unmarkConversion: (eventName: string) => Promise<void>;
}

// ============================================================================
// Constants
// ============================================================================

export const GA4_DATE_PRESETS: Record<string, GA4DateRange> = {
  today: { startDate: 'today', endDate: 'today', name: 'Today' },
  yesterday: { startDate: 'yesterday', endDate: 'yesterday', name: 'Yesterday' },
  last_7_days: { startDate: '7daysAgo', endDate: 'today', name: 'Last 7 days' },
  last_14_days: { startDate: '14daysAgo', endDate: 'today', name: 'Last 14 days' },
  last_28_days: { startDate: '28daysAgo', endDate: 'today', name: 'Last 28 days' },
  last_30_days: { startDate: '30daysAgo', endDate: 'today', name: 'Last 30 days' },
  last_90_days: { startDate: '90daysAgo', endDate: 'today', name: 'Last 90 days' },
  this_month: { startDate: 'thisMonth', endDate: 'today', name: 'This month' },
  last_month: { startDate: 'lastMonth', endDate: 'lastMonth', name: 'Last month' },
  this_year: { startDate: 'thisYear', endDate: 'today', name: 'This year' },
};

export const GA4_STANDARD_METRICS = [
  'activeUsers',
  'newUsers',
  'sessions',
  'screenPageViews',
  'eventCount',
  'conversions',
  'totalRevenue',
  'engagementRate',
  'bounceRate',
] as const;

export const GA4_STANDARD_DIMENSIONS = [
  'date',
  'country',
  'city',
  'deviceCategory',
  'pagePath',
  'sessionSource',
  'sessionMedium',
  'sessionCampaign',
  'eventName',
] as const;

export const GA4_CHANNEL_GROUPS = [
  'Direct',
  'Organic Search',
  'Paid Search',
  'Organic Social',
  'Paid Social',
  'Email',
  'Affiliates',
  'Referral',
  'Organic Shopping',
  'Paid Shopping',
  'Display',
  'Organic Video',
  'Paid Video',
  'SMS',
  'Audio',
  'Other',
  'Unassigned',
] as const;
