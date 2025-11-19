/**
 * Google Search Console Integration - Type Definitions
 *
 * Comprehensive types for GSC integration including:
 * - Connection management
 * - Performance metrics
 * - Index status
 * - Query analysis
 * - SERP appearance
 */

// ============================================================================
// Connection Types
// ============================================================================

export interface GSCConnection {
  id: string;
  tenantId: string;
  siteUrl: string;
  propertyType: 'domain' | 'url_prefix';
  isVerified: boolean;
  verificationMethod?: GSCVerificationMethod;
  permissionLevel: GSCPermissionLevel;
  connectedAt: string;
  lastSyncAt?: string;
  syncStatus: 'active' | 'paused' | 'error' | 'never_synced';
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  healthStatus: 'healthy' | 'degraded' | 'unhealthy';
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export type GSCVerificationMethod =
  | 'html_file'
  | 'html_tag'
  | 'google_analytics'
  | 'google_tag_manager'
  | 'dns_record'
  | 'domain_name_provider';

export type GSCPermissionLevel = 'owner' | 'full' | 'restricted';

export interface GSCConnectionConfig {
  siteUrl: string;
  propertyType: 'domain' | 'url_prefix';
  autoSync: boolean;
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  dimensions?: GSCDimension[];
  filters?: GSCFilter[];
}

// ============================================================================
// Performance Data Types
// ============================================================================

export interface GSCPerformanceData {
  date: string;
  query: string;
  page: string;
  country: string;
  device: GSCDevice;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  searchAppearance?: GSCSearchAppearance[];
}

export type GSCDevice = 'desktop' | 'mobile' | 'tablet';

export type GSCSearchAppearance =
  | 'organic'
  | 'amp_blue_link'
  | 'amp_story'
  | 'android_app'
  | 'discover'
  | 'google_news'
  | 'job_listing'
  | 'special_announcement'
  | 'video'
  | 'web_light_result'
  | 'top_stories';

export interface GSCPerformanceMetrics {
  totalClicks: number;
  totalImpressions: number;
  averageCTR: number;
  averagePosition: number;
  changeFromPrevious: {
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
  };
  topQueries: GSCTopQuery[];
  topPages: GSCTopPage[];
  deviceBreakdown: GSCDeviceBreakdown[];
  countryBreakdown: GSCCountryBreakdown[];
}

export interface GSCTopQuery {
  query: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  trend: 'up' | 'down' | 'stable';
  changePercent: number;
}

export interface GSCTopPage {
  page: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  trend: 'up' | 'down' | 'stable';
}

export interface GSCDeviceBreakdown {
  device: GSCDevice;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
  percentage: number;
}

export interface GSCCountryBreakdown {
  country: string;
  countryCode: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

// ============================================================================
// Index Status Types
// ============================================================================

export interface GSCIndexStatus {
  siteUrl: string;
  totalIndexed: number;
  totalPages: number;
  indexCoverage: number; // percentage
  errors: GSCIndexError[];
  warnings: GSCIndexWarning[];
  excluded: GSCIndexExclusion[];
  validPages: number;
  lastCrawledAt: string;
  crawlStats: GSCCrawlStats;
}

export interface GSCIndexError {
  type: string;
  url: string;
  count: number;
  firstDetected: string;
  lastCrawled: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  details?: string;
  exampleUrls?: string[];
}

export interface GSCIndexWarning {
  type: string;
  url: string;
  count: number;
  firstDetected: string;
  severity: 'medium' | 'low';
  details?: string;
}

export interface GSCIndexExclusion {
  reason: string;
  count: number;
  exampleUrls: string[];
}

export interface GSCCrawlStats {
  pagesPerDay: number;
  kbDownloadedPerDay: number;
  downloadTimeMs: number;
  robotsTxtStatus: 'accessible' | 'inaccessible' | 'error';
  lastCrawled: string;
  crawlRate: 'normal' | 'slow' | 'fast';
}

// ============================================================================
// Query Analysis Types
// ============================================================================

export interface GSCQueryAnalysis {
  query: string;
  metrics: GSCPerformanceMetrics;
  intent: 'informational' | 'navigational' | 'commercial' | 'transactional';
  seasonality?: GSCSeasonality;
  trends: GSCQueryTrend[];
  relatedQueries: GSCRelatedQuery[];
  rankingPages: GSCRankingPage[];
  competitors: GSCCompetitor[];
}

export interface GSCSeasonality {
  isSeasonalQuery: boolean;
  peakMonths?: number[];
  troughMonths?: number[];
  volatility: number;
}

export interface GSCQueryTrend {
  date: string;
  clicks: number;
  impressions: number;
  ctr: number;
  position: number;
}

export interface GSCRelatedQuery {
  query: string;
  similarity: number;
  clicks: number;
  impressions: number;
}

export interface GSCRankingPage {
  url: string;
  position: number;
  clicks: number;
  impressions: number;
  ctr: number;
  topPosition: number;
  averagePosition: number;
}

export interface GSCCompetitor {
  domain: string;
  estimatedPosition: number;
  estimatedTraffic: number;
}

// ============================================================================
// Sitemap & Robots Types
// ============================================================================

export interface GSCSitemap {
  siteUrl: string;
  sitemapUrl: string;
  type: 'sitemap' | 'sitemap_index' | 'rss' | 'atom';
  isPending: boolean;
  isSitemapsIndex: boolean;
  lastDownloaded: string;
  lastSubmitted: string;
  errors: number;
  warnings: number;
  urlsSubmitted: number;
  urlsIndexed: number;
  coverage: number; // percentage
}

export interface GSCRobotsTxt {
  siteUrl: string;
  robotsTxtUrl: string;
  isAccessible: boolean;
  lastFetched: string;
  content?: string;
  issues: GSCRobotsTxtIssue[];
}

export interface GSCRobotsTxtIssue {
  type: 'syntax_error' | 'fetch_error' | 'blocking_important_pages';
  severity: 'critical' | 'high' | 'medium' | 'low';
  description: string;
  affectedUrls?: string[];
}

// ============================================================================
// Mobile Usability Types
// ============================================================================

export interface GSCMobileUsability {
  siteUrl: string;
  issueSummary: GSCMobileIssue[];
  affectedPages: number;
  lastChecked: string;
}

export interface GSCMobileIssue {
  type:
    | 'mobile_viewport_not_set'
    | 'content_wider_than_screen'
    | 'small_font_size'
    | 'clickable_elements_too_close';
  severity: 'critical' | 'high' | 'medium' | 'low';
  affectedPages: number;
  exampleUrls: string[];
  description: string;
  howToFix: string;
}

// ============================================================================
// Structured Data Types
// ============================================================================

export interface GSCStructuredData {
  siteUrl: string;
  schemas: GSCSchema[];
  errors: number;
  warnings: number;
  validItems: number;
  lastChecked: string;
}

export interface GSCSchema {
  type: string;
  itemsWithErrors: number;
  itemsWithWarnings: number;
  validItems: number;
  exampleUrls: string[];
  issues?: GSCSchemaIssue[];
}

export interface GSCSchemaIssue {
  severity: 'error' | 'warning';
  property: string;
  message: string;
  exampleUrls: string[];
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GSCApiRequest {
  siteUrl: string;
  startDate: string;
  endDate: string;
  dimensions?: GSCDimension[];
  filters?: GSCFilter[];
  dimensionFilterGroups?: GSCDimensionFilterGroup[];
  aggregationType?: 'auto' | 'byPage' | 'byProperty';
  rowLimit?: number;
  startRow?: number;
}

export type GSCDimension = 'query' | 'page' | 'country' | 'device' | 'searchAppearance' | 'date';

export interface GSCFilter {
  dimension: GSCDimension;
  operator: 'equals' | 'notEquals' | 'contains' | 'notContains' | 'includingRegex' | 'excludingRegex';
  expression: string;
}

export interface GSCDimensionFilterGroup {
  groupType: 'and';
  filters: GSCFilter[];
}

export interface GSCApiResponse {
  rows: GSCPerformanceData[];
  responseAggregationType: string;
}

// ============================================================================
// Sync & Webhook Types
// ============================================================================

export interface GSCSyncJob {
  id: string;
  connectionId: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  recordsSynced: number;
  errors: GSCSyncError[];
  metadata?: {
    dateRange: { start: string; end: string };
    dimensions: GSCDimension[];
  };
}

export interface GSCSyncError {
  code: string;
  message: string;
  timestamp: string;
  retryable: boolean;
}

export interface GSCWebhookEvent {
  eventType: 'index_status_changed' | 'performance_spike' | 'error_detected' | 'ranking_change';
  siteUrl: string;
  timestamp: string;
  data: any;
  severity: 'info' | 'warning' | 'critical';
}

// ============================================================================
// UI Component Props
// ============================================================================

export interface GSCConnectionWizardProps {
  onComplete: (connection: GSCConnection) => void;
  onCancel: () => void;
  existingConnections?: GSCConnection[];
}

export interface GSCPerformanceDashboardProps {
  connectionId: string;
  dateRange?: { start: string; end: string };
  comparisonEnabled?: boolean;
  refreshInterval?: number;
}

export interface GSCIndexStatusMonitorProps {
  connectionId: string;
  autoRefresh?: boolean;
  showDetailedErrors?: boolean;
}

export interface GSCQueryAnalyzerProps {
  connectionId: string;
  query?: string;
  onQuerySelect?: (query: string) => void;
}

// ============================================================================
// Hook Return Types
// ============================================================================

export interface UseGSCConnectionReturn {
  connection: GSCConnection | null;
  isLoading: boolean;
  error: Error | null;
  connect: (config: GSCConnectionConfig) => Promise<void>;
  disconnect: () => Promise<void>;
  refresh: () => Promise<void>;
  updateConfig: (config: Partial<GSCConnectionConfig>) => Promise<void>;
}

export interface UseGSCPerformanceReturn {
  data: GSCPerformanceMetrics | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  setDateRange: (range: { start: string; end: string }) => void;
  setFilters: (filters: GSCFilter[]) => void;
}

export interface UseGSCIndexStatusReturn {
  status: GSCIndexStatus | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  requestIndexing: (urls: string[]) => Promise<void>;
}

// ============================================================================
// Utility Types
// ============================================================================

export interface GSCDateRange {
  start: string;
  end: string;
  label?: string;
}

export const GSC_DATE_PRESETS: Record<string, GSCDateRange> = {
  last_7_days: { start: '-7d', end: 'today', label: 'Last 7 days' },
  last_28_days: { start: '-28d', end: 'today', label: 'Last 28 days' },
  last_3_months: { start: '-3m', end: 'today', label: 'Last 3 months' },
  last_6_months: { start: '-6m', end: 'today', label: 'Last 6 months' },
  last_12_months: { start: '-12m', end: 'today', label: 'Last 12 months' },
  last_16_months: { start: '-16m', end: 'today', label: 'Last 16 months' }, // GSC limit
};

export interface GSCMetricConfig {
  metric: 'clicks' | 'impressions' | 'ctr' | 'position';
  label: string;
  format: 'number' | 'percent' | 'decimal';
  color: string;
  icon: string;
}

export const GSC_METRICS: Record<string, GSCMetricConfig> = {
  clicks: {
    metric: 'clicks',
    label: 'Total Clicks',
    format: 'number',
    color: '#3b82f6',
    icon: 'mouse-pointer-click',
  },
  impressions: {
    metric: 'impressions',
    label: 'Total Impressions',
    format: 'number',
    color: '#8b5cf6',
    icon: 'eye',
  },
  ctr: {
    metric: 'ctr',
    label: 'Average CTR',
    format: 'percent',
    color: '#10b981',
    icon: 'trending-up',
  },
  position: {
    metric: 'position',
    label: 'Average Position',
    format: 'decimal',
    color: '#f59e0b',
    icon: 'hash',
  },
};
