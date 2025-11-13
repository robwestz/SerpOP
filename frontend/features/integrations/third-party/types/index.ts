/**
 * Third-Party Integrations - Type Definitions
 *
 * Unified types for third-party SEO tool integrations:
 * - Ahrefs: Backlink analysis, domain rating, keyword difficulty
 * - SEMrush: Keyword research, competitor analysis, site audit
 * - Moz: Domain authority, link metrics, keyword difficulty
 *
 * Features:
 * - Unified API interface
 * - Quota management
 * - Cost tracking
 * - Failover configuration
 * - Data normalization
 */

// ============================================================================
// Base Integration Types
// ============================================================================

export type ThirdPartyProvider = 'ahrefs' | 'semrush' | 'moz';

export interface ThirdPartyConnection {
  id: string;
  tenantId: string;
  provider: ThirdPartyProvider;
  apiKey: string;
  isActive: boolean;
  isPrimary: boolean;
  connectedAt: string;
  lastUsedAt?: string;
  quotaInfo: QuotaInfo;
  costTracking: CostTracking;
  healthStatus: 'healthy' | 'degraded' | 'unhealthy' | 'quota_exceeded';
  errorMessage?: string;
  metadata?: Record<string, any>;
}

export interface ThirdPartyConnectionConfig {
  provider: ThirdPartyProvider;
  apiKey: string;
  isPrimary?: boolean;
  enableCostTracking?: boolean;
  enableQuotaAlerts?: boolean;
  quotaAlertThreshold?: number; // percentage
  failoverEnabled?: boolean;
  failoverPriority?: number;
}

// ============================================================================
// Quota Management Types
// ============================================================================

export interface QuotaInfo {
  provider: ThirdPartyProvider;
  planType: string;
  quotaType: 'api_calls' | 'credits' | 'rows' | 'requests';
  quotaLimit: number;
  quotaUsed: number;
  quotaRemaining: number;
  quotaPercentUsed: number;
  resetDate?: string;
  resetPeriod: 'hourly' | 'daily' | 'monthly' | 'yearly';
  isUnlimited: boolean;
  warningThreshold: number;
  criticalThreshold: number;
  lastUpdated: string;
}

export interface QuotaUsage {
  provider: ThirdPartyProvider;
  endpoint: string;
  timestamp: string;
  quotaConsumed: number;
  requestDetails?: {
    url: string;
    method: string;
    responseTime: number;
    statusCode: number;
  };
}

export interface QuotaAlert {
  id: string;
  provider: ThirdPartyProvider;
  alertType: 'warning' | 'critical' | 'exceeded';
  message: string;
  quotaPercentUsed: number;
  triggeredAt: string;
  acknowledged: boolean;
}

// ============================================================================
// Cost Tracking Types
// ============================================================================

export interface CostTracking {
  provider: ThirdPartyProvider;
  totalSpend: number;
  currency: string;
  costPerApiCall: number;
  apiCallsThisMonth: number;
  estimatedMonthlySpend: number;
  costBreakdown: CostBreakdownEntry[];
  lastCalculated: string;
}

export interface CostBreakdownEntry {
  date: string;
  endpoint: string;
  apiCalls: number;
  cost: number;
  description?: string;
}

export interface CostReport {
  provider: ThirdPartyProvider;
  period: { start: string; end: string };
  totalCost: number;
  totalApiCalls: number;
  averageCostPerCall: number;
  breakdown: CostBreakdownEntry[];
  projectedCost?: number;
  budgetStatus?: 'under' | 'on_track' | 'over';
}

// ============================================================================
// Failover Configuration Types
// ============================================================================

export interface FailoverConfig {
  enabled: boolean;
  primaryProvider: ThirdPartyProvider;
  fallbackProviders: FailoverProvider[];
  triggerConditions: FailoverTrigger[];
  autoRecovery: boolean;
  notifyOnFailover: boolean;
}

