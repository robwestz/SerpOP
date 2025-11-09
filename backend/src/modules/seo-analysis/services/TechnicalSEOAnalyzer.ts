import { Injectable } from '@nestjs/common';
import { Logger } from '../../../utils/logger';
import * as cheerio from 'cheerio';
import axios from 'axios';

export interface TechnicalSEOReport {
  url: string;
  timestamp: Date;
  overallScore: number; // 0-100
  categories: {
    crawlability: CategoryScore;
    indexability: CategoryScore;
    performance: CategoryScore;
    mobileFriendly: CategoryScore;
    security: CategoryScore;
    structured data: CategoryScore;
  };
  issues: TechnicalIssue[];
  recommendations: Recommendation[];
  metrics: TechnicalMetrics;
}

export interface CategoryScore {
  score: number; // 0-100
  weight: number; // contribution to overall score
  passed: number;
  failed: number;
  warnings: number;
}

export interface TechnicalIssue {
  id: string;
  category: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  description: string;
  element?: string;
  location?: string;
  impact: string;
  fix: string;
}

export interface Recommendation {
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  impact: string;
  effort: 'low' | 'medium' | 'high';
  steps: string[];
}

export interface TechnicalMetrics {
  pageSize: number; // bytes
  loadTime: number; // milliseconds
  totalRequests: number;
  htmlSize: number;
  cssSize: number;
  jsSize: number;
  imageSize: number;
  redirects: number;
  internalLinks: number;
  externalLinks: number;
  images: number;
  scripts: number;
  stylesheets: number;
}

@Injectable()
export class TechnicalSEOAnalyzer {
  private logger: Logger;

  constructor() {
    this.logger = new Logger('TechnicalSEOAnalyzer');
  }

  public async analyzePage(url: string): Promise<TechnicalSEOReport> {
    this.logger.info(`Starting technical SEO analysis for: ${url}`);

    const startTime = Date.now();

    try {
      // Fetch page
      const response = await this.fetchPage(url);
      const html = response.data;
      const headers = response.headers;

      // Parse HTML
      const $ = cheerio.load(html);

      // Run all analysis categories
      const [
        crawlability,
        indexability,
        performance,
        mobileFriendly,
        security,
        structuredData,
      ] = await Promise.all([
        this.analyzeCrawlability($, url, headers),
        this.analyzeIndexability($, headers),
        this.analyzePerformance($, url, response),
        this.analyzeMobileFriendliness($),
        this.analyzeSecurity($, url, headers),
        this.analyzeStructuredData($),
      ]);

      // Collect all issues
      const issues: TechnicalIssue[] = [
        ...crawlability.issues,
        ...indexability.issues,
        ...performance.issues,
        ...mobileFriendly.issues,
        ...security.issues,
        ...structuredData.issues,
      ];

      // Calculate category scores
      const categories = {
        crawlability: this.calculateCategoryScore(crawlability.issues, 15),
        indexability: this.calculateCategoryScore(indexability.issues, 20),
        performance: this.calculateCategoryScore(performance.issues, 20),
        mobileFriendly: this.calculateCategoryScore(mobileFriendly.issues, 15),
        security: this.calculateCategoryScore(security.issues, 15),
        'structured data': this.calculateCategoryScore(structuredData.issues, 15),
      };

      // Calculate overall score
      const overallScore = this.calculateOverallScore(categories);

      // Generate recommendations
      const recommendations = this.generateRecommendations(issues);

      // Calculate metrics
      const metrics = this.calculateMetrics($, html, response);

      const endTime = Date.now();
      this.logger.info(`Technical SEO analysis completed in ${endTime - startTime}ms`, {
        url,
        overallScore,
        issuesFound: issues.length,
      });

      return {
        url,
        timestamp: new Date(),
        overallScore,
        categories,
        issues,
        recommendations,
        metrics,
      };
    } catch (error) {
      this.logger.error('Technical SEO analysis failed', { url, error });
      throw error;
    }
  }

