/**
 * Google Ads Integration - Type Definitions
 *
 * Comprehensive types for Google Ads integration including:
 * - Connection management
 * - Campaign data structures
 * - Ad group and keyword types
 * - Quality score tracking
 * - PPC vs Organic comparison
 * - Bidding and performance metrics
 */

// ============================================================================
// Connection Types
// ============================================================================

export interface GoogleAdsConnection {
  id: string;
  tenantId: string;
  customerId: string;
  customerName: string;
  accountName: string;
  currency: string;
  timezone: string;
  isManagerAccount: boolean;
  managerCustomerId?: string;
  permissionLevel: GoogleAdsPermissionLevel;
  connectedAt: string;
  lastSyncAt?: string;
  syncStatus: 'active' | 'paused' | 'error' | 'never_synced';
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  healthStatus: 'healthy' | 'degraded' | 'unhealthy';
  errorMessage?: string;
  linkedGSCProperties?: string[];
  metadata?: Record<string, any>;
}

export type GoogleAdsPermissionLevel = 'admin' | 'standard' | 'read_only' | 'email_only';

export interface GoogleAdsConnectionConfig {
  customerId: string;
  autoSync: boolean;
  syncFrequency: 'realtime' | 'hourly' | 'daily';
  includedCampaigns?: string[];
  excludedCampaigns?: string[];
  trackConversions: boolean;
  linkToGSC?: boolean;
}

export interface GoogleAdsOAuthConfig {
  clientId: string;
  redirectUri: string;
  scope: string[];
  accessType: 'online' | 'offline';
  prompt: 'none' | 'consent' | 'select_account';
}

// ============================================================================
// Campaign Types
// ============================================================================

export interface GoogleAdsCampaign {
  id: string;
  customerId: string;
  name: string;
  status: CampaignStatus;
  type: CampaignType;
  advertisingChannelType: AdvertisingChannelType;
  advertisingChannelSubType?: string;
  budget: CampaignBudget;
  biddingStrategy: BiddingStrategy;
  targetSettings: TargetSettings;
  startDate: string;
  endDate?: string;
  servingStatus: ServingStatus;
  metrics: CampaignMetrics;
  settings?: CampaignSettings;
}

export type CampaignStatus = 'enabled' | 'paused' | 'removed';

export type CampaignType =
  | 'search'
  | 'display'
  | 'shopping'
  | 'video'
  | 'discovery'
  | 'smart'
  | 'performance_max'
  | 'app'
  | 'local';

export type AdvertisingChannelType =
  | 'SEARCH'
  | 'DISPLAY'
  | 'SHOPPING'
  | 'VIDEO'
  | 'DISCOVERY'
  | 'MULTI_CHANNEL'
  | 'LOCAL'
  | 'SMART'
  | 'PERFORMANCE_MAX';

export type ServingStatus =
  | 'serving'
  | 'none'
  | 'ended'
  | 'pending'
  | 'suspended'
  | 'not_eligible';

export interface CampaignBudget {
  id: string;
  name: string;
  amountMicros: number;
  deliveryMethod: 'standard' | 'accelerated';
  period: 'daily' | 'custom' | 'fixed_daily';
  totalAmountMicros?: number;
  isShared: boolean;
  recommendedBudgetMicros?: number;
}

export interface BiddingStrategy {
  type: BiddingStrategyType;
  targetCpa?: number;
  targetRoas?: number;
  targetImpressionShare?: TargetImpressionShareConfig;
  maxCpc?: number;
  enhancedCpc?: boolean;
  portfolioBiddingStrategy?: PortfolioBiddingStrategy;
}

export type BiddingStrategyType =
  | 'manual_cpc'
  | 'manual_cpm'
  | 'manual_cpv'
  | 'target_cpa'
  | 'target_roas'
  | 'maximize_conversions'
  | 'maximize_conversion_value'
  | 'target_impression_share'
  | 'target_spend'
  | 'commission';

