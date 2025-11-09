/**
 * SEO calculation and analysis utilities
 */

export class SEOUtils {
  /**
   * Calculate keyword difficulty (0-100)
   */
  static calculateKeywordDifficulty(metrics: {
    searchVolume: number;
    competition: number;
    topDomainsAuthority: number[];
    backlinkCount: number;
  }): number {
    const { searchVolume, competition, topDomainsAuthority, backlinkCount } = metrics;

    // Volume score (higher volume = harder)
    const volumeScore = Math.min(100, (searchVolume / 10000) * 100);

    // Competition score
    const competitionScore = competition * 100;

    // Domain authority score (average of top 10)
    const avgDA = topDomainsAuthority.length > 0
      ? topDomainsAuthority.reduce((sum, da) => sum + da, 0) / topDomainsAuthority.length
      : 0;

    // Backlink score
    const backlinkScore = Math.min(100, (backlinkCount / 1000) * 100);

    // Weighted average
    const difficulty = (
      (volumeScore * 0.2) +
      (competitionScore * 0.3) +
      (avgDA * 0.3) +
      (backlinkScore * 0.2)
    );

    return Math.round(Math.min(100, Math.max(0, difficulty)));
  }

  /**
   * Calculate CTR (Click-Through Rate) based on position
   */
  static estimateCTR(position: number, hasRichSnippet: boolean = false): number {
    const baseCTRMap: Record<number, number> = {
      1: 28.5,
      2: 15.7,
      3: 11.0,
      4: 8.0,
      5: 7.2,
      6: 5.1,
      7: 4.0,
      8: 3.2,
      9: 2.8,
      10: 2.5,
    };

    let ctr = baseCTRMap[position] || this.estimateCTRForPosition(position);

    // Rich snippets can increase CTR by 20-30%
    if (hasRichSnippet) {
      ctr *= 1.25;
    }

    return Math.round(ctr * 10) / 10;
  }

  private static estimateCTRForPosition(position: number): number {
    if (position <= 10) return 2.5;
    if (position <= 20) return 1.5;
    if (position <= 30) return 1.0;
    if (position <= 50) return 0.5;
    return 0.2;
  }

  /**
   * Calculate estimated traffic from keyword
   */
  static estimateTraffic(searchVolume: number, position: number, hasRichSnippet: boolean = false): number {
    const ctr = this.estimateCTR(position, hasRichSnippet);
    return Math.round(searchVolume * (ctr / 100));
  }

  /**
   * Calculate visibility score (0-100)
   */
  static calculateVisibilityScore(keywords: Array<{
    position: number;
    searchVolume: number;
  }>): number {
    if (keywords.length === 0) return 0;

    const totalPotentialTraffic = keywords.reduce((sum, kw) => sum + kw.searchVolume, 0);
    const actualTraffic = keywords.reduce((sum, kw) => {
      return sum + this.estimateTraffic(kw.searchVolume, kw.position);
    }, 0);

    // Normalize to 0-100 scale
    const score = (actualTraffic / totalPotentialTraffic) * 100;
    return Math.round(Math.min(100, Math.max(0, score)));
  }

  /**
   * Calculate domain authority (simplified Moz-like score)
   */
  static calculateDomainAuthority(metrics: {
    linkingDomains: number;
    totalBacklinks: number;
    domainAge: number; // in years
    organicTraffic: number;
  }): number {
    const { linkingDomains, totalBacklinks, domainAge, organicTraffic } = metrics;

    // Logarithmic scale for linking domains (most important factor)
    const linkingDomainsScore = Math.log10(linkingDomains + 1) * 20;

    // Logarithmic scale for backlinks
    const backlinksScore = Math.log10(totalBacklinks + 1) * 15;

    // Domain age (max 5 years considered)
    const ageScore = Math.min(domainAge, 5) * 5;

    // Traffic score (logarithmic)
    const trafficScore = Math.log10(organicTraffic + 1) * 10;

    const da = linkingDomainsScore + backlinksScore + ageScore + trafficScore;
    return Math.round(Math.min(100, Math.max(0, da)));
  }

  /**
   * Calculate content quality score (0-100)
   */
  static calculateContentScore(metrics: {
    wordCount: number;
    headingStructure: { h1: number; h2: number; h3: number };
    internalLinks: number;
    externalLinks: number;
    images: number;
    imagesWithAlt: number;
  }): number {
    const { wordCount, headingStructure, internalLinks, externalLinks, images, imagesWithAlt } = metrics;

    // Word count score (ideal: 1000-2000 words)
    let wordCountScore = 0;
    if (wordCount >= 300 && wordCount < 1000) {
      wordCountScore = (wordCount / 1000) * 20;
    } else if (wordCount >= 1000 && wordCount <= 2000) {
      wordCountScore = 20;
    } else if (wordCount > 2000) {
      wordCountScore = 20 - ((wordCount - 2000) / 1000) * 2; // Slight penalty for very long content
      wordCountScore = Math.max(15, wordCountScore);
    }

    // Heading structure score
    const hasH1 = headingStructure.h1 === 1 ? 15 : 0; // Exactly one H1
    const hasH2s = headingStructure.h2 >= 2 ? 10 : headingStructure.h2 * 5; // At least 2 H2s
    const hasH3s = headingStructure.h3 >= 1 ? 5 : 0;

    // Link score
    const internalLinkScore = Math.min(15, internalLinks * 2);
    const externalLinkScore = Math.min(10, externalLinks * 2);

    // Image score
    const imageScore = images > 0 ? Math.min(15, (imagesWithAlt / images) * 15) : 0;

    const score = wordCountScore + hasH1 + hasH2s + hasH3s + internalLinkScore + externalLinkScore + imageScore;
    return Math.round(Math.min(100, Math.max(0, score)));
  }

