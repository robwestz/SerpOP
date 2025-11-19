import { Injectable } from '@nestjs/common';
import { Logger } from '../../../utils/logger';

export interface KeywordDifficulty {
  keyword: string;
  difficulty: number; // 0-100
  difficultyLevel: 'Easy' | 'Medium' | 'Hard' | 'Very Hard';
  metrics: {
    searchVolume: number;
    cpc: number;
    competition: number;
    serpFeatures: number;
    domainAuthority: {
      top10Avg: number;
      top3Avg: number;
    };
    pageAuthority: {
      top10Avg: number;
      top3Avg: number;
    };
    backlinks: {
      top10Avg: number;
      top3Avg: number;
    };
    contentLength: {
      top10Avg: number;
      top3Avg: number;
    };
  };
  factors: DifficultyFactor[];
  recommendations: string[];
}

export interface DifficultyFactor {
  name: string;
  score: number; // 0-100
  weight: number; // percentage
  description: string;
}

export interface SERPCompetitor {
  position: number;
  url: string;
  domain: string;
  domainAuthority: number;
  pageAuthority: number;
  backlinks: number;
  contentLength: number;
  hasHTTPS: boolean;
  serpFeatures: string[];
}

@Injectable()
export class KeywordDifficultyCalculator {
  private logger: Logger;

  // Difficulty weights for each factor
  private readonly weights = {
    searchVolume: 15,
    cpc: 10,
    competition: 15,
    domainAuthority: 25,
    pageAuthority: 15,
    backlinks: 15,
    serpFeatures: 5,
  };

  constructor() {
    this.logger = new Logger('KeywordDifficultyCalculator');
  }

  public async calculateDifficulty(
    keyword: string,
    searchVolume: number,
    cpc: number,
    competition: number,
    serpResults?: SERPCompetitor[]
  ): Promise<KeywordDifficulty> {
    this.logger.info(`Calculating difficulty for keyword: ${keyword}`);

    // If no SERP data provided, use estimated metrics
    const serp = serpResults || this.estimateSERPData(searchVolume, cpc, competition);

    // Calculate top 10 and top 3 averages
    const top10 = serp.slice(0, 10);
    const top3 = serp.slice(0, 3);

    const metrics = {
      searchVolume,
      cpc,
      competition,
      serpFeatures: this.countSERPFeatures(top10),
      domainAuthority: {
        top10Avg: this.average(top10.map(c => c.domainAuthority)),
        top3Avg: this.average(top3.map(c => c.domainAuthority)),
      },
      pageAuthority: {
        top10Avg: this.average(top10.map(c => c.pageAuthority)),
        top3Avg: this.average(top3.map(c => c.pageAuthority)),
      },
      backlinks: {
        top10Avg: this.average(top10.map(c => c.backlinks)),
        top3Avg: this.average(top3.map(c => c.backlinks)),
      },
      contentLength: {
        top10Avg: Math.round(this.average(top10.map(c => c.contentLength))),
        top3Avg: Math.round(this.average(top3.map(c => c.contentLength))),
      },
    };

    // Calculate difficulty factors
    const factors = this.calculateFactors(metrics);

    // Calculate overall difficulty score
    const difficulty = this.calculateOverallDifficulty(factors);

    // Determine difficulty level
    const difficultyLevel = this.getDifficultyLevel(difficulty);

    // Generate recommendations
    const recommendations = this.generateRecommendations(difficulty, metrics, factors);

    return {
      keyword,
      difficulty,
      difficultyLevel,
      metrics,
      factors,
      recommendations,
    };
  }

