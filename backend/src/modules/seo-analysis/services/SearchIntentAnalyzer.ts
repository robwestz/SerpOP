import { Injectable } from '@nestjs/common';
import { Logger } from '../../../utils/logger';

export type SearchIntent = 'informational' | 'navigational' | 'transactional' | 'commercial';

export interface IntentAnalysis {
  keyword: string;
  primaryIntent: SearchIntent;
  intentConfidence: number; // 0-100
  intentBreakdown: {
    informational: number;
    navigational: number;
    transactional: number;
    commercial: number;
  };
  signals: IntentSignal[];
  contentRecommendations: ContentRecommendation[];
  serpFeatures: string[];
}

export interface IntentSignal {
  type: 'keyword_pattern' | 'serp_feature' | 'content_type' | 'user_behavior';
  signal: string;
  intent: SearchIntent;
  strength: number; // 0-100
}

export interface ContentRecommendation {
  contentType: string;
  priority: 'high' | 'medium' | 'low';
  description: string;
  examples: string[];
}

@Injectable()
export class SearchIntentAnalyzer {
  private logger: Logger;

  // Intent patterns
  private readonly patterns = {
    informational: {
      keywords: [
        'what',
        'how',
        'why',
        'when',
        'where',
        'who',
        'guide',
        'tutorial',
        'learn',
        'definition',
        'meaning',
        'explain',
        'tips',
        'ways',
        'examples',
        'vs',
        'versus',
        'difference',
        'compare',
      ],
      contentTypes: ['article', 'guide', 'tutorial', 'blog', 'wiki'],
      serpFeatures: ['featured_snippet', 'people_also_ask', 'knowledge_panel'],
    },
    navigational: {
      keywords: [
        'login',
        'sign in',
        'official',
        'website',
        'portal',
        'dashboard',
        'account',
        'app',
      ],
      contentTypes: ['homepage', 'login_page', 'app_page'],
      serpFeatures: ['sitelinks', 'knowledge_panel'],
    },
    transactional: {
      keywords: [
        'buy',
        'purchase',
        'order',
        'price',
        'cost',
        'cheap',
        'affordable',
        'discount',
        'deal',
        'coupon',
        'free shipping',
        'sale',
        'shop',
        'store',
        'cart',
        'checkout',
      ],
      contentTypes: ['product_page', 'category_page', 'checkout'],
      serpFeatures: ['shopping_results', 'product_listing'],
    },
    commercial: {
      keywords: [
        'best',
        'top',
        'review',
        'comparison',
        'alternative',
        'option',
        'recommend',
        'vs',
        'versus',
        'for',
        'service',
        'software',
        'tool',
      ],
      contentTypes: ['review', 'comparison', 'roundup', 'listicle'],
      serpFeatures: ['reviews', 'ratings'],
    },
  };

  constructor() {
    this.logger = new Logger('SearchIntentAnalyzer');
  }

  public analyzeIntent(keyword: string, serpFeatures?: string[]): IntentAnalysis {
    this.logger.info(`Analyzing search intent for: ${keyword}`);

    const keywordLower = keyword.toLowerCase();
    const signals: IntentSignal[] = [];

    // Analyze keyword patterns
    const keywordSignals = this.analyzeKeywordPatterns(keywordLower);
    signals.push(...keywordSignals);

    // Analyze SERP features
    if (serpFeatures && serpFeatures.length > 0) {
      const serpSignals = this.analyzeSERPFeatures(serpFeatures);
      signals.push(...serpSignals);
    }

    // Calculate intent scores
    const intentBreakdown = this.calculateIntentScores(signals);

    // Determine primary intent
    const primaryIntent = this.determinePrimaryIntent(intentBreakdown);
    const intentConfidence = intentBreakdown[primaryIntent];

    // Generate content recommendations
    const contentRecommendations = this.generateContentRecommendations(
      primaryIntent,
      keyword,
      intentBreakdown
    );

    return {
      keyword,
      primaryIntent,
      intentConfidence,
      intentBreakdown,
      signals,
      contentRecommendations,
      serpFeatures: serpFeatures || [],
    };
  }

