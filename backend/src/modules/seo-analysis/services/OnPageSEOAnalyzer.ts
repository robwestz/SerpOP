import { Injectable } from '@nestjs/common';
import { Logger } from '../../../utils/logger';
import * as cheerio from 'cheerio';
import * as natural from 'natural';

export interface OnPageSEOReport {
  url: string;
  targetKeyword?: string;
  timestamp: Date;
  score: number; // 0-100
  sections: {
    content: SectionScore;
    keywords: SectionScore;
    readability: SectionScore;
    links: SectionScore;
    media: SectionScore;
  };
  contentAnalysis: ContentAnalysis;
  keywordAnalysis: KeywordAnalysis;
  readabilityMetrics: ReadabilityMetrics;
  linkAnalysis: LinkAnalysis;
  mediaAnalysis: MediaAnalysis;
  recommendations: OnPageRecommendation[];
}

export interface SectionScore {
  score: number;
  checks: {
    name: string;
    passed: boolean;
    message: string;
  }[];
}

export interface ContentAnalysis {
  wordCount: number;
  paragraphs: number;
  sentences: number;
  averageWordsPerSentence: number;
  averageSentencesPerParagraph: number;
  uniqueWords: number;
  contentDepth: 'shallow' | 'moderate' | 'comprehensive';
  topicCoverage: string[];
}

export interface KeywordAnalysis {
  targetKeyword?: string;
  keywordDensity: number; // percentage
  keywordFrequency: number;
  keywordPositions: {
    inTitle: boolean;
    inH1: boolean;
    inFirstParagraph: boolean;
    inMetaDescription: boolean;
    inURL: boolean;
    inImageAlt: boolean;
  };
  relatedKeywords: Array<{
    keyword: string;
    frequency: number;
    relevance: number;
  }>;
  lsiKeywords: string[];
  keywordProminence: number; // how early keyword appears
}

export interface ReadabilityMetrics {
  fleschReadingEase: number;
  fleschKincaidGrade: number;
  readingLevel: string;
  estimatedReadingTime: number; // minutes
  passiveVoicePercentage: number;
  transitionWordsPercentage: number;
  sentenceVariety: number; // 0-100
}

export interface LinkAnalysis {
  internalLinks: {
    total: number;
    unique: number;
    broken: number;
    nofollow: number;
    links: Array<{
      url: string;
      text: string;
      nofollow: boolean;
    }>;
  };
  externalLinks: {
    total: number;
    unique: number;
    nofollow: number;
    links: Array<{
      url: string;
      text: string;
      nofollow: boolean;
      domain: string;
    }>;
  };
  anchorTextDiversity: number; // 0-100
  linkDistribution: 'poor' | 'fair' | 'good';
}

export interface MediaAnalysis {
  images: {
    total: number;
    withAlt: number;
    withoutAlt: number;
    optimized: number;
    alt Texts: string[];
  };
  videos: {
    total: number;
    embedded: number;
    hosted: number;
  };
  mediaRatio: number; // media to text ratio
}

export interface OnPageRecommendation {
  priority: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  title: string;
  description: string;
  impact: string;
  actionItems: string[];
}

@Injectable()
export class OnPageSEOAnalyzer {
  private logger: Logger;
  private tokenizer: any;
  private stopwords: Set<string>;

  constructor() {
    this.logger = new Logger('OnPageSEOAnalyzer');
    this.tokenizer = new natural.WordTokenizer();
    this.stopwords = new Set(natural.stopwords);
  }

  public async analyze(html: string, url: string, targetKeyword?: string): Promise<OnPageSEOReport> {
    this.logger.info(`Analyzing on-page SEO for: ${url}`);

    const $ = cheerio.load(html);

    // Run all analyses
    const contentAnalysis = this.analyzeContent($);
    const keywordAnalysis = this.analyzeKeywords($, html, url, targetKeyword);
    const readabilityMetrics = this.analyzeReadability($);
    const linkAnalysis = this.analyzeLinks($, url);
    const mediaAnalysis = this.analyzeMedia($);

    // Score each section
    const sections = {
      content: this.scoreContent(contentAnalysis, keywordAnalysis),
      keywords: this.scoreKeywords(keywordAnalysis),
      readability: this.scoreReadability(readabilityMetrics),
      links: this.scoreLinks(linkAnalysis),
      media: this.scoreMedia(mediaAnalysis, contentAnalysis.wordCount),
    };

    // Calculate overall score
    const score = this.calculateOverallScore(sections);

    // Generate recommendations
    const recommendations = this.generateRecommendations(
      sections,
      contentAnalysis,
      keywordAnalysis,
      readabilityMetrics,
      linkAnalysis,
      mediaAnalysis
    );

    return {
      url,
      targetKeyword,
      timestamp: new Date(),
      score,
      sections,
      contentAnalysis,
      keywordAnalysis,
      readabilityMetrics,
      linkAnalysis,
      mediaAnalysis,
      recommendations,
    };
  }