export interface TargetImpressionShareConfig {
  location: 'anywhere' | 'top_of_page' | 'absolute_top_of_page';
  percent: number;
  maxCpcMicros?: number;
}

export interface PortfolioBiddingStrategy {
  id: string;
  name: string;
  type: BiddingStrategyType;
  campaignCount: number;
}

export interface TargetSettings {
  targetLocations: LocationTarget[];
  excludedLocations?: LocationTarget[];
  languages: string[];
  devices?: DeviceTarget[];
  audiences?: AudienceTarget[];
  demographics?: DemographicTarget;
}

export interface LocationTarget {
  id: string;
  name: string;
  targetType: 'country' | 'region' | 'city' | 'postal_code' | 'dma' | 'airport';
  canonicalName: string;
}

export interface DeviceTarget {
  type: 'mobile' | 'desktop' | 'tablet' | 'connected_tv';
  bidModifier: number;
}

export interface AudienceTarget {
  id: string;
  name: string;
  type: 'affinity' | 'in_market' | 'custom' | 'remarketing' | 'similar';
  size?: number;
  bidModifier?: number;
}

export interface DemographicTarget {
  ageRanges?: string[];
  genders?: string[];
  householdIncome?: string[];
  parentalStatus?: string[];
}

export interface CampaignSettings {
  networkSettings: NetworkSettings;
  geoTargetType?: 'area_of_interest' | 'location_of_presence';
  negativeKeywordLists?: string[];
  trackingTemplate?: string;
  urlCustomParameters?: Record<string, string>;
  finalUrlSuffix?: string;
}

export interface NetworkSettings {
  targetGoogleSearch: boolean;
  targetSearchNetwork: boolean;
  targetContentNetwork: boolean;
  targetPartnerSearchNetwork: boolean;
}

// ============================================================================
// Ad Group Types
// ============================================================================

export interface GoogleAdsAdGroup {
  id: string;
  campaignId: string;
  name: string;
  status: CampaignStatus;
  type: AdGroupType;
  cpcBidMicros?: number;
  cpmBidMicros?: number;
  cpvBidMicros?: number;
  targetCpaMicros?: number;
  targetRoas?: number;
  effectiveTargetCpaMicros?: number;
  effectiveTargetRoas?: number;
  metrics: AdGroupMetrics;
  urlCustomParameters?: Record<string, string>;
}

export type AdGroupType =
  | 'search_standard'
  | 'display_standard'
  | 'shopping_product_ads'
  | 'shopping_smart_ads'
  | 'video_bumper'
  | 'video_true_view_in_display'
  | 'video_true_view_in_stream'
  | 'video_non_skippable'
  | 'video_outstream'
  | 'hotel_ads';

export interface AdGroupMetrics {
  impressions: number;
  clicks: number;
  cost: number;
  conversions: number;
  conversionValue: number;
  ctr: number;
  averageCpc: number;
  averageCpm: number;
  costPerConversion: number;
  conversionRate: number;
  roas: number;
  impressionShare: number;
  lostImpressionShareBudget: number;
  lostImpressionShareRank: number;
  qualityScore?: number;
}

// ============================================================================
// Keyword Types
// ============================================================================

export interface GoogleAdsKeyword {
  id: string;
  adGroupId: string;
  campaignId: string;
  text: string;
  matchType: KeywordMatchType;
  status: CampaignStatus;
  finalUrls: string[];
  cpcBidMicros?: number;
  firstPageCpcMicros?: number;
  topOfPageCpcMicros?: number;
  qualityScore: QualityScore;
  metrics: KeywordMetrics;
  urlCustomParameters?: Record<string, string>;
  trackingTemplate?: string;
}

export type KeywordMatchType = 'exact' | 'phrase' | 'broad' | 'negative_exact' | 'negative_phrase';

