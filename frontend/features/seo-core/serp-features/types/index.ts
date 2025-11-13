/**
 * SERP Features Types
 * Comprehensive type definitions for SERP feature tracking and optimization
 */

export enum SERPFeatureType {
  FEATURED_SNIPPET = 'featured_snippet',
  KNOWLEDGE_PANEL = 'knowledge_panel',
  PEOPLE_ALSO_ASK = 'people_also_ask',
  LOCAL_PACK = 'local_pack',
  IMAGE_PACK = 'image_pack',
  VIDEO_CAROUSEL = 'video_carousel',
  NEWS_RESULTS = 'news_results',
  SHOPPING_RESULTS = 'shopping_results',
  SITELINKS = 'sitelinks',
  REVIEWS = 'reviews',
  TOP_STORIES = 'top_stories',
  TWITTER_CARDS = 'twitter_cards',
  KNOWLEDGE_GRAPH = 'knowledge_graph',
  RELATED_SEARCHES = 'related_searches',
  ADS = 'ads',
}

export enum FeaturedSnippetType {
  PARAGRAPH = 'paragraph',
  LIST = 'list',
  TABLE = 'table',
  VIDEO = 'video',
}

export interface SERPFeature {
  id: string;
  type: SERPFeatureType;
  keywordId: string;
  keyword: string;
  position: number;
  isOwned: boolean;
  ownedUrl?: string;
  competitorUrl?: string;
  competitorDomain?: string;
  detectedAt: Date;
  lastSeenAt: Date;
  impressions?: number;
  clicks?: number;
  ctr?: number;
  metadata?: SERPFeatureMetadata;
}

export interface SERPFeatureMetadata {
  snippetType?: FeaturedSnippetType;
  title?: string;
  description?: string;
  imageUrl?: string;
  videoUrl?: string;
  rating?: number;
  reviewCount?: number;
  price?: string;
  address?: string;
  phone?: string;
  businessHours?: string;
  structuredData?: Record<string, any>;
}

export interface SERPFeatureTracking {
  id: string;
  projectId: string;
  keywordId: string;
  keyword: string;
  searchVolume: number;
  difficulty: number;
  features: SERPFeature[];
  featureCount: number;
  ownedFeatureCount: number;
  competitorFeatureCount: number;
  featureOpportunityScore: number;
  lastTrackedAt: Date;
  trackingSince: Date;
}

export interface SERPFeatureHistory {
  id: string;
  featureId: string;
  type: SERPFeatureType;
  keyword: string;
  position: number;
  isOwned: boolean;
  url: string;
  impressions: number;
  clicks: number;
  ctr: number;
  recordedAt: Date;
}

export interface SERPFeatureOpportunity {
  id: string;
  keywordId: string;
  keyword: string;
  featureType: SERPFeatureType;
  currentPosition: number;
  opportunityScore: number;
  searchVolume: number;
  difficulty: number;
  estimatedTraffic: number;
  competitorUrl?: string;
  competitorDomain?: string;
  recommendations: OptimizationRecommendation[];
  requiredActions: ActionItem[];
}

export interface OptimizationRecommendation {
  id: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  category: 'content' | 'technical' | 'schema' | 'structure';
  title: string;
  description: string;
  expectedImpact: number;
  effort: 'low' | 'medium' | 'high';
  successProbability: number;
  implementation: ImplementationGuide;
}

export interface ImplementationGuide {
  steps: string[];
  codeExample?: string;
  schemaExample?: string;
  contentExample?: string;
  resources: Resource[];
  estimatedTime: string;
}

export interface Resource {
  title: string;
  url: string;
  type: 'documentation' | 'guide' | 'tool' | 'example';
}

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed';
  priority: number;
  assignedTo?: string;
  dueDate?: Date;
  completedAt?: Date;
}

export interface SERPFeatureAnalytics {
  totalFeatures: number;
  ownedFeatures: number;
  competitorFeatures: number;
  featureDistribution: FeatureDistribution[];
  topPerformingFeatures: SERPFeature[];
  opportunityCount: number;
  estimatedTrafficGain: number;
  trends: SERPFeatureTrend[];
}

export interface FeatureDistribution {
  type: SERPFeatureType;
  count: number;
  percentage: number;
  ownedCount: number;
  ownedPercentage: number;
  impressions: number;
  clicks: number;
  averagePosition: number;
}

export interface SERPFeatureTrend {
  date: Date;
  totalFeatures: number;
  ownedFeatures: number;
  competitorFeatures: number;
  newFeatures: number;
  lostFeatures: number;
  impressions: number;
  clicks: number;
}

export interface CompetitorSERPComparison {
  domain: string;
  totalFeatures: number;
  featureTypes: SERPFeatureType[];
  sharedKeywords: number;
  uniqueFeatures: number;
  averagePosition: number;
  estimatedTraffic: number;
  featureBreakdown: FeatureDistribution[];
}

export interface SERPFeatureFilter {
  featureTypes?: SERPFeatureType[];
  isOwned?: boolean;
  minPosition?: number;
  maxPosition?: number;
  minImpressions?: number;
  minClicks?: number;
  keywordIds?: string[];
  dateRange?: DateRange;
  searchVolume?: { min?: number; max?: number };
  difficulty?: { min?: number; max?: number };
}

export interface DateRange {
  start: Date;
  end: Date;
}

export interface SERPFeatureExport {
  format: 'csv' | 'xlsx' | 'json' | 'pdf';
  includeHistory: boolean;
  includeRecommendations: boolean;
  includeCompetitors: boolean;
  dateRange: DateRange;
  filters: SERPFeatureFilter;
}

export interface SchemaMarkup {
  type: string;
  code: string;
  validation: {
    isValid: boolean;
    errors: string[];
    warnings: string[];
  };
  recommendations: string[];
}

// API Response Types
export interface SERPFeatureResponse {
  data: SERPFeature[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface SERPFeatureTrackingResponse {
  data: SERPFeatureTracking;
  analytics: SERPFeatureAnalytics;
}

export interface OpportunityResponse {
  data: SERPFeatureOpportunity[];
  total: number;
  totalEstimatedTraffic: number;
}

export interface CompetitorComparisonResponse {
  competitors: CompetitorSERPComparison[];
  summary: {
    totalCompetitors: number;
    averageCompetitorFeatures: number;
    marketShare: number;
  };
}

// Chart Data Types
export interface FeatureChartData {
  date: string;
  totalFeatures: number;
  ownedFeatures: number;
  competitorFeatures: number;
}

export interface FeatureTypeChartData {
  name: string;
  value: number;
  percentage: number;
  color: string;
}

export interface OpportunityChartData {
  keyword: string;
  score: number;
  traffic: number;
  difficulty: number;
}