  private analyzeContent($: cheerio.CheerioAPI): ContentAnalysis {
    // Extract main content (excluding nav, footer, etc.)
    const mainContent = this.extractMainContent($);

    // Word count
    const text = mainContent.replace(/\s+/g, ' ').trim();
    const words = this.tokenizer.tokenize(text.toLowerCase());
    const wordCount = words.length;

    // Paragraphs
    const paragraphs = mainContent.split('\n\n').filter(p => p.trim().length > 0).length;

    // Sentences
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;

    // Averages
    const averageWordsPerSentence = sentences > 0 ? wordCount / sentences : 0;
    const averageSentencesPerParagraph = paragraphs > 0 ? sentences / paragraphs : 0;

    // Unique words
    const uniqueWords = new Set(words.filter(w => !this.stopwords.has(w))).size;

    // Content depth
    let contentDepth: 'shallow' | 'moderate' | 'comprehensive' = 'shallow';
    if (wordCount > 2000) contentDepth = 'comprehensive';
    else if (wordCount > 800) contentDepth = 'moderate';

    // Topic coverage (simplified - would use NLP for real analysis)
    const topicCoverage = this.extractTopics(words);

    return {
      wordCount,
      paragraphs,
      sentences,
      averageWordsPerSentence,
      averageSentencesPerParagraph,
      uniqueWords,
      contentDepth,
      topicCoverage,
    };
  }

  private analyzeKeywords(
    $: cheerio.CheerioAPI,
    html: string,
    url: string,
    targetKeyword?: string
  ): KeywordAnalysis {
    if (!targetKeyword) {
      return {
        keywordDensity: 0,
        keywordFrequency: 0,
        keywordPositions: {
          inTitle: false,
          inH1: false,
          inFirstParagraph: false,
          inMetaDescription: false,
          inURL: false,
          inImageAlt: false,
        },
        relatedKeywords: [],
        lsiKeywords: [],
        keywordProminence: 0,
      };
    }

    const keyword = targetKeyword.toLowerCase();
    const text = this.extractMainContent($).toLowerCase();
    const words = this.tokenizer.tokenize(text);

    // Keyword frequency and density
    const keywordFrequency = this.countKeywordOccurrences(text, keyword);
    const keywordDensity = (keywordFrequency / words.length) * 100;

    // Keyword positions
    const title = $('title').text().toLowerCase();
    const h1 = $('h1').first().text().toLowerCase();
    const firstParagraph = $('p').first().text().toLowerCase();
    const metaDescription = $('meta[name="description"]').attr('content')?.toLowerCase() || '';
    const imageAlts = $('img')
      .map((_, img) => $(img).attr('alt')?.toLowerCase() || '')
      .get()
      .join(' ');

    const keywordPositions = {
      inTitle: title.includes(keyword),
      inH1: h1.includes(keyword),
      inFirstParagraph: firstParagraph.includes(keyword),
      inMetaDescription: metaDescription.includes(keyword),
      inURL: url.toLowerCase().includes(keyword.replace(/\s+/g, '-')),
      inImageAlt: imageAlts.includes(keyword),
    };

    // Keyword prominence (position of first occurrence)
    const firstOccurrenceIndex = text.indexOf(keyword);
    const keywordProminence = firstOccurrenceIndex >= 0 ? (1 - firstOccurrenceIndex / text.length) * 100 : 0;

    // Related keywords (simplified - would use semantic analysis)
    const relatedKeywords = this.findRelatedKeywords(words, keyword);

    // LSI keywords (Latent Semantic Indexing)
    const lsiKeywords = this.findLSIKeywords(words, keyword);

    return {
      targetKeyword,
      keywordDensity,
      keywordFrequency,
      keywordPositions,
      relatedKeywords,
      lsiKeywords,
      keywordProminence,
    };
  }