export interface FailoverProvider {
  provider: ThirdPartyProvider;
  priority: number;
  enabled: boolean;
  conditions?: FailoverCondition[];
}

export interface FailoverTrigger {
  type: 'quota_exceeded' | 'rate_limit' | 'error_threshold' | 'response_time';
  threshold?: number;
  duration?: number; // seconds
}

export interface FailoverCondition {
  type: 'quota_available' | 'health_status' | 'response_time';
  value: any;
}

export interface FailoverEvent {
  id: string;
  timestamp: string;
  fromProvider: ThirdPartyProvider;
  toProvider: ThirdPartyProvider;
  reason: string;
  triggerType: FailoverTrigger['type'];
  autoRecovered: boolean;
  recoveredAt?: string;
}

// ============================================================================
// Ahrefs-Specific Types
// ============================================================================

export interface AhrefsConnection extends Omit<ThirdPartyConnection, 'provider'> {
  provider: 'ahrefs';
  limitsPerMinute: number;
  limitsPerMonth: number;
}

export interface AhrefsDomainMetrics {
  target: string;
  domainRating: number; // 0-100
  ahrefsRank: number;
  backlinks: number;
  referringDomains: number;
  dofollow: number;
  nofollow: number;
  organicKeywords: number;
  organicTraffic: number;
  organicValue: number;
  firstSeen: string;
  lastSeen: string;
}

export interface AhrefsBacklinkData {
  urlFrom: string;
  urlTo: string;
  anchorText: string;
  domainRating: number;
  urlRating: number;
  isDofollow: boolean;
  isNofollow: boolean;
  isSponsored: boolean;
  isUgc: boolean;
  firstSeen: string;
  lastSeen: string;
  linkType: 'text' | 'image' | 'redirect' | 'frame';
  trafficDomain: number;
}

export interface AhrefsKeywordData {
  keyword: string;
  volume: number;
  keywordDifficulty: number; // 0-100
  cpc: number;
  parentKeyword?: string;
  trafficPotential: number;
  globalVolume: number;
  clicksPerSearch: number;
  returnRate: number;
  serp: AhrefsSerpFeature[];
}

export interface AhrefsSerpFeature {
  type: string;
  url: string;
  position: number;
  domainRating: number;
  urlRating: number;
  backlinks: number;
  referringDomains: number;
  organicTraffic: number;
}

// ============================================================================
// SEMrush-Specific Types
// ============================================================================

export interface SEMrushConnection extends Omit<ThirdPartyConnection, 'provider'> {
  provider: 'semrush';
  unitsLimit: number;
  unitsUsed: number;
}

export interface SEMrushDomainMetrics {
  domain: string;
  organicKeywords: number;
  organicTraffic: number;
  organicCost: number;
  adwordsKeywords: number;
  adwordsTraffic: number;
  adwordsCost: number;
  authorityScore: number; // 0-100
  backlinks: number;
  referringDomains: number;
  referringIPs: number;
  lastUpdate: string;
}

export interface SEMrushKeywordData {
  keyword: string;
  volume: number;
  keywordDifficulty: number; // 0-100
  cpc: number;
  competition: number; // 0-1
  numberOfResults: number;
  trend: number[];
  intent: 'informational' | 'navigational' | 'commercial' | 'transactional';
  serpFeatures: string[];
}

export interface SEMrushCompetitorData {
  domain: string;
  competitionLevel: number; // 0-1
  commonKeywords: number;
  organicKeywords: number;
  organicTraffic: number;
  adwordsKeywords: number;
  adwordsTraffic: number;
  competitorRelevance: number;
}

export interface SEMrushBacklinkData {
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  externalLinks: number;
  internalLinks: number;
  sourceTitle: string;
  lastSeen: string;
  firstSeen: string;
  linkType: 'text' | 'image' | 'form' | 'frame';
  isNofollow: boolean;
  isSponsored: boolean;
  isUgc: boolean;
  authorityScore: number;
}

// ============================================================================
// Moz-Specific Types
// ============================================================================