export interface QualityScore {
  score: number; // 1-10
  adRelevance: QualityScoreComponent;
  landingPageExperience: QualityScoreComponent;
  expectedCtr: QualityScoreComponent;
  historicalInfo?: QualityScoreHistoricalInfo;
}

export type QualityScoreComponent = 'below_average' | 'average' | 'above_average';

export interface QualityScoreHistoricalInfo {
  history: Array<{
    date: string;
    score: number;
    adRelevance: QualityScoreComponent;
    landingPageExperience: QualityScoreComponent;
    expectedCtr: QualityScoreComponent;
  }>;
  averageScore: number;
  trend: 'improving' | 'stable' | 'declining';
}

export interface KeywordMetrics extends AdGroupMetrics {
  searchAbsoluteTopImpressionShare: number;
  searchTopImpressionShare: number;
  searchImpressionShare: number;
  searchRankLostAbsoluteTopImpressionShare: number;
  searchRankLostTopImpressionShare: number;
  searchBudgetLostAbsoluteTopImpressionShare: number;
  searchBudgetLostTopImpressionShare: number;
  historicalQualityScore?: number[];
}

// ============================================================================
// Ad Types
// ============================================================================

export interface GoogleAd {
  id: string;
  adGroupId: string;
  campaignId: string;
  type: AdType;
  status: CampaignStatus;
  name?: string;
  finalUrls: string[];
  finalMobileUrls?: string[];
  trackingUrlTemplate?: string;
  urlCustomParameters?: Record<string, string>;
  adStrength?: AdStrength;
  content: AdContent;
  metrics: AdMetrics;
}

export type AdType =
  | 'text_ad'
  | 'expanded_text_ad'
  | 'responsive_search_ad'
  | 'display_ad'
  | 'responsive_display_ad'
  | 'image_ad'
  | 'video_ad'
  | 'shopping_product_ad'
  | 'app_ad'
  | 'call_only_ad'
  | 'local_ad';

export type AdStrength = 'poor' | 'average' | 'good' | 'excellent';

export type AdContent =
  | TextAdContent
  | ResponsiveSearchAdContent
  | DisplayAdContent
  | VideoAdContent;

export interface TextAdContent {
  type: 'text_ad';
  headline1: string;
  headline2?: string;
  headline3?: string;
  description1: string;
  description2?: string;
  path1?: string;
  path2?: string;
}

export interface ResponsiveSearchAdContent {
  type: 'responsive_search_ad';
  headlines: AdAsset[];
  descriptions: AdAsset[];
  path1?: string;
  path2?: string;
}

export interface DisplayAdContent {
  type: 'display_ad';
  marketingImage: MediaAsset;
  squareMarketingImage?: MediaAsset;
  logoImage?: MediaAsset;
  headlines: AdAsset[];
  descriptions: AdAsset[];
  businessName: string;
  callToAction?: string;
  pricePrefix?: string;
  promoText?: string;
}

export interface VideoAdContent {
  type: 'video_ad';
  videoId: string;
  videoUrl: string;
  thumbnailUrl?: string;
  companionBanner?: MediaAsset;
  headline: string;
  description?: string;
  callToAction?: string;
}

export interface AdAsset {
  text: string;
  pinPosition?: 'position_1' | 'position_2' | 'position_3';
  performanceLabel?: 'low' | 'good' | 'best';
}

export interface MediaAsset {
  id: string;
  url: string;
  width: number;
  height: number;
  mimeType: string;
  fileSize: number;
}

export interface AdMetrics extends AdGroupMetrics {
  videoViews?: number;
  videoQuartile25?: number;
  videoQuartile50?: number;
  videoQuartile75?: number;
  videoQuartile100?: number;
  interactionRate?: number;
  engagements?: number;
}

// ============================================================================
// Performance Metrics
// ============================================================================