  private analyzeReadability($: cheerio.CheerioAPI): ReadabilityMetrics {
    const text = this.extractMainContent($);
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = this.tokenizer.tokenize(text);
    const syllables = words.reduce((sum, word) => sum + this.countSyllables(word), 0);

    // Flesch Reading Ease
    const fleschReadingEase = this.calculateFleschReadingEase(
      words.length,
      sentences.length,
      syllables
    );

    // Flesch-Kincaid Grade Level
    const fleschKincaidGrade = this.calculateFleschKincaidGrade(
      words.length,
      sentences.length,
      syllables
    );

    // Reading level
    let readingLevel = 'Very Easy';
    if (fleschReadingEase < 30) readingLevel = 'Very Difficult';
    else if (fleschReadingEase < 50) readingLevel = 'Difficult';
    else if (fleschReadingEase < 60) readingLevel = 'Fairly Difficult';
    else if (fleschReadingEase < 70) readingLevel = 'Standard';
    else if (fleschReadingEase < 80) readingLevel = 'Fairly Easy';
    else if (fleschReadingEase < 90) readingLevel = 'Easy';

    // Estimated reading time (200 words per minute average)
    const estimatedReadingTime = Math.ceil(words.length / 200);

    // Passive voice percentage (simplified)
    const passiveVoicePercentage = this.calculatePassiveVoicePercentage(sentences);

    // Transition words percentage
    const transitionWordsPercentage = this.calculateTransitionWordsPercentage(words);

    // Sentence variety
    const sentenceVariety = this.calculateSentenceVariety(sentences);

    return {
      fleschReadingEase,
      fleschKincaidGrade,
      readingLevel,
      estimatedReadingTime,
      passiveVoicePercentage,
      transitionWordsPercentage,
      sentenceVariety,
    };
  }

  private analyzeLinks($: cheerio.CheerioAPI, currentUrl: string): LinkAnalysis {
    const domain = new URL(currentUrl).origin;

    // Internal links
    const internalLinkElements = $('a[href]').filter((_, el) => {
      const href = $(el).attr('href') || '';
      return href.startsWith('/') || href.startsWith(domain);
    });

    const internalLinks = {
      total: internalLinkElements.length,
      unique: new Set(internalLinkElements.map((_, el) => $(el).attr('href')).get()).size,
      broken: 0, // Would need to actually check URLs
      nofollow: internalLinkElements.filter((_, el) => $(el).attr('rel')?.includes('nofollow')).length,
      links: internalLinkElements
        .map((_, el) => ({
          url: $(el).attr('href') || '',
          text: $(el).text().trim(),
          nofollow: $(el).attr('rel')?.includes('nofollow') || false,
        }))
        .get(),
    };

    // External links
    const externalLinkElements = $('a[href^="http"]').filter((_, el) => {
      const href = $(el).attr('href') || '';
      return !href.startsWith(domain);
    });

    const externalLinks = {
      total: externalLinkElements.length,
      unique: new Set(externalLinkElements.map((_, el) => $(el).attr('href')).get()).size,
      nofollow: externalLinkElements.filter((_, el) => $(el).attr('rel')?.includes('nofollow')).length,
      links: externalLinkElements
        .map((_, el) => {
          const url = $(el).attr('href') || '';
          return {
            url,
            text: $(el).text().trim(),
            nofollow: $(el).attr('rel')?.includes('nofollow') || false,
            domain: this.extractDomain(url),
          };
        })
        .get(),
    };

    // Anchor text diversity
    const anchorTexts = [...internalLinks.links, ...externalLinks.links].map(l => l.text);
    const uniqueAnchors = new Set(anchorTexts.filter(t => t.length > 0));
    const anchorTextDiversity =
      anchorTexts.length > 0 ? (uniqueAnchors.size / anchorTexts.length) * 100 : 100;

    // Link distribution
    let linkDistribution: 'poor' | 'fair' | 'good' = 'good';
    const totalLinks = internalLinks.total + externalLinks.total;
    if (totalLinks < 3) linkDistribution = 'poor';
    else if (totalLinks > 100) linkDistribution = 'fair';

    return {
      internalLinks,
      externalLinks,
      anchorTextDiversity,
      linkDistribution,
    };
  }