export interface MozConnection extends Omit<ThirdPartyConnection, 'provider'> {
  provider: 'moz';
  rowsLimit: number;
  rowsUsed: number;
}

export interface MozDomainMetrics {
  url: string;
  domainAuthority: number; // 1-100
  pageAuthority: number; // 1-100
  spam Score: number; // 0-17
  linkingRootDomains: number;
  externalLinks: number;
  mozRank: number;
  mozTrust: number;
  lastCrawled: string;
}

export interface MozLinkData {
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  domainAuthority: number;
  pageAuthority: number;
  spamScore: number;
  linkType: 'followed' | 'nofollowed';
  linkStatus: 'live' | 'lost' | 'broken';
  firstSeen: string;
  lastSeen: string;
}

export interface MozKeywordData {
  keyword: string;
  volume: number;
  difficulty: number; // 0-100
  opportunity: number; // 0-100
  potential: number; // volume * opportunity / difficulty
  ctr: number;
}

export interface MozRankTracking {
  keyword: string;
  url: string;
  searchEngine: string;
  location: string;
  rank: number;
  previousRank?: number;
  rankChange?: number;
  searchVolume: number;
  difficulty: number;
  trackedSince: string;
  lastChecked: string;
}

// ============================================================================
// Unified Data Types
// ============================================================================

export interface UnifiedDomainMetrics {
  domain: string;
  provider: ThirdPartyProvider;
  authority: number; // Normalized 0-100 (DA for Moz, DR for Ahrefs, AS for SEMrush)
  backlinks: number;
  referringDomains: number;
  organicKeywords: number;
  organicTraffic: number;
  lastUpdated: string;
  raw?: AhrefsDomainMetrics | SEMrushDomainMetrics | MozDomainMetrics;
}

export interface UnifiedKeywordData {
  keyword: string;
  provider: ThirdPartyProvider;
  volume: number;
  difficulty: number; // Normalized 0-100
  cpc?: number;
  competition?: number;
  intent?: string;
  trend?: number[];
  lastUpdated: string;
  raw?: AhrefsKeywordData | SEMrushKeywordData | MozKeywordData;
}