export interface CampaignMetrics {
  impressions: number;
  clicks: number;
  cost: number;
  conversions: number;
  conversionValue: number;
  ctr: number;
  averageCpc: number;
  averageCpm: number;
  averageCpv?: number;
  costPerConversion: number;
  conversionRate: number;
  roas: number;
  valuePerConversion: number;
  allConversions: number;
  allConversionValue: number;
  viewThroughConversions?: number;
  interactionRate?: number;
  interactions?: number;
  engagements?: number;
  videoViews?: number;
  activeViewImpressions?: number;
  activeViewCpm?: number;
  activeViewCtr?: number;
  averagePosition?: number;
  searchImpressionShare?: number;
  searchAbsoluteTopImpressionShare?: number;
  searchTopImpressionShare?: number;
  searchBudgetLostImpressionShare?: number;
  searchRankLostImpressionShare?: number;
}

// ============================================================================
// PPC vs Organic Comparison Types
// ============================================================================

export interface PPCOrganicComparison {
  keyword: string;
  ppcData: PPCKeywordData;
  organicData: OrganicKeywordData;
  combined: CombinedKeywordData;
  recommendations: KeywordRecommendation[];
}

export interface PPCKeywordData {
  keyword: string;
  matchType: KeywordMatchType;
  status: CampaignStatus;
  impressions: number;
  clicks: number;
  cost: number;
  ctr: number;
  averageCpc: number;
  averagePosition: number;
  conversions: number;
  conversionValue: number;
  qualityScore: number;
  firstPageCpc: number;
  topOfPageCpc: number;
}

export interface OrganicKeywordData {
  keyword: string;
  url: string;
  position: number;
  impressions: number;
  clicks: number;
  ctr: number;
  trend: 'up' | 'down' | 'stable';
  changePercent: number;
  searchVolume?: number;
  difficulty?: number;
}

export interface CombinedKeywordData {
  totalClicks: number;
  totalImpressions: number;
  totalCost: number;
  blendedCtr: number;
  organicPercentage: number;
  ppcPercentage: number;
  totalRevenue: number;
  blendedRoi: number;
  cannibalizationScore: number; // 0-100, higher = more cannibalization
}

export interface KeywordRecommendation {
  type: 'bid_adjustment' | 'pause_ppc' | 'increase_budget' | 'improve_organic' | 'no_action';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  expectedImpact: {
    costChange?: number;
    clickChange?: number;
    revenueChange?: number;
  };
  actionUrl?: string;
}

// ============================================================================
// Export and Reporting Types
// ============================================================================

export interface GoogleAdsReport {
  id: string;
  name: string;
  type: GoogleAdsReportType;
  dateRange: DateRangeConfig;
  filters: GoogleAdsFilter[];
  columns: GoogleAdsColumn[];
  generatedAt: string;
  format: 'csv' | 'excel' | 'pdf' | 'json';
  downloadUrl?: string;
}

export type GoogleAdsReportType =
  | 'campaign_performance'
  | 'ad_group_performance'
  | 'keyword_performance'
  | 'ad_performance'
  | 'search_terms'
  | 'placement'
  | 'geographic'
  | 'age_gender'
  | 'device'
  | 'time_of_day'
  | 'shopping_performance'
  | 'video_performance'
  | 'conversion_tracking'
  | 'budget_report';

export interface DateRangeConfig {
  type: 'preset' | 'custom';
  preset?: 'today' | 'yesterday' | 'last_7_days' | 'last_30_days' | 'last_month' | 'this_month' | 'all_time';
  startDate?: string;
  endDate?: string;
  comparisonEnabled?: boolean;
  comparisonStartDate?: string;
  comparisonEndDate?: string;
}

export interface GoogleAdsFilter {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'not_contains' | 'greater_than' | 'less_than' | 'in' | 'not_in';
  value: string | number | string[] | number[];
}

export interface GoogleAdsColumn {
  field: string;
  label: string;
  format: 'string' | 'number' | 'currency' | 'percent' | 'date';
  sortable: boolean;
}