  private analyzeMedia($: cheerio.CheerioAPI): MediaAnalysis {
    // Images
    const images = $('img');
    const imagesWithAlt = images.filter((_, img) => $(img).attr('alt')).length;
    const altTexts = images
      .map((_, img) => $(img).attr('alt') || '')
      .get()
      .filter(alt => alt.length > 0);

    // Videos
    const videos = $('video, iframe[src*="youtube"], iframe[src*="vimeo"]');
    const embeddedVideos = $('iframe[src*="youtube"], iframe[src*="vimeo"]').length;

    // Media ratio (images per 100 words)
    const wordCount = this.tokenizer.tokenize(this.extractMainContent($)).length;
    const mediaRatio = wordCount > 0 ? (images.length / wordCount) * 100 : 0;

    return {
      images: {
        total: images.length,
        withAlt: imagesWithAlt,
        withoutAlt: images.length - imagesWithAlt,
        optimized: 0, // Would need to check file sizes/formats
        altTexts,
      },
      videos: {
        total: videos.length,
        embedded: embeddedVideos,
        hosted: videos.length - embeddedVideos,
      },
      mediaRatio,
    };
  }

  private scoreContent(content: ContentAnalysis, keywords: KeywordAnalysis): SectionScore {
    const checks = [
      {
        name: 'Word Count',
        passed: content.wordCount >= 300,
        message:
          content.wordCount >= 300
            ? `✓ ${content.wordCount} words (good)`
            : `✗ Only ${content.wordCount} words (aim for 300+)`,
      },
      {
        name: 'Content Depth',
        passed: content.contentDepth !== 'shallow',
        message: `Content depth: ${content.contentDepth}`,
      },
      {
        name: 'Paragraphs',
        passed: content.paragraphs >= 3,
        message: `${content.paragraphs} paragraphs`,
      },
      {
        name: 'Vocabulary',
        passed: content.uniqueWords / content.wordCount > 0.4,
        message: `${content.uniqueWords} unique words`,
      },
    ];

    const passed = checks.filter(c => c.passed).length;
    const score = (passed / checks.length) * 100;

    return { score, checks };
  }

  private scoreKeywords(keywords: KeywordAnalysis): SectionScore {
    if (!keywords.targetKeyword) {
      return {
        score: 0,
        checks: [{ name: 'No Target Keyword', passed: false, message: 'No target keyword specified' }],
      };
    }

    const checks = [
      {
        name: 'Keyword Density',
        passed: keywords.keywordDensity >= 0.5 && keywords.keywordDensity <= 2.5,
        message: `${keywords.keywordDensity.toFixed(2)}% density`,
      },
      {
        name: 'In Title',
        passed: keywords.keywordPositions.inTitle,
        message: keywords.keywordPositions.inTitle ? '✓ In title' : '✗ Not in title',
      },
      {
        name: 'In H1',
        passed: keywords.keywordPositions.inH1,
        message: keywords.keywordPositions.inH1 ? '✓ In H1' : '✗ Not in H1',
      },
      {
        name: 'In First Paragraph',
        passed: keywords.keywordPositions.inFirstParagraph,
        message: keywords.keywordPositions.inFirstParagraph
          ? '✓ In first paragraph'
          : '✗ Not in first paragraph',
      },
      {
        name: 'In URL',
        passed: keywords.keywordPositions.inURL,
        message: keywords.keywordPositions.inURL ? '✓ In URL' : '✗ Not in URL',
      },
      {
        name: 'Keyword Prominence',
        passed: keywords.keywordProminence > 50,
        message: `${keywords.keywordProminence.toFixed(0)}% prominence`,
      },
    ];

    const passed = checks.filter(c => c.passed).length;
    const score = (passed / checks.length) * 100;

    return { score, checks };
  }

  private scoreReadability(readability: ReadabilityMetrics): SectionScore {
    const checks = [
      {
        name: 'Reading Ease',
        passed: readability.fleschReadingEase >= 60,
        message: `${readability.fleschReadingEase.toFixed(0)} score (${readability.readingLevel})`,
      },
      {
        name: 'Grade Level',
        passed: readability.fleschKincaidGrade <= 10,
        message: `Grade ${readability.fleschKincaidGrade.toFixed(1)}`,
      },
      {
        name: 'Passive Voice',
        passed: readability.passiveVoicePercentage < 10,
        message: `${readability.passiveVoicePercentage.toFixed(1)}% passive voice`,
      },
      {
        name: 'Transition Words',
        passed: readability.transitionWordsPercentage >= 20,
        message: `${readability.transitionWordsPercentage.toFixed(1)}% transition words`,
      },
    ];

    const passed = checks.filter(c => c.passed).length;
    const score = (passed / checks.length) * 100;

    return { score, checks };
  }

