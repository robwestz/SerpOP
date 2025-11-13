/**
 * Search Intent Types
 * Type definitions for search intent analysis and content optimization
 */

export enum SearchIntent {
  INFORMATIONAL = 'informational',
  NAVIGATIONAL = 'navigational',
  TRANSACTIONAL = 'transactional',
  COMMERCIAL = 'commercial',
  LOCAL = 'local',
}

export enum ContentFormat {
  BLOG_POST = 'blog_post',
  LANDING_PAGE = 'landing_page',
  PRODUCT_PAGE = 'product_page',
  VIDEO = 'video',
  INFOGRAPHIC = 'infographic',
  COMPARISON = 'comparison',
  GUIDE = 'guide',
  TUTORIAL = 'tutorial',
  LIST = 'list',
  FAQ = 'faq',
}

export enum UserJourneyStage {
  AWARENESS = 'awareness',
  CONSIDERATION = 'consideration',
  DECISION = 'decision',
  RETENTION = 'retention',
}

export interface IntentAnalysis {
  id: string;
  keywordId: string;
  keyword: string;
  projectId: string;
  intent: SearchIntent;
  confidence: number;
  signals: IntentSignal[];
  suggestedFormats: ContentFormat[];
  userJourneyStage: UserJourneyStage;
  expectedCTR: number;
  expectedConversion: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IntentSignal {
  type: 'query_modifier' | 'serp_feature' | 'competitor_analysis' | 'user_behavior';
  value: string;
  weight: number;
  contribution: number;
}

export interface IntentDistribution {
  intent: SearchIntent;
  count: number;
  percentage: number;
  totalVolume: number;
  averageDifficulty: number;
  averageCTR: number;
  averageConversion: number;
}

export interface ContentRecommendation {
  id: string;
  keywordId: string;
  keyword: string;
  intent: SearchIntent;
  format: ContentFormat;
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  structure: ContentStructure;
  targetWordCount: number;
  keyElements: string[];
  examples: CompetitorExample[];
  estimatedImpact: number;
}

export interface ContentStructure {
  sections: ContentSection[];
  headings: string[];
  suggestedMedia: MediaSuggestion[];
  internalLinks: number;
  externalLinks: number;
  callsToAction: string[];
}

export interface ContentSection {
  heading: string;
  subheadings: string[];
  keyPoints: string[];
  wordCount: number;
  order: number;
}

export interface MediaSuggestion {
  type: 'image' | 'video' | 'infographic' | 'chart' | 'table';
  description: string;
  altText?: string;
  placement: number;
}

export interface CompetitorExample {
  url: string;
  domain: string;
  title: string;
  position: number;
  wordCount: number;
  format: ContentFormat;
  strengths: string[];
  weaknesses: string[];
}

export interface IntentQuery {
  query: string;
  intent: SearchIntent;
  volume: number;
  difficulty: number;
  examples: string[];
}

export interface UserJourneyMapping {
  stage: UserJourneyStage;
  intents: SearchIntent[];
  keywords: string[];
  contentTypes: ContentFormat[];
  kpis: string[];
  touchpoints: string[];
}

export interface ContentGap {
  intent: SearchIntent;
  format: ContentFormat;
  keywordCount: number;
  totalVolume: number;
  competitorCount: number;
  opportunityScore: number;
  estimatedTraffic: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
  suggestedContent: string[];
}

export interface IntentAnalytics {
  totalKeywords: number;
  distribution: IntentDistribution[];
  topIntentByVolume: SearchIntent;
  topIntentByConversion: SearchIntent;
  averageConfidence: number;
  journeyMapping: UserJourneyMapping[];
}

export interface ContentBrief {
  id: string;
  keywordId: string;
  keyword: string;
  intent: SearchIntent;
  format: ContentFormat;
  title: string;
  metaDescription: string;
  targetWordCount: number;
  outline: ContentStructure;
  targetAudience: string;
  tone: string;
  keywords: {
    primary: string;
    secondary: string[];
    lsi: string[];
  };
  competitors: CompetitorExample[];
  uniqueAngle: string;
  createdAt: Date;
}

export interface IntentFilter {
  intents?: SearchIntent[];
  minConfidence?: number;
  formats?: ContentFormat[];
  stages?: UserJourneyStage[];
  keywordIds?: string[];
}

export interface IntentExport {
  format: 'csv' | 'xlsx' | 'json';
  includeRecommendations: boolean;
  includeBriefs: boolean;
  filters?: IntentFilter;
}

// API Response Types
export interface IntentAnalysisResponse {
  data: IntentAnalysis[];
  total: number;
  analytics: IntentAnalytics;
}

export interface ContentRecommendationResponse {
  data: ContentRecommendation[];
  total: number;
  gaps: ContentGap[];
}

export interface ContentBriefResponse {
  data: ContentBrief;
}

// Chart Data Types
export interface IntentChartData {
  intent: string;
  count: number;
  volume: number;
  conversion: number;
  color: string;
}

export interface JourneyChartData {
  stage: string;
  keywords: number;
  content: number;
}

export interface FormatDistributionData {
  format: string;
  recommended: number;
  existing: number;
}