  /**
   * Calculate readability score (Flesch Reading Ease)
   */
  static calculateReadabilityScore(text: string): number {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = text.split(/\s+/).filter(w => w.length > 0);
    const syllables = words.reduce((count, word) => count + this.countSyllables(word), 0);

    if (sentences.length === 0 || words.length === 0) return 0;

    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = syllables / words.length;

    // Flesch Reading Ease formula
    const score = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);

    return Math.round(Math.min(100, Math.max(0, score)));
  }

  private static countSyllables(word: string): number {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;

    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');

    const syllables = word.match(/[aeiouy]{1,2}/g);
    return syllables ? syllables.length : 1;
  }

  /**
   * Calculate spam score for backlinks (0-100)
   */
  static calculateSpamScore(metrics: {
    anchorTextDiversity: number; // 0-1
    linkVelocity: number; // links per month
    lowQualityDomains: number;
    totalDomains: number;
  }): number {
    const { anchorTextDiversity, linkVelocity, lowQualityDomains, totalDomains } = metrics;

    // Low diversity = high spam score
    const diversityScore = (1 - anchorTextDiversity) * 30;

    // Unnatural velocity
    const velocityScore = linkVelocity > 50 ? 30 : (linkVelocity / 50) * 15;

    // Low quality ratio
    const qualityScore = totalDomains > 0 ? (lowQualityDomains / totalDomains) * 40 : 0;

    const spamScore = diversityScore + velocityScore + qualityScore;
    return Math.round(Math.min(100, Math.max(0, spamScore)));
  }

  /**
   * Detect search intent from keyword
   */
  static detectSearchIntent(keyword: string): 'informational' | 'navigational' | 'transactional' | 'commercial' {
    const lower = keyword.toLowerCase();

    const informationalKeywords = ['what', 'how', 'why', 'when', 'where', 'who', 'guide', 'tutorial', 'learn'];
    const transactionalKeywords = ['buy', 'purchase', 'order', 'price', 'cheap', 'discount', 'deal', 'shop', 'store'];
    const commercialKeywords = ['best', 'top', 'review', 'compare', 'vs', 'versus', 'alternative'];
    const navigationalKeywords = ['login', 'sign in', 'official', 'website', 'homepage'];

    if (informationalKeywords.some(k => lower.includes(k))) return 'informational';
    if (transactionalKeywords.some(k => lower.includes(k))) return 'transactional';
    if (commercialKeywords.some(k => lower.includes(k))) return 'commercial';
    if (navigationalKeywords.some(k => lower.includes(k))) return 'navigational';

    return 'informational'; // Default
  }

  /**
   * Calculate page speed score (0-100)
   */
  static calculatePageSpeedScore(metrics: {
    loadTime: number; // in milliseconds
    firstContentfulPaint: number;
    largestContentfulPaint: number;
    totalBlockingTime: number;
    cumulativeLayoutShift: number;
  }): number {
    const { loadTime, firstContentfulPaint, largestContentfulPaint, totalBlockingTime, cumulativeLayoutShift } = metrics;

    // Load time score (ideal < 3s)
    const loadTimeScore = loadTime < 3000 ? 25 : Math.max(0, 25 - ((loadTime - 3000) / 1000) * 5);

    // FCP score (ideal < 1.8s)
    const fcpScore = firstContentfulPaint < 1800 ? 20 : Math.max(0, 20 - ((firstContentfulPaint - 1800) / 100) * 2);

    // LCP score (ideal < 2.5s)
    const lcpScore = largestContentfulPaint < 2500 ? 25 : Math.max(0, 25 - ((largestContentfulPaint - 2500) / 100) * 2.5);

    // TBT score (ideal < 200ms)
    const tbtScore = totalBlockingTime < 200 ? 15 : Math.max(0, 15 - ((totalBlockingTime - 200) / 50) * 3);

    // CLS score (ideal < 0.1)
    const clsScore = cumulativeLayoutShift < 0.1 ? 15 : Math.max(0, 15 - ((cumulativeLayoutShift - 0.1) / 0.05) * 5);

    const score = loadTimeScore + fcpScore + lcpScore + tbtScore + clsScore;
    return Math.round(Math.min(100, Math.max(0, score)));
  }
}