  private async fetchPage(url: string): Promise<any> {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SEO-Platform-Bot/1.0)',
      },
      timeout: 30000,
      maxRedirects: 5,
      validateStatus: () => true, // Don't throw on any status
    });

    return response;
  }

  private async analyzeCrawlability(
    $: cheerio.CheerioAPI,
    url: string,
    headers: any
  ): Promise<{ issues: TechnicalIssue[] }> {
    const issues: TechnicalIssue[] = [];

    // Check robots.txt
    try {
      const domain = new URL(url).origin;
      const robotsUrl = `${domain}/robots.txt`;
      const robotsResponse = await axios.get(robotsUrl, { timeout: 5000 });

      if (robotsResponse.status === 404) {
        issues.push({
          id: 'robots-missing',
          category: 'crawlability',
          severity: 'low',
          title: 'Missing robots.txt',
          description: 'No robots.txt file found',
          impact: 'Search engines may have unclear crawling instructions',
          fix: 'Create a robots.txt file with proper directives',
        });
      } else {
        // Check if current page is disallowed
        const robotsTxt = robotsResponse.data;
        if (this.isDisallowedByRobots(robotsTxt, url)) {
          issues.push({
            id: 'robots-disallowed',
            category: 'crawlability',
            severity: 'critical',
            title: 'Page blocked by robots.txt',
            description: 'This page is disallowed in robots.txt',
            impact: 'Search engines cannot crawl this page',
            fix: 'Remove disallow directive for this URL in robots.txt',
          });
        }
      }
    } catch (error) {
      // Robots.txt check failed, continue
    }

    // Check meta robots
    const metaRobots = $('meta[name="robots"]').attr('content');
    if (metaRobots) {
      if (metaRobots.includes('noindex')) {
        issues.push({
          id: 'meta-noindex',
          category: 'crawlability',
          severity: 'critical',
          title: 'Meta robots noindex',
          description: 'Page has noindex directive',
          element: '<meta name="robots" content="' + metaRobots + '">',
          impact: 'Page will not be indexed by search engines',
          fix: 'Remove noindex directive if page should be indexed',
        });
      }

      if (metaRobots.includes('nofollow')) {
        issues.push({
          id: 'meta-nofollow',
          category: 'crawlability',
          severity: 'high',
          title: 'Meta robots nofollow',
          description: 'Page has nofollow directive',
          element: '<meta name="robots" content="' + metaRobots + '">',
          impact: 'Links on this page will not be followed',
          fix: 'Remove nofollow directive if links should be followed',
        });
      }
    }

    // Check X-Robots-Tag header
    const xRobotsTag = headers['x-robots-tag'];
    if (xRobotsTag && xRobotsTag.includes('noindex')) {
      issues.push({
        id: 'header-noindex',
        category: 'crawlability',
        severity: 'critical',
        title: 'X-Robots-Tag noindex',
        description: 'HTTP header contains noindex directive',
        impact: 'Page will not be indexed by search engines',
        fix: 'Remove X-Robots-Tag noindex header',
      });
    }

    // Check sitemap
    try {
      const domain = new URL(url).origin;
      const sitemapUrl = `${domain}/sitemap.xml`;
      const sitemapResponse = await axios.get(sitemapUrl, { timeout: 5000 });

      if (sitemapResponse.status === 404) {
        issues.push({
          id: 'sitemap-missing',
          category: 'crawlability',
          severity: 'medium',
          title: 'Missing XML sitemap',
          description: 'No sitemap.xml file found',
          impact: 'Search engines may not discover all pages efficiently',
          fix: 'Create and submit an XML sitemap',
        });
      }
    } catch (error) {
      // Sitemap check failed
    }

    // Check canonical tag
    const canonical = $('link[rel="canonical"]').attr('href');
    if (!canonical) {
      issues.push({
        id: 'canonical-missing',
        category: 'crawlability',
        severity: 'medium',
        title: 'Missing canonical tag',
        description: 'No canonical URL specified',
        impact: 'May lead to duplicate content issues',
        fix: 'Add a canonical tag pointing to the preferred URL',
      });
    } else {
      // Check if canonical URL is absolute
      if (!canonical.startsWith('http')) {
        issues.push({
          id: 'canonical-relative',
          category: 'crawlability',
          severity: 'low',
          title: 'Relative canonical URL',
          description: 'Canonical URL should be absolute',
          element: '<link rel="canonical" href="' + canonical + '">',
          impact: 'May cause canonical interpretation issues',
          fix: 'Use absolute URLs for canonical tags',
        });
      }
    }

    // Check pagination
    const prevLink = $('link[rel="prev"]').length;
    const nextLink = $('link[rel="next"]').length;

    if ((prevLink && !nextLink) || (!prevLink && nextLink)) {
      issues.push({
        id: 'pagination-incomplete',
        category: 'crawlability',
        severity: 'low',
        title: 'Incomplete pagination markup',
        description: 'rel="prev" or rel="next" is missing its counterpart',
        impact: 'Search engines may not understand pagination correctly',
        fix: 'Ensure both prev and next links are present where appropriate',
      });
    }

    return { issues };
  }

  private async analyzeIndexability(
    $: cheerio.CheerioAPI,
    headers: any
  ): Promise<{ issues: TechnicalIssue[] }> {
    const issues: TechnicalIssue[] = [];

    // Check title tag
    const title = $('title').text();
    if (!title) {
      issues.push({
        id: 'title-missing',
        category: 'indexability',
        severity: 'critical',
        title: 'Missing title tag',
        description: 'Page has no title tag',
        impact: 'Critical for search engine rankings and CTR',
        fix: 'Add a unique, descriptive title tag (50-60 characters)',
      });
    } else {
      if (title.length < 30) {
        issues.push({
          id: 'title-short',
          category: 'indexability',
          severity: 'medium',
          title: 'Title too short',
          description: `Title is only ${title.length} characters`,
          element: `<title>${title}</title>`,
          impact: 'May not fully describe page content',
          fix: 'Expand title to 50-60 characters',
        });
      } else if (title.length > 60) {
        issues.push({
          id: 'title-long',
          category: 'indexability',
          severity: 'medium',
          title: 'Title too long',
          description: `Title is ${title.length} characters (may be truncated)`,
          element: `<title>${title}</title>`,
          impact: 'Title may be truncated in search results',
          fix: 'Reduce title to 50-60 characters',
        });
      }
    }

    // Check meta description
    const description = $('meta[name="description"]').attr('content');
    if (!description) {
      issues.push({
        id: 'description-missing',
        category: 'indexability',
        severity: 'high',
        title: 'Missing meta description',
        description: 'Page has no meta description',
        impact: 'Lower CTR in search results',
        fix: 'Add a compelling meta description (120-160 characters)',
      });
    } else {
      if (description.length < 70) {
        issues.push({
          id: 'description-short',
          category: 'indexability',
          severity: 'medium',
          title: 'Meta description too short',
          description: `Description is only ${description.length} characters`,
          impact: 'May not provide enough context in search results',
          fix: 'Expand description to 120-160 characters',
        });
      } else if (description.length > 160) {
        issues.push({
          id: 'description-long',
          category: 'indexability',
          severity: 'medium',
          title: 'Meta description too long',
          description: `Description is ${description.length} characters`,
          impact: 'Description may be truncated in search results',
          fix: 'Reduce description to 120-160 characters',
        });
      }
    }

    // Check H1 tag
    const h1Tags = $('h1');
    if (h1Tags.length === 0) {
      issues.push({
        id: 'h1-missing',
        category: 'indexability',
        severity: 'high',
        title: 'Missing H1 tag',
        description: 'Page has no H1 heading',
        impact: 'Important for SEO and content structure',
        fix: 'Add a single, descriptive H1 tag',
      });
    } else if (h1Tags.length > 1) {
      issues.push({
        id: 'h1-multiple',
        category: 'indexability',
        severity: 'medium',
        title: 'Multiple H1 tags',
        description: `Page has ${h1Tags.length} H1 tags`,
        impact: 'May confuse search engines about main topic',
        fix: 'Use only one H1 tag per page',
      });
    }

    // Check heading hierarchy
    const headings = $('h1, h2, h3, h4, h5, h6')
      .map((_, el) => $(el).prop('tagName'))
      .get();

    if (headings.length > 0 && !this.isValidHeadingHierarchy(headings)) {
      issues.push({
        id: 'heading-hierarchy',
        category: 'indexability',
        severity: 'low',
        title: 'Improper heading hierarchy',
        description: 'Heading levels are skipped or out of order',
        impact: 'Reduced content structure clarity',
        fix: 'Use headings in hierarchical order (H1 → H2 → H3)',
      });
    }

    // Check for duplicate content meta tags
    if ($('meta[name="description"]').length > 1) {
      issues.push({
        id: 'duplicate-meta-description',
        category: 'indexability',
        severity: 'medium',
        title: 'Duplicate meta description tags',
        description: 'Multiple meta description tags found',
        impact: 'Unpredictable which description search engines will use',
        fix: 'Keep only one meta description tag',
      });
    }

    return { issues };
  }

  private async analyzePerformance(
    $: cheerio.CheerioAPI,
    url: string,
    response: any
  ): Promise<{ issues: TechnicalIssue[] }> {
    const issues: TechnicalIssue[] = [];

    // Check page size
    const html = response.data;
    const pageSize = Buffer.byteLength(html, 'utf8');

    if (pageSize > 1024 * 1024) {
      // > 1MB
      issues.push({
        id: 'page-size-large',
        category: 'performance',
        severity: 'high',
        title: 'Large page size',
        description: `Page size is ${(pageSize / 1024 / 1024).toFixed(2)}MB`,
        impact: 'Slow loading times, especially on mobile',
        fix: 'Optimize images, minify CSS/JS, remove unused code',
      });
    }

    // Check image optimization
    const images = $('img');
    let imagesWithoutAlt = 0;
    let largeImages = 0;

    images.each((_, img) => {
      if (!$(img).attr('alt')) {
        imagesWithoutAlt++;
      }

      const src = $(img).attr('src');
      if (src && !src.includes('.webp') && !src.includes('.svg')) {
        // Check if modern format is used
        largeImages++;
      }
    });

    if (imagesWithoutAlt > 0) {
      issues.push({
        id: 'images-missing-alt',
        category: 'performance',
        severity: 'medium',
        title: 'Images missing alt attributes',
        description: `${imagesWithoutAlt} images without alt text`,
        impact: 'Accessibility issues and missed SEO opportunities',
        fix: 'Add descriptive alt attributes to all images',
      });
    }

    if (largeImages > 5) {
      issues.push({
        id: 'images-not-optimized',
        category: 'performance',
        severity: 'medium',
        title: 'Images not in modern formats',
        description: `${largeImages} images could use WebP or AVIF`,
        impact: 'Larger file sizes and slower loading',
        fix: 'Convert images to WebP or AVIF format',
      });
    }

    // Check render-blocking resources
    const renderBlockingCSS = $('link[rel="stylesheet"]').not('[media="print"]').length;
    const renderBlockingJS = $('script').not('[async]').not('[defer]').length;

    if (renderBlockingCSS > 3) {
      issues.push({
        id: 'render-blocking-css',
        category: 'performance',
        severity: 'high',
        title: 'Multiple render-blocking CSS files',
        description: `${renderBlockingCSS} stylesheets blocking render`,
        impact: 'Delayed First Contentful Paint',
        fix: 'Combine CSS files, inline critical CSS, defer non-critical CSS',
      });
    }

    if (renderBlockingJS > 5) {
      issues.push({
        id: 'render-blocking-js',
        category: 'performance',
        severity: 'high',
        title: 'Multiple render-blocking JavaScript files',
        description: `${renderBlockingJS} scripts blocking render`,
        impact: 'Delayed page interactivity',
        fix: 'Add async or defer attributes to non-critical scripts',
      });
    }

    // Check compression
    const contentEncoding = response.headers['content-encoding'];
    if (!contentEncoding || (!contentEncoding.includes('gzip') && !contentEncoding.includes('br'))) {
      issues.push({
        id: 'compression-disabled',
        category: 'performance',
        severity: 'high',
        title: 'No compression enabled',
        description: 'Response is not compressed',
        impact: 'Larger transfer sizes and slower loading',
        fix: 'Enable Gzip or Brotli compression on server',
      });
    }

    // Check caching
    const cacheControl = response.headers['cache-control'];
    if (!cacheControl) {
      issues.push({
        id: 'cache-control-missing',
        category: 'performance',
        severity: 'medium',
        title: 'Missing cache control headers',
        description: 'No caching directives found',
        impact: 'Unnecessary re-downloads of resources',
        fix: 'Add Cache-Control headers with appropriate max-age',
      });
    }

    return { issues };
  }

  private async analyzeMobileFriendliness(
    $: cheerio.CheerioAPI
  ): Promise<{ issues: TechnicalIssue[] }> {
    const issues: TechnicalIssue[] = [];

    // Check viewport meta tag
    const viewport = $('meta[name="viewport"]').attr('content');
    if (!viewport) {
      issues.push({
        id: 'viewport-missing',
        category: 'mobile',
        severity: 'critical',
        title: 'Missing viewport meta tag',
        description: 'No viewport tag found',
        impact: 'Page will not render properly on mobile devices',
        fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">',
      });
    } else {
      if (!viewport.includes('width=device-width')) {
        issues.push({
          id: 'viewport-incorrect',
          category: 'mobile',
          severity: 'high',
          title: 'Incorrect viewport configuration',
          description: 'Viewport should include width=device-width',
          element: '<meta name="viewport" content="' + viewport + '">',
          impact: 'Page may not scale correctly on mobile',
          fix: 'Update viewport to include width=device-width',
        });
      }
    }

    // Check for mobile-unfriendly elements
    const flash = $('embed[type="application/x-shockwave-flash"], object[type="application/x-shockwave-flash"]').length;
    if (flash > 0) {
      issues.push({
        id: 'flash-detected',
        category: 'mobile',
        severity: 'critical',
        title: 'Flash content detected',
        description: 'Page contains Flash elements',
        impact: 'Content not accessible on mobile devices',
        fix: 'Replace Flash with HTML5 alternatives',
      });
    }

    // Check tap targets
    const buttons = $('button, a, input[type="button"], input[type="submit"]');
    // This is a simplified check - real implementation would check actual sizes
    if (buttons.length > 20) {
      issues.push({
        id: 'tap-targets-check',
        category: 'mobile',
        severity: 'low',
        title: 'Review tap target sizes',
        description: 'Page has many interactive elements',
        impact: 'Small tap targets may be hard to use on mobile',
        fix: 'Ensure tap targets are at least 48x48px',
      });
    }

    // Check text size
    const fontSizes = $('body').css('font-size');
    // Simplified check - would need to parse actual CSS
    if (!fontSizes) {
      issues.push({
        id: 'font-size-check',
        category: 'mobile',
        severity: 'low',
        title: 'Review font sizes',
        description: 'Ensure text is readable on mobile',
        impact: 'Small text hard to read without zooming',
        fix: 'Use at least 16px base font size',
      });
    }

    return { issues };
  }

  private async analyzeSecurity(
    $: cheerio.CheerioAPI,
    url: string,
    headers: any
  ): Promise<{ issues: TechnicalIssue[] }> {
    const issues: TechnicalIssue[] = [];

    // Check HTTPS
    const urlObj = new URL(url);
    if (urlObj.protocol !== 'https:') {
      issues.push({
        id: 'https-missing',
        category: 'security',
        severity: 'critical',
        title: 'Not using HTTPS',
        description: 'Page is served over HTTP',
        impact: 'Security risk and ranking penalty',
        fix: 'Implement SSL certificate and redirect HTTP to HTTPS',
      });
    }

    // Check mixed content
    if (urlObj.protocol === 'https:') {
      const httpResources = $('img[src^="http:"], script[src^="http:"], link[href^="http:"]');
      if (httpResources.length > 0) {
        issues.push({
          id: 'mixed-content',
          category: 'security',
          severity: 'high',
          title: 'Mixed content detected',
          description: `${httpResources.length} HTTP resources on HTTPS page`,
          impact: 'Security warnings in browsers',
          fix: 'Update all resource URLs to use HTTPS',
        });
      }
    }

    // Check security headers
    const securityHeaders = {
      'strict-transport-security': 'HSTS header',
      'x-content-type-options': 'X-Content-Type-Options header',
      'x-frame-options': 'X-Frame-Options header',
      'x-xss-protection': 'X-XSS-Protection header',
      'content-security-policy': 'Content-Security-Policy header',
    };

    for (const [header, name] of Object.entries(securityHeaders)) {
      if (!headers[header]) {
        issues.push({
          id: `header-${header}`,
          category: 'security',
          severity: 'medium',
          title: `Missing ${name}`,
          description: `${name} not set`,
          impact: 'Reduced security against various attacks',
          fix: `Add ${name} to server configuration`,
        });
      }
    }

    return { issues };
  }

  private async analyzeStructuredData(
    $: cheerio.CheerioAPI
  ): Promise<{ issues: TechnicalIssue[] }> {
    const issues: TechnicalIssue[] = [];

    // Check for JSON-LD
    const jsonLdScripts = $('script[type="application/ld+json"]');

    if (jsonLdScripts.length === 0) {
      issues.push({
        id: 'structured-data-missing',
        category: 'structured-data',
        severity: 'medium',
        title: 'No structured data found',
        description: 'Page has no JSON-LD structured data',
        impact: 'Missed opportunities for rich snippets',
        fix: 'Add relevant Schema.org markup (Article, Product, FAQ, etc.)',
      });
    } else {
      // Validate JSON-LD
      jsonLdScripts.each((_, script) => {
        try {
          const content = $(script).html();
          if (content) {
            JSON.parse(content);
          }
        } catch (error) {
          issues.push({
            id: 'structured-data-invalid',
            category: 'structured-data',
            severity: 'high',
            title: 'Invalid JSON-LD',
            description: 'JSON-LD contains syntax errors',
            impact: 'Structured data will be ignored',
            fix: 'Fix JSON syntax errors in structured data',
          });
        }
      });
    }

    // Check for Open Graph tags
    const ogTags = $('meta[property^="og:"]').length;
    if (ogTags === 0) {
      issues.push({
        id: 'opengraph-missing',
        category: 'structured-data',
        severity: 'low',
        title: 'No Open Graph tags',
        description: 'Page has no Open Graph metadata',
        impact: 'Poor social media sharing appearance',
        fix: 'Add og:title, og:description, og:image, og:url tags',
      });
    }

    // Check for Twitter Card tags
    const twitterTags = $('meta[name^="twitter:"]').length;
    if (twitterTags === 0) {
      issues.push({
        id: 'twitter-cards-missing',
        category: 'structured-data',
        severity: 'low',
        title: 'No Twitter Card tags',
        description: 'Page has no Twitter Card metadata',
        impact: 'Poor Twitter sharing appearance',
        fix: 'Add twitter:card, twitter:title, twitter:description tags',
      });
    }

    return { issues };
  }

  private calculateCategoryScore(issues: TechnicalIssue[], weight: number): CategoryScore {
    const critical = issues.filter(i => i.severity === 'critical').length;
    const high = issues.filter(i => i.severity === 'high').length;
    const medium = issues.filter(i => i.severity === 'medium').length;
    const low = issues.filter(i => i.severity === 'low').length;

    // Deduct points based on severity
    let deductions = critical * 25 + high * 15 + medium * 8 + low * 3;
    let score = Math.max(0, 100 - deductions);

    return {
      score,
      weight,
      passed: 0, // Would need to track actual checks passed
      failed: critical + high,
      warnings: medium + low,
    };
  }

  private calculateOverallScore(categories: TechnicalSEOReport['categories']): number {
    let weightedSum = 0;
    let totalWeight = 0;

    for (const category of Object.values(categories)) {
      weightedSum += category.score * category.weight;
      totalWeight += category.weight;
    }

    return Math.round(weightedSum / totalWeight);
  }

  private generateRecommendations(issues: TechnicalIssue[]): Recommendation[] {
    const recommendations: Recommendation[] = [];

    // Group issues by category and generate recommendations
    const criticalIssues = issues.filter(i => i.severity === 'critical');
    const highIssues = issues.filter(i => i.severity === 'high');

    if (criticalIssues.length > 0) {
      recommendations.push({
        priority: 'high',
        title: 'Fix Critical Technical Issues',
        description: `${criticalIssues.length} critical issues found that prevent proper indexing`,
        impact: 'High - directly affects search engine visibility',
        effort: 'medium',
        steps: criticalIssues.map(i => i.fix),
      });
    }

    if (highIssues.length > 0) {
      recommendations.push({
        priority: 'high',
        title: 'Address High Priority Issues',
        description: `${highIssues.length} high priority issues affecting SEO performance`,
        impact: 'Medium - impacts rankings and user experience',
        effort: 'medium',
        steps: highIssues.map(i => i.fix),
      });
    }

    return recommendations;
  }

  private calculateMetrics(
    $: cheerio.CheerioAPI,
    html: string,
    response: any
  ): TechnicalMetrics {
    const pageSize = Buffer.byteLength(html, 'utf8');

    return {
      pageSize,
      loadTime: response.config?.timeout || 0,
      totalRequests: 1, // Would need to track all resource requests
      htmlSize: pageSize,
      cssSize: 0, // Would need to fetch and measure CSS files
      jsSize: 0, // Would need to fetch and measure JS files
      imageSize: 0, // Would need to fetch and measure images
      redirects: response.request?.res?.responseUrl !== response.config.url ? 1 : 0,
      internalLinks: $('a[href^="/"], a[href^="' + new URL(response.config.url).origin + '"]').length,
      externalLinks: $('a[href^="http"]').not('[href^="' + new URL(response.config.url).origin + '"]').length,
      images: $('img').length,
      scripts: $('script').length,
      stylesheets: $('link[rel="stylesheet"]').length,
    };
  }

  private isDisallowedByRobots(robotsTxt: string, url: string): boolean {
    // Simplified robots.txt parser
    const lines = robotsTxt.split('\n');
    let applies = false;
    const urlPath = new URL(url).pathname;

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed.toLowerCase().startsWith('user-agent:')) {
        const agent = trimmed.substring(11).trim();
        applies = agent === '*' || agent.toLowerCase().includes('bot');
      }

      if (applies && trimmed.toLowerCase().startsWith('disallow:')) {
        const path = trimmed.substring(9).trim();
        if (path === urlPath || (path.endsWith('*') && urlPath.startsWith(path.slice(0, -1)))) {
          return true;
        }
      }
    }

    return false;
  }

  private isValidHeadingHierarchy(headings: string[]): boolean {
    let currentLevel = 0;

    for (const heading of headings) {
      const level = parseInt(heading.charAt(1));

      if (level > currentLevel + 1) {
        return false; // Skipped a level
      }

      currentLevel = level;
    }

    return true;
  }
}

export default TechnicalSEOAnalyzer;
