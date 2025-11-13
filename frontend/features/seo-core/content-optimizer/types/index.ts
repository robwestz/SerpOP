/**
 * Content Optimizer Types
 * Type definitions for advanced content quality and readability analysis
 */

export interface ContentAnalysis {
  id: string;
  projectId: string;
  url: string;
  title: string;
  content: string;
  qualityScore: number;
  readabilityScore: number;
  seoScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface QualityScore {
  overall: number;
  factors: QualityFactor[];
  breakdown: ScoreBreakdown;
  recommendations: QualityRecommendation[];
  competitorComparison: CompetitorComparison[];
}

export interface QualityFactor {
  name: string;
  score: number;
  weight: number;
  contribution: number;
  status: 'excellent' | 'good' | 'needs_improvement' | 'poor';
  details: string;
}

export interface ScoreBreakdown {
  readability: number;
  keywordUsage: number;
  contentStructure: number;
  internalLinks: number;
  externalLinks: number;
  images: number;
  headings: number;
  metaOptimization: number;
}

export interface QualityRecommendation {
  id: string;
  category: 'readability' | 'keywords' | 'structure' | 'links' | 'images' | 'meta';
  priority: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  currentValue: number;
  targetValue: number;
  impact: number;
  implementation: string[];
}

export interface CompetitorComparison {
  url: string;
  domain: string;
  qualityScore: number;
  readabilityScore: number;
  wordCount: number;
  headingCount: number;
  imageCount: number;
  linkCount: number;
}

export interface ReadabilityAnalysis {
  overall: number;
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  gunningFog: number;
  smogIndex: number;
  automatedReadabilityIndex: number;
  colemanLiauIndex: number;
  metrics: ReadabilityMetrics;
  issues: ReadabilityIssue[];
  suggestions: ReadabilitySuggestion[];
}

export interface ReadabilityMetrics {
  totalWords: number;
  totalSentences: number;
  totalParagraphs: number;
  averageWordsPerSentence: number;
  averageSyllablesPerWord: number;
  averageSentencesPerParagraph: number;
  complexWords: number;
  passiveVoicePercentage: number;
  transitionWords: number;
  adverbs: number;
}

export interface ReadabilityIssue {
  type: 'long_sentence' | 'passive_voice' | 'complex_word' | 'long_paragraph' | 'adverb';
  severity: 'error' | 'warning' | 'info';
  sentence: string;
  suggestion: string;
  lineNumber: number;
}

export interface ReadabilitySuggestion {
  category: string;
  title: string;
  description: string;
  examples: string[];
  priority: number;
}

export interface KeywordOptimization {
  keyword: string;
  density: number;
  targetDensity: number;
  frequency: number;
  targetFrequency: number;
  prominence: number;
  distribution: KeywordDistribution[];
  variants: KeywordVariant[];
  status: 'optimal' | 'overused' | 'underused';
}

export interface KeywordDistribution {
  section: 'title' | 'meta' | 'h1' | 'h2' | 'h3' | 'body' | 'images';
  count: number;
  recommended: boolean;
}

export interface KeywordVariant {
  term: string;
  count: number;
  type: 'synonym' | 'lsi' | 'related';
}

export interface ContentStructure {
  headings: HeadingStructure[];
  paragraphs: ParagraphAnalysis[];
  lists: ListAnalysis[];
  media: MediaAnalysis[];
  links: LinkAnalysis;
}

export interface HeadingStructure {
  level: number;
  text: string;
  wordCount: number;
  hasKeyword: boolean;
  order: number;
}

export interface ParagraphAnalysis {
  text: string;
  wordCount: number;
  sentenceCount: number;
  readabilityScore: number;
  isOptimal: boolean;
  suggestions: string[];
}

export interface ListAnalysis {
  type: 'ordered' | 'unordered';
  itemCount: number;
  avgItemLength: number;
}

export interface MediaAnalysis {
  totalImages: number;
  imagesWithAlt: number;
  videos: number;
  infographics: number;
  recommendations: string[];
}

export interface LinkAnalysis {
  totalLinks: number;
  internalLinks: number;
  externalLinks: number;
  brokenLinks: number;
  nofollowLinks: number;
  recommendations: string[];
}

export interface BeforeAfterComparison {
  before: ContentAnalysis;
  after: ContentAnalysis;
  improvements: {
    qualityScore: number;
    readabilityScore: number;
    keywordOptimization: number;
    structureScore: number;
  };
  changes: ContentChange[];
}

export interface ContentChange {
  type: 'improvement' | 'regression' | 'neutral';
  category: string;
  description: string;
  impact: number;
}

export interface ContentOptimizationFilter {
  minQualityScore?: number;
  maxQualityScore?: number;
  minReadabilityScore?: number;
  categories?: string[];
  dateRange?: { start: Date; end: Date };
}

export interface ContentExport {
  format: 'csv' | 'xlsx' | 'json' | 'pdf';
  includeAnalysis: boolean;
  includeRecommendations: boolean;
  includeComparison: boolean;
}

// API Response Types
export interface QualityScoreResponse {
  data: QualityScore;
}

export interface ReadabilityResponse {
  data: ReadabilityAnalysis;
}

export interface ContentOptimizationResponse {
  qualityScore: QualityScore;
  readability: ReadabilityAnalysis;
  keywords: KeywordOptimization[];
  structure: ContentStructure;
}

// Chart Data Types
export interface QualityChartData {
  factor: string;
  score: number;
  target: number;
}

export interface ReadabilityTrendData {
  date: string;
  score: number;
  average: number;
}

export interface ComparisonChartData {
  metric: string;
  yours: number;
  competitor: number;
  average: number;
}