export interface UnifiedBacklinkData {
  provider: ThirdPartyProvider;
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  authority: number; // Source domain authority
  linkType: 'dofollow' | 'nofollow' | 'sponsored' | 'ugc';
  firstSeen: string;
  lastSeen: string;
  status: 'live' | 'lost' | 'broken';
  raw?: AhrefsBacklinkData | SEMrushBacklinkData | MozLinkData;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface ThirdPartyApiRequest {
  provider: ThirdPartyProvider;
  endpoint: string;
  params?: Record<string, any>;
  estimatedQuota?: number;
  priority?: 'low' | 'normal' | 'high';
  useFailover?: boolean;
  cacheResult?: boolean;
  cacheTTL?: number; // seconds
}

export interface ThirdPartyApiResponse<T = any> {
  provider: ThirdPartyProvider;
  data: T;
  quotaUsed: number;
  cost: number;
  responseTime: number;
  cached: boolean;
  cacheExpiry?: string;
  metadata?: {
    rateLimit?: {
      limit: number;
      remaining: number;
      reset: string;
    };
  };
}

// ============================================================================
// Data Sync Types
// ============================================================================

export interface ThirdPartySyncJob {
  id: string;
  provider: ThirdPartyProvider;
  syncType: 'domain_metrics' | 'backlinks' | 'keywords' | 'competitors';
  status: 'pending' | 'running' | 'completed' | 'failed';
  target: string;
  startedAt: string;
  completedAt?: string;
  recordsSynced: number;
  quotaUsed: number;
  cost: number;
  errors: SyncError[];
}

export interface SyncError {
  code: string;
  message: string;
  timestamp: string;
  retryable: boolean;
  provider: ThirdPartyProvider;
}

export interface SyncSchedule {
  id: string;
  provider: ThirdPartyProvider;
  syncType: string;
  frequency: 'hourly' | 'daily' | 'weekly' | 'monthly';
  enabled: boolean;
  lastRun?: string;
  nextRun: string;
  quotaBudget?: number;
  costBudget?: number;
}

// ============================================================================
// UI Component Props
// ============================================================================

export interface ThirdPartyHubProps {
  onConnectionAdd?: (connection: ThirdPartyConnection) => void;
  onConnectionRemove?: (connectionId: string) => void;
}

export interface AhrefsIntegrationProps {
  connectionId?: string;
  onConfigChange?: (config: Partial<ThirdPartyConnectionConfig>) => void;
}

export interface SEMrushIntegrationProps {
  connectionId?: string;
  onConfigChange?: (config: Partial<ThirdPartyConnectionConfig>) => void;
}

export interface MozIntegrationProps {
  connectionId?: string;
  onConfigChange?: (config: Partial<ThirdPartyConnectionConfig>) => void;
}

export interface CostTrackerProps {
  providers?: ThirdPartyProvider[];
  dateRange?: { start: string; end: string };
  budgetLimit?: number;
}

// ============================================================================
// Hook Return Types
// ============================================================================

export interface UseThirdPartyIntegrationsReturn {
  connections: ThirdPartyConnection[];
  isLoading: boolean;
  error: Error | null;
  addConnection: (config: ThirdPartyConnectionConfig) => Promise<ThirdPartyConnection>;
  removeConnection: (connectionId: string) => Promise<void>;
  updateConnection: (
    connectionId: string,
    updates: Partial<ThirdPartyConnectionConfig>
  ) => Promise<ThirdPartyConnection>;
  testConnection: (connectionId: string) => Promise<{ success: boolean; message?: string }>;
  refetch: () => Promise<void>;
}

export interface UseThirdPartyDataReturn<T = any> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  quotaUsed: number;
  cost: number;
  provider: ThirdPartyProvider;
}

// ============================================================================
// Utility Types
// ============================================================================

export interface ProviderCapabilities {
  provider: ThirdPartyProvider;
  features: {
    domainMetrics: boolean;
    backlinks: boolean;
    keywords: boolean;
    competitors: boolean;
    rankTracking: boolean;
    siteAudit: boolean;
    historicalData: boolean;
  };
  dataFreshness: string; // e.g., "real-time", "daily", "weekly"
  accuracy: 'high' | 'medium' | 'low';
  coverage: {
    databases: number;
    countries: number;
    languages: number;
  };
}

export interface ProviderComparison {
  metric: string;
  ahrefs?: number | string;
  semrush?: number | string;
  moz?: number | string;
  bestProvider?: ThirdPartyProvider;
}

export const PROVIDER_INFO: Record<ThirdPartyProvider, ProviderCapabilities> = {
  ahrefs: {
    provider: 'ahrefs',
    features: {
      domainMetrics: true,
      backlinks: true,
      keywords: true,
      competitors: true,
      rankTracking: true,
      siteAudit: true,
      historicalData: true,
    },
    dataFreshness: '15 minutes',
    accuracy: 'high',
    coverage: {
      databases: 150,
      countries: 170,
      languages: 50,
    },
  },
  semrush: {
    provider: 'semrush',
    features: {
      domainMetrics: true,
      backlinks: true,
      keywords: true,
      competitors: true,
      rankTracking: true,
      siteAudit: true,
      historicalData: true,
    },
    dataFreshness: 'daily',
    accuracy: 'high',
    coverage: {
      databases: 140,
      countries: 130,
      languages: 20,
    },
  },
  moz: {
    provider: 'moz',
    features: {
      domainMetrics: true,
      backlinks: true,
      keywords: true,
      competitors: true,
      rankTracking: true,
      siteAudit: false,
      historicalData: true,
    },
    dataFreshness: 'daily',
    accuracy: 'medium',
    coverage: {
      databases: 40,
      countries: 50,
      languages: 10,
    },
  },
};
