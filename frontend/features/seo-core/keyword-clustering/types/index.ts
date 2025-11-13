/**
 * Keyword Clustering Types
 * Type definitions for keyword clustering and topic analysis
 */

export enum ClusteringMethod {
  SEMANTIC = 'semantic',
  INTENT_BASED = 'intent_based',
  MANUAL = 'manual',
  HYBRID = 'hybrid',
}

export enum SearchIntent {
  INFORMATIONAL = 'informational',
  NAVIGATIONAL = 'navigational',
  TRANSACTIONAL = 'transactional',
  COMMERCIAL = 'commercial',
}

export interface Keyword {
  id: string;
  keyword: string;
  searchVolume: number;
  difficulty: number;
  cpc: number;
  competition: number;
  intent: SearchIntent;
  clusterId?: string;
  topicId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface KeywordCluster {
  id: string;
  name: string;
  projectId: string;
  method: ClusteringMethod;
  keywords: Keyword[];
  keywordCount: number;
  totalSearchVolume: number;
  averageDifficulty: number;
  dominantIntent: SearchIntent;
  pillarKeyword: Keyword;
  color: string;
  position: { x: number; y: number };
  createdAt: Date;
  updatedAt: Date;
}

export interface Topic {
  id: string;
  name: string;
  projectId: string;
  description: string;
  clusters: KeywordCluster[];
  keywords: Keyword[];
  totalSearchVolume: number;
  topicalAuthority: number;
  contentCoverage: number;
  opportunityScore: number;
  competitionLevel: number;
  trends: TopicTrend[];
  relatedTopics: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface TopicTrend {
  date: Date;
  searchVolume: number;
  interest: number;
  seasonality: number;
}

export interface SimilarityScore {
  keywordId1: string;
  keywordId2: string;
  keyword1: string;
  keyword2: string;
  score: number;
  sharedTerms: string[];
  semanticSimilarity: number;
  intentSimilarity: number;
}

export interface ClusterAnalytics {
  totalClusters: number;
  totalKeywords: number;
  averageClusterSize: number;
  largestCluster: KeywordCluster;
  smallestCluster: KeywordCluster;
  totalSearchVolume: number;
  intentDistribution: Record<SearchIntent, number>;
  qualityScore: number;
}

export interface TopicAnalytics {
  totalTopics: number;
  topicsByAuthority: Topic[];
  topicsByOpportunity: Topic[];
  contentGaps: ContentGap[];
  coverageScore: number;
  diversityScore: number;
}

export interface ContentGap {
  topicId: string;
  topicName: string;
  missingKeywords: Keyword[];
  competitorCoverage: number;
  opportunityScore: number;
  estimatedTraffic: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export interface ClusterMergeRequest {
  sourceClusterId: string;
  targetClusterId: string;
  newName?: string;
}

export interface ClusterSplitRequest {
  clusterId: string;
  keywordIds: string[];
  newClusterName: string;
}

export interface KeywordMoveRequest {
  keywordId: string;
  fromClusterId: string;
  toClusterId: string;
}

export interface ClusteringConfig {
  method: ClusteringMethod;
  minClusterSize: number;
  maxClusterSize: number;
  similarityThreshold: number;
  intentWeight: number;
  semanticWeight: number;
  autoMerge: boolean;
}

export interface NetworkNode {
  id: string;
  label: string;
  group: string;
  value: number;
  searchVolume: number;
  difficulty: number;
  clusterId?: string;
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
}

export interface NetworkLink {
  source: string;
  target: string;
  value: number;
  similarity: number;
}

export interface NetworkGraph {
  nodes: NetworkNode[];
  links: NetworkLink[];
}

export interface ClusterFilter {
  methods?: ClusteringMethod[];
  intents?: SearchIntent[];
  minKeywords?: number;
  maxKeywords?: number;
  minSearchVolume?: number;
  minDifficulty?: number;
  maxDifficulty?: number;
  searchTerm?: string;
}

export interface TopicFilter {
  minAuthority?: number;
  minOpportunity?: number;
  minSearchVolume?: number;
  searchTerm?: string;
}

export interface ClusterExport {
  format: 'csv' | 'xlsx' | 'json';
  includeSimilarity: boolean;
  includeAnalytics: boolean;
  clusterIds?: string[];
}

export interface TopicMapping {
  topicId: string;
  topicName: string;
  keywords: Array<{
    keyword: string;
    searchVolume: number;
    difficulty: number;
    clusterId?: string;
    clusterName?: string;
  }>;
  contentPieces: ContentPiece[];
  coverage: number;
}

export interface ContentPiece {
  id: string;
  url: string;
  title: string;
  type: 'blog' | 'page' | 'product' | 'category';
  keywords: string[];
  publishedAt: Date;
  updatedAt: Date;
  performance: {
    traffic: number;
    conversions: number;
    avgPosition: number;
  };
}

// API Response Types
export interface ClusterResponse {
  data: KeywordCluster[];
  total: number;
  analytics: ClusterAnalytics;
}

export interface TopicResponse {
  data: Topic[];
  total: number;
  analytics: TopicAnalytics;
}

export interface SimilarityMatrixResponse {
  matrix: SimilarityScore[][];
  keywords: Keyword[];
}

export interface ClusteringJobResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  result?: KeywordCluster[];
  error?: string;
}

// Chart Data Types
export interface ClusterChartData {
  name: string;
  keywords: number;
  searchVolume: number;
  difficulty: number;
  color: string;
}

export interface TopicTrendChartData {
  date: string;
  searchVolume: number;
  interest: number;
}

export interface IntentDistributionData {
  intent: string;
  count: number;
  percentage: number;
  color: string;
}

export interface SimilarityHeatmapData {
  x: string;
  y: string;
  value: number;
}