  private scoreLinks(links: LinkAnalysis): SectionScore {
    const checks = [
      {
        name: 'Internal Links',
        passed: links.internalLinks.total >= 3,
        message: `${links.internalLinks.total} internal links`,
      },
      {
        name: 'External Links',
        passed: links.externalLinks.total >= 2,
        message: `${links.externalLinks.total} external links`,
      },
      {
        name: 'Anchor Diversity',
        passed: links.anchorTextDiversity >= 70,
        message: `${links.anchorTextDiversity.toFixed(0)}% diversity`,
      },
      {
        name: 'Link Distribution',
        passed: links.linkDistribution !== 'poor',
        message: `${links.linkDistribution} distribution`,
      },
    ];

    const passed = checks.filter(c => c.passed).length;
    const score = (passed / checks.length) * 100;

    return { score, checks };
  }

  private scoreMedia(media: MediaAnalysis, wordCount: number): SectionScore {
    const checks = [
      {
        name: 'Images Present',
        passed: media.images.total > 0,
        message: `${media.images.total} images`,
      },
      {
        name: 'Alt Attributes',
        passed: media.images.withAlt === media.images.total,
        message: `${media.images.withAlt}/${media.images.total} with alt text`,
      },
      {
        name: 'Media Ratio',
        passed: media.mediaRatio >= 1 && media.mediaRatio <= 5,
        message: `${media.mediaRatio.toFixed(1)} images per 100 words`,
      },
    ];

    const passed = checks.filter(c => c.passed).length;
    const score = (passed / checks.length) * 100;

    return { score, checks };
  }

  private calculateOverallScore(sections: OnPageSEOReport['sections']): number {
    const weights = {
      content: 25,
      keywords: 30,
      readability: 20,
      links: 15,
      media: 10,
    };

    let weightedSum = 0;
    let totalWeight = 0;

    for (const [section, weight] of Object.entries(weights)) {
      weightedSum += sections[section as keyof typeof sections].score * weight;
      totalWeight += weight;
    }

    return Math.round(weightedSum / totalWeight);
  }

  private generateRecommendations(
    sections: OnPageSEOReport['sections'],
    content: ContentAnalysis,
    keywords: KeywordAnalysis,
    readability: ReadabilityMetrics,
    links: LinkAnalysis,
    media: MediaAnalysis
  ): OnPageRecommendation[] {
    const recommendations: OnPageRecommendation[] = [];

    // Content recommendations
    if (content.wordCount < 300) {
      recommendations.push({
        priority: 'high',
        category: 'Content',
        title: 'Increase Content Length',
        description: `Current word count is ${content.wordCount}. Aim for at least 300 words.`,
        impact: 'Longer content tends to rank better and provide more value',
        actionItems: [
          'Add more detailed information',
          'Include examples and use cases',
          'Address related questions',
        ],
      });
    }

    // Keyword recommendations
    if (keywords.targetKeyword && !keywords.keywordPositions.inTitle) {
      recommendations.push({
        priority: 'critical',
        category: 'Keywords',
        title: 'Add Target Keyword to Title',
        description: 'Target keyword is not present in the page title',
        impact: 'Title is one of the strongest SEO signals',
        actionItems: ['Include target keyword naturally in the title tag', 'Keep title under 60 characters'],
      });
    }

    // Readability recommendations
    if (readability.fleschReadingEase < 60) {
      recommendations.push({
        priority: 'medium',
        category: 'Readability',
        title: 'Improve Readability',
        description: `Reading ease score is ${readability.fleschReadingEase.toFixed(0)} (should be 60+)`,
        impact: 'Better readability improves user engagement and dwell time',
        actionItems: [
          'Use shorter sentences',
          'Break up long paragraphs',
          'Use simpler vocabulary where appropriate',
        ],
      });
    }

    // Link recommendations
    if (links.internalLinks.total < 3) {
      recommendations.push({
        priority: 'medium',
        category: 'Links',
        title: 'Add More Internal Links',
        description: 'Only ' + links.internalLinks.total + ' internal links found',
        impact: 'Internal linking helps distribute page authority and improve navigation',
        actionItems: ['Link to related content', 'Use descriptive anchor text', 'Aim for 3-5 internal links'],
      });
    }

    // Media recommendations
    if (media.images.withoutAlt > 0) {
      recommendations.push({
        priority: 'high',
        category: 'Media',
        title: 'Add Alt Text to Images',
        description: `${media.images.withoutAlt} images are missing alt attributes`,
        impact: 'Alt text improves accessibility and SEO',
        actionItems: [
          'Add descriptive alt text to all images',
          'Include target keyword in at least one image alt tag',
        ],
      });
    }

    return recommendations.sort((a, b) => {
      const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    });
  }