  private analyzeKeywordPatterns(keyword: string): IntentSignal[] {
    const signals: IntentSignal[] = [];
    const words = keyword.split(/\s+/);

    // Check each intent type
    for (const [intent, patterns] of Object.entries(this.patterns)) {
      for (const pattern of patterns.keywords) {
        const matches = words.filter(w => w === pattern || keyword.includes(pattern));

        if (matches.length > 0) {
          // Calculate strength based on position and frequency
          const firstPosition = keyword.indexOf(pattern);
          const positionStrength = firstPosition === 0 ? 100 : 100 - (firstPosition / keyword.length) * 30;
          const frequencyStrength = Math.min(100, matches.length * 30);
          const strength = (positionStrength + frequencyStrength) / 2;

          signals.push({
            type: 'keyword_pattern',
            signal: `Contains "${pattern}"`,
            intent: intent as SearchIntent,
            strength,
          });
        }
      }
    }

    // Brand name patterns (navigational)
    if (this.looksLikeBrandName(keyword)) {
      signals.push({
        type: 'keyword_pattern',
        signal: 'Appears to be a brand/company name',
        intent: 'navigational',
        strength: 80,
      });
    }

    // Question patterns (informational)
    if (keyword.includes('?') || keyword.match(/^(what|how|why|when|where|who|which|whose)\s/i)) {
      signals.push({
        type: 'keyword_pattern',
        signal: 'Question format',
        intent: 'informational',
        strength: 90,
      });
    }

    // Product/model number patterns (transactional/commercial)
    if (keyword.match(/\d{2,}/)) {
      signals.push({
        type: 'keyword_pattern',
        signal: 'Contains product/model number',
        intent: 'transactional',
        strength: 60,
      });
    }

    return signals;
  }

  private analyzeSERPFeatures(serpFeatures: string[]): IntentSignal[] {
    const signals: IntentSignal[] = [];

    for (const [intent, patterns] of Object.entries(this.patterns)) {
      for (const feature of serpFeatures) {
        if (patterns.serpFeatures.includes(feature)) {
          signals.push({
            type: 'serp_feature',
            signal: `SERP feature: ${feature}`,
            intent: intent as SearchIntent,
            strength: 85,
          });
        }
      }
    }

    return signals;
  }

  private calculateIntentScores(signals: IntentSignal[]): IntentAnalysis['intentBreakdown'] {
    const scores = {
      informational: 0,
      navigational: 0,
      transactional: 0,
      commercial: 0,
    };

    // Base scores (all keywords have some informational intent)
    scores.informational = 20;

    // Accumulate signals
    for (const signal of signals) {
      scores[signal.intent] += signal.strength;
    }

    // Normalize to percentages
    const total = Object.values(scores).reduce((sum, score) => sum + score, 0);

    if (total > 0) {
      for (const intent of Object.keys(scores) as SearchIntent[]) {
        scores[intent] = Math.round((scores[intent] / total) * 100);
      }
    }

    return scores;
  }

  private determinePrimaryIntent(
    intentBreakdown: IntentAnalysis['intentBreakdown']
  ): SearchIntent {
    let maxIntent: SearchIntent = 'informational';
    let maxScore = 0;

    for (const [intent, score] of Object.entries(intentBreakdown)) {
      if (score > maxScore) {
        maxScore = score;
        maxIntent = intent as SearchIntent;
      }
    }

    return maxIntent;
  }

  private generateContentRecommendations(
    primaryIntent: SearchIntent,
    keyword: string,
    intentBreakdown: IntentAnalysis['intentBreakdown']
  ): ContentRecommendation[] {
    const recommendations: ContentRecommendation[] = [];

    switch (primaryIntent) {
      case 'informational':
        recommendations.push(
          {
            contentType: 'Comprehensive Guide',
            priority: 'high',
            description: 'In-depth article covering all aspects of the topic',
            examples: [
              'Step-by-step tutorial',
              'Ultimate guide format',
              'Detailed explanation with examples',
            ],
          },
          {
            contentType: 'FAQ Section',
            priority: 'high',
            description: 'Answer common questions about the topic',
            examples: ['People Also Ask format', 'Q&A style content', 'Common questions section'],
          },
          {
            contentType: 'Visual Content',
            priority: 'medium',
            description: 'Diagrams, infographics, or videos',
            examples: ['Process flowcharts', 'Explanatory videos', 'Comparison charts'],
          }
        );
        break;

      case 'navigational':
        recommendations.push(
          {
            contentType: 'Homepage/Landing Page',
            priority: 'high',
            description: 'Clear, branded destination page',
            examples: ['Official company homepage', 'Product landing page', 'Service overview'],
          },
          {
            contentType: 'About/Contact Pages',
            priority: 'high',
            description: 'Company information and contact details',
            examples: ['About us page', 'Contact information', 'Location details'],
          }
        );
        break;

      case 'transactional':
        recommendations.push(
          {
            contentType: 'Product Page',
            priority: 'high',
            description: 'Detailed product information with purchase options',
            examples: [
              'Product descriptions',
              'Pricing information',
              'Clear CTAs',
              'Customer reviews',
            ],
          },
          {
            contentType: 'Category Page',
            priority: 'high',
            description: 'Product listings with filters',
            examples: ['Product grid', 'Filtering options', 'Sort functionality'],
          },
          {
            contentType: 'Trust Signals',
            priority: 'medium',
            description: 'Build credibility and reduce purchase anxiety',
            examples: [
              'Security badges',
              'Money-back guarantee',
              'Shipping information',
              'Return policy',
            ],
          }
        );
        break;

      case 'commercial':
        recommendations.push(
          {
            contentType: 'Comparison Article',
            priority: 'high',
            description: 'Compare multiple options with pros/cons',
            examples: [
              'Product comparison table',
              'Pros and cons lists',
              'Feature comparison',
            ],
          },
          {
            contentType: 'Review Roundup',
            priority: 'high',
            description: 'Curated list of best options',
            examples: [
              '"Best X for Y" articles',
              'Top 10 lists',
              'Expert picks',
            ],
          },
          {
            contentType: 'Buying Guide',
            priority: 'medium',
            description: 'Help users make informed decisions',
            examples: [
              'What to look for when buying',
              'Feature explanations',
              'Budget recommendations',
            ],
          }
        );
        break;
    }

    // Add secondary intent recommendations if score is significant
    for (const [intent, score] of Object.entries(intentBreakdown)) {
      if (intent !== primaryIntent && score > 25) {
        recommendations.push({
          contentType: `Secondary: ${this.getIntentLabel(intent as SearchIntent)} Content`,
          priority: 'low',
          description: `Include ${intent} elements to satisfy mixed intent (${score}%)`,
          examples: [`Add ${intent}-focused sections`],
        });
      }
    }

    return recommendations;
  }