  private calculateFactors(metrics: KeywordDifficulty['metrics']): DifficultyFactor[] {
    const factors: DifficultyFactor[] = [];

    // Search Volume Factor
    let volumeScore = 0;
    if (metrics.searchVolume < 100) volumeScore = 20;
    else if (metrics.searchVolume < 500) volumeScore = 35;
    else if (metrics.searchVolume < 1000) volumeScore = 50;
    else if (metrics.searchVolume < 5000) volumeScore = 65;
    else if (metrics.searchVolume < 10000) volumeScore = 80;
    else volumeScore = 95;

    factors.push({
      name: 'Search Volume',
      score: volumeScore,
      weight: this.weights.searchVolume,
      description: `${metrics.searchVolume.toLocaleString()} monthly searches`,
    });

    // CPC Factor (higher CPC = more competition)
    let cpcScore = 0;
    if (metrics.cpc < 0.5) cpcScore = 15;
    else if (metrics.cpc < 1.0) cpcScore = 30;
    else if (metrics.cpc < 2.0) cpcScore = 50;
    else if (metrics.cpc < 5.0) cpcScore = 70;
    else if (metrics.cpc < 10.0) cpcScore = 85;
    else cpcScore = 95;

    factors.push({
      name: 'Cost Per Click',
      score: cpcScore,
      weight: this.weights.cpc,
      description: `$${metrics.cpc.toFixed(2)} CPC`,
    });

    // Competition Factor (AdWords competition)
    const competitionScore = metrics.competition * 100;

    factors.push({
      name: 'AdWords Competition',
      score: competitionScore,
      weight: this.weights.competition,
      description: `${(metrics.competition * 100).toFixed(0)}% competition`,
    });

    // Domain Authority Factor
    const daScore = metrics.domainAuthority.top10Avg;

    factors.push({
      name: 'Domain Authority',
      score: daScore,
      weight: this.weights.domainAuthority,
      description: `Average DA: ${daScore.toFixed(0)} (top 10)`,
    });

    // Page Authority Factor
    const paScore = metrics.pageAuthority.top10Avg;

    factors.push({
      name: 'Page Authority',
      score: paScore,
      weight: this.weights.pageAuthority,
      description: `Average PA: ${paScore.toFixed(0)} (top 10)`,
    });

    // Backlinks Factor
    let backlinksScore = 0;
    const avgBacklinks = metrics.backlinks.top10Avg;

    if (avgBacklinks < 10) backlinksScore = 20;
    else if (avgBacklinks < 50) backlinksScore = 35;
    else if (avgBacklinks < 100) backlinksScore = 50;
    else if (avgBacklinks < 500) backlinksScore = 65;
    else if (avgBacklinks < 1000) backlinksScore = 80;
    else backlinksScore = 95;

    factors.push({
      name: 'Backlinks',
      score: backlinksScore,
      weight: this.weights.backlinks,
      description: `Average ${avgBacklinks.toFixed(0)} backlinks (top 10)`,
    });

    // SERP Features Factor (more features = harder to rank)
    let serpFeaturesScore = 0;
    if (metrics.serpFeatures === 0) serpFeaturesScore = 10;
    else if (metrics.serpFeatures <= 2) serpFeaturesScore = 30;
    else if (metrics.serpFeatures <= 4) serpFeaturesScore = 50;
    else if (metrics.serpFeatures <= 6) serpFeaturesScore = 70;
    else serpFeaturesScore = 90;

    factors.push({
      name: 'SERP Features',
      score: serpFeaturesScore,
      weight: this.weights.serpFeatures,
      description: `${metrics.serpFeatures} SERP features present`,
    });

    return factors;
  }

  private calculateOverallDifficulty(factors: DifficultyFactor[]): number {
    let weightedSum = 0;
    let totalWeight = 0;

    for (const factor of factors) {
      weightedSum += factor.score * factor.weight;
      totalWeight += factor.weight;
    }

    return Math.round(weightedSum / totalWeight);
  }

  private getDifficultyLevel(difficulty: number): 'Easy' | 'Medium' | 'Hard' | 'Very Hard' {
    if (difficulty < 30) return 'Easy';
    if (difficulty < 50) return 'Medium';
    if (difficulty < 70) return 'Hard';
    return 'Very Hard';
  }

  private generateRecommendations(
    difficulty: number,
    metrics: KeywordDifficulty['metrics'],
    factors: DifficultyFactor[]
  ): string[] {
    const recommendations: string[] = [];

    // General recommendation based on difficulty
    if (difficulty < 30) {
      recommendations.push(
        'Low difficulty keyword - good opportunity for quick rankings with quality content'
      );
    } else if (difficulty < 50) {
      recommendations.push(
        'Medium difficulty - requires well-optimized content and some link building'
      );
    } else if (difficulty < 70) {
      recommendations.push(
        'High difficulty - needs comprehensive content, strong backlink profile, and high domain authority'
      );
    } else {
      recommendations.push(
        'Very high difficulty - extremely competitive, consider long-tail variations'
      );
    }

    // Domain Authority recommendation
    if (metrics.domainAuthority.top10Avg > 70) {
      recommendations.push(
        `Top ranking sites have DA ${metrics.domainAuthority.top10Avg.toFixed(0)}+ - focus on building domain authority`
      );
    }

    // Backlinks recommendation
    if (metrics.backlinks.top10Avg > 100) {
      recommendations.push(
        `Top pages have ${metrics.backlinks.top10Avg.toFixed(0)}+ backlinks - develop a strong link building strategy`
      );
    }

    // Content length recommendation
    if (metrics.contentLength.top10Avg > 1500) {
      recommendations.push(
        `Top pages average ${metrics.contentLength.top10Avg} words - create comprehensive, in-depth content`
      );
    }

    // SERP features recommendation
    if (metrics.serpFeatures > 4) {
      recommendations.push(
        `${metrics.serpFeatures} SERP features detected - optimize for featured snippets and rich results`
      );
    }

    // Search volume recommendation
    if (metrics.searchVolume > 10000) {
      recommendations.push(
        'High search volume keyword - consider targeting long-tail variations for easier wins'
      );
    }

    // CPC recommendation
    if (metrics.cpc > 5) {
      recommendations.push(
        `High CPC ($${metrics.cpc.toFixed(2)}) indicates strong commercial intent - valuable for conversion`
      );
    }

    return recommendations;
  }