  // Helper methods
  private extractMainContent($: cheerio.CheerioAPI): string {
    // Remove non-content elements
    $('script, style, nav, header, footer, aside').remove();

    // Get main content
    const main = $('main, article, [role="main"]').first();
    return main.length > 0 ? main.text() : $('body').text();
  }

  private extractTopics(words: string[]): string[] {
    // Simple topic extraction - would use TF-IDF or topic modeling in production
    const wordFreq: Record<string, number> = {};

    words
      .filter(w => w.length > 4 && !this.stopwords.has(w))
      .forEach(word => {
        wordFreq[word] = (wordFreq[word] || 0) + 1;
      });

    return Object.entries(wordFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
  }

  private countKeywordOccurrences(text: string, keyword: string): number {
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const matches = text.match(regex);
    return matches ? matches.length : 0;
  }

  private findRelatedKeywords(
    words: string[],
    targetKeyword: string
  ): Array<{ keyword: string; frequency: number; relevance: number }> {
    // Simplified - would use word embeddings in production
    const keywordWords = targetKeyword.split(/\s+/);
    const related: Record<string, number> = {};

    words
      .filter(w => w.length > 3 && !this.stopwords.has(w) && !keywordWords.includes(w))
      .forEach(word => {
        related[word] = (related[word] || 0) + 1;
      });

    return Object.entries(related)
      .map(([keyword, frequency]) => ({
        keyword,
        frequency,
        relevance: Math.min(100, frequency * 10),
      }))
      .sort((a, b) => b.relevance - a.relevance)
      .slice(0, 10);
  }

  private findLSIKeywords(words: string[], targetKeyword: string): string[] {
    // Simplified LSI - would use semantic analysis in production
    return this.findRelatedKeywords(words, targetKeyword)
      .slice(0, 5)
      .map(k => k.keyword);
  }

  private countSyllables(word: string): number {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;

    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');

    const matches = word.match(/[aeiouy]{1,2}/g);
    return matches ? matches.length : 1;
  }

  private calculateFleschReadingEase(words: number, sentences: number, syllables: number): number {
    if (sentences === 0 || words === 0) return 0;
    return 206.835 - 1.015 * (words / sentences) - 84.6 * (syllables / words);
  }

  private calculateFleschKincaidGrade(words: number, sentences: number, syllables: number): number {
    if (sentences === 0 || words === 0) return 0;
    return 0.39 * (words / sentences) + 11.8 * (syllables / words) - 15.59;
  }

  private calculatePassiveVoicePercentage(sentences: string[]): number {
    // Simplified passive voice detection
    const passiveIndicators = /\b(is|are|was|were|be|been|being)\s+\w+ed\b/i;
    const passiveSentences = sentences.filter(s => passiveIndicators.test(s)).length;
    return sentences.length > 0 ? (passiveSentences / sentences.length) * 100 : 0;
  }

  private calculateTransitionWordsPercentage(words: string[]): number {
    const transitionWords = new Set([
      'however',
      'therefore',
      'moreover',
      'furthermore',
      'additionally',
      'consequently',
      'nevertheless',
      'meanwhile',
      'although',
      'because',
      'since',
      'thus',
      'hence',
    ]);

    const transitionCount = words.filter(w => transitionWords.has(w.toLowerCase())).length;
    return words.length > 0 ? (transitionCount / words.length) * 100 : 0;
  }

  private calculateSentenceVariety(sentences: string[]): number {
    if (sentences.length === 0) return 0;

    const lengths = sentences.map(s => s.split(/\s+/).length);
    const avgLength = lengths.reduce((sum, l) => sum + l, 0) / lengths.length;
    const variance =
      lengths.reduce((sum, l) => sum + Math.pow(l - avgLength, 2), 0) / lengths.length;

    // Higher variance = more variety
    return Math.min(100, variance * 2);
  }

  private extractDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return 'unknown';
    }
  }
}

export default OnPageSEOAnalyzer;