  private looksLikeBrandName(keyword: string): boolean {
    // Simple heuristic: capital letters, brand-like patterns
    const hasCapitals = keyword !== keyword.toLowerCase();
    const hasMultipleWords = keyword.split(/\s+/).length >= 2;
    const lacksCommonWords = !keyword.match(/\b(best|top|how|what|buy|review|vs)\b/i);

    return (hasCapitals || hasMultipleWords) && lacksCommonWords;
  }

  private getIntentLabel(intent: SearchIntent): string {
    const labels: Record<SearchIntent, string> = {
      informational: 'Educational',
      navigational: 'Brand/Navigation',
      transactional: 'Purchase',
      commercial: 'Comparison/Review',
    };

    return labels[intent];
  }

  public async batchAnalyze(keywords: string[]): Promise<IntentAnalysis[]> {
    this.logger.info(`Analyzing intent for ${keywords.length} keywords`);

    return keywords.map(keyword => this.analyzeIntent(keyword));
  }

  public groupByIntent(analyses: IntentAnalysis[]): Record<SearchIntent, IntentAnalysis[]> {
    const grouped: Record<SearchIntent, IntentAnalysis[]> = {
      informational: [],
      navigational: [],
      transactional: [],
      commercial: [],
    };

    for (const analysis of analyses) {
      grouped[analysis.primaryIntent].push(analysis);
    }

    return grouped;
  }

  public getContentStrategy(intent: SearchIntent): {
    format: string[];
    length: string;
    tone: string;
    cta: string;
  } {
    const strategies = {
      informational: {
        format: ['Long-form article', 'Tutorial', 'Guide', 'FAQ'],
        length: '1500-2500 words',
        tone: 'Educational, helpful, neutral',
        cta: 'Learn more, Download resource, Subscribe',
      },
      navigational: {
        format: ['Landing page', 'Homepage', 'About page'],
        length: '300-800 words',
        tone: 'Professional, branded, clear',
        cta: 'Get started, Learn more, Contact us',
      },
      transactional: {
        format: ['Product page', 'Service page', 'Pricing page'],
        length: '500-1000 words',
        tone: 'Persuasive, benefit-focused, clear',
        cta: 'Buy now, Add to cart, Start free trial',
      },
      commercial: {
        format: ['Comparison', 'Review', 'Roundup', 'Buying guide'],
        length: '1200-2000 words',
        tone: 'Objective, detailed, helpful',
        cta: 'See pricing, Compare options, Read review',
      },
    };

    return strategies[intent];
  }

  public getFunnelStage(intent: SearchIntent): 'awareness' | 'consideration' | 'decision' {
    const stages: Record<SearchIntent, 'awareness' | 'consideration' | 'decision'> = {
      informational: 'awareness',
      navigational: 'decision',
      transactional: 'decision',
      commercial: 'consideration',
    };

    return stages[intent];
  }
}

export default SearchIntentAnalyzer;