  private estimateSERPData(
    searchVolume: number,
    cpc: number,
    competition: number
  ): SERPCompetitor[] {
    // Generate estimated SERP data based on keyword metrics
    const competitors: SERPCompetitor[] = [];

    // Base metrics increase with competition
    const baseDA = 40 + competition * 40; // 40-80
    const basePA = 30 + competition * 50; // 30-80
    const baseBacklinks = Math.floor(50 + competition * 950); // 50-1000

    for (let i = 0; i < 10; i++) {
      // Top positions have higher metrics
      const positionMultiplier = 1 - i * 0.05; // 1.0 to 0.55

      competitors.push({
        position: i + 1,
        url: `https://example${i + 1}.com`,
        domain: `example${i + 1}.com`,
        domainAuthority: Math.round(baseDA * positionMultiplier),
        pageAuthority: Math.round(basePA * positionMultiplier),
        backlinks: Math.round(baseBacklinks * positionMultiplier),
        contentLength: Math.round((1000 + searchVolume / 10) * positionMultiplier),
        hasHTTPS: true,
        serpFeatures: i < 3 ? ['featured-snippet'] : [],
      });
    }

    return competitors;
  }

  private countSERPFeatures(competitors: SERPCompetitor[]): number {
    const allFeatures = competitors.flatMap(c => c.serpFeatures);
    return new Set(allFeatures).size;
  }

  private average(numbers: number[]): number {
    if (numbers.length === 0) return 0;
    return numbers.reduce((sum, n) => sum + n, 0) / numbers.length;
  }

  public async batchCalculate(
    keywords: Array<{
      keyword: string;
      searchVolume: number;
      cpc: number;
      competition: number;
    }>
  ): Promise<KeywordDifficulty[]> {
    this.logger.info(`Calculating difficulty for ${keywords.length} keywords`);

    const results = await Promise.all(
      keywords.map(kw =>
        this.calculateDifficulty(kw.keyword, kw.searchVolume, kw.cpc, kw.competition)
      )
    );

    // Sort by difficulty
    return results.sort((a, b) => a.difficulty - b.difficulty);
  }

  public getRecommendedContentLength(difficulty: number): number {
    if (difficulty < 30) return 800;
    if (difficulty < 50) return 1200;
    if (difficulty < 70) return 1800;
    return 2500;
  }

  public getRequiredBacklinks(difficulty: number): number {
    if (difficulty < 30) return 5;
    if (difficulty < 50) return 20;
    if (difficulty < 70) return 50;
    return 100;
  }

  public getTimeToRank(difficulty: number, domainAuthority: number): {
    min: number;
    max: number;
    unit: 'weeks' | 'months';
  } {
    // Adjust based on your domain's authority
    const daMultiplier = domainAuthority > 50 ? 0.7 : domainAuthority > 30 ? 0.85 : 1.0;

    if (difficulty < 30) {
      return {
        min: Math.round(4 * daMultiplier),
        max: Math.round(8 * daMultiplier),
        unit: 'weeks',
      };
    } else if (difficulty < 50) {
      return {
        min: Math.round(2 * daMultiplier),
        max: Math.round(4 * daMultiplier),
        unit: 'months',
      };
    } else if (difficulty < 70) {
      return {
        min: Math.round(4 * daMultiplier),
        max: Math.round(8 * daMultiplier),
        unit: 'months',
      };
    } else {
      return {
        min: Math.round(8 * daMultiplier),
        max: Math.round(16 * daMultiplier),
        unit: 'months',
      };
    }
  }

  public compareKeywords(keywords: KeywordDifficulty[]): {
    easiest: KeywordDifficulty;
    hardest: KeywordDifficulty;
    recommended: KeywordDifficulty[];
  } {
    const sorted = [...keywords].sort((a, b) => a.difficulty - b.difficulty);

    return {
      easiest: sorted[0],
      hardest: sorted[sorted.length - 1],
      recommended: sorted.filter(k => k.difficultyLevel === 'Easy' || k.difficultyLevel === 'Medium'),
    };
  }
}

export default KeywordDifficultyCalculator;