// ============================================================================
// API Request/Response Types
// ============================================================================

export interface GoogleAdsApiRequest {
  customerId: string;
  query: string;
  pageSize?: number;
  pageToken?: string;
  validateOnly?: boolean;
  summaryRowSetting?: 'no_summary_row' | 'summary_row_with_results' | 'summary_row_only';
}

export interface GoogleAdsApiResponse<T = any> {
  results: T[];
  totalResultsCount: number;
  nextPageToken?: string;
  fieldMask?: string;
  summaryRow?: any;
}

// ============================================================================
// Conversion Tracking Types
// ============================================================================

export interface ConversionAction {
  id: string;
  name: string;
  type: ConversionActionType;
  category: ConversionActionCategory;
  status: 'enabled' | 'removed';
  includeInConversionsMetric: boolean;
  countingType: 'one_per_click' | 'many_per_click';
  attributionModel: AttributionModel;
  clickThroughLookbackWindowDays: number;
  viewThroughLookbackWindowDays: number;
  valueSettings?: ConversionValueSettings;
}

export type ConversionActionType =
  | 'webpage'
  | 'app_install'
  | 'phone_call'
  | 'import'
  | 'store_visit'
  | 'firebase'
  | 'third_party_app_analytics'
  | 'upload';

export type ConversionActionCategory =
  | 'default'
  | 'page_view'
  | 'purchase'
  | 'signup'
  | 'lead'
  | 'download'
  | 'add_to_cart'
  | 'begin_checkout'
  | 'subscribe'
  | 'get_directions'
  | 'outbound_click'
  | 'contact'
  | 'engagement'
  | 'store_visit'
  | 'store_sale';

export type AttributionModel =
  | 'external'
  | 'google_ads_last_click'
  | 'google_search_attribution_first_click'
  | 'google_search_attribution_linear'
  | 'google_search_attribution_time_decay'
  | 'google_search_attribution_position_based'
  | 'google_search_attribution_data_driven';

export interface ConversionValueSettings {
  defaultValue?: number;
  defaultCurrencyCode?: string;
  alwaysUseDefaultValue: boolean;
}

// ============================================================================
// Hook Return Types
// ============================================================================

export interface UseGoogleAdsConnectionReturn {
  connection: GoogleAdsConnection | null;
  isLoading: boolean;
  error: Error | null;
  connect: (config: GoogleAdsConnectionConfig) => Promise<void>;
  disconnect: () => Promise<void>;
  refresh: () => Promise<void>;
  updateConfig: (config: Partial<GoogleAdsConnectionConfig>) => Promise<void>;
  initiateOAuth: () => Promise<string>;
}

export interface UseGoogleAdsCampaignsReturn {
  campaigns: GoogleAdsCampaign[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  getCampaign: (id: string) => GoogleAdsCampaign | undefined;
  updateCampaign: (id: string, updates: Partial<GoogleAdsCampaign>) => Promise<void>;
}

export interface UsePPCOrganicComparisonReturn {
  comparisons: PPCOrganicComparison[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  getComparison: (keyword: string) => PPCOrganicComparison | undefined;
  exportData: (format: 'csv' | 'excel') => Promise<void>;
}

// ============================================================================
// UI Component Props
// ============================================================================

export interface GoogleAdsConnectProps {
  onComplete: (connection: GoogleAdsConnection) => void;
  onCancel: () => void;
  existingConnections?: GoogleAdsConnection[];
}

export interface PPCvsOrganicComparisonProps {
  connectionId: string;
  gscConnectionId?: string;
  dateRange?: DateRangeConfig;
  keywords?: string[];
  autoRefresh?: boolean;
}

export interface AdPerformanceDashboardProps {
  connectionId: string;
  campaignIds?: string[];
  dateRange?: DateRangeConfig;
  comparisonEnabled?: boolean;
  refreshInterval?: number;
}
