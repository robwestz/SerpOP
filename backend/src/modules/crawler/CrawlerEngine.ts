import { Injectable } from '@nestjs/common';
import { Logger } from '../../utils/logger';
import { EventEmitter } from 'events';
import { URL } from 'url';

export interface CrawlConfig {
  startUrl: string;
  maxDepth?: number;
  maxPages?: number;
  maxConcurrency?: number;
  respectRobotsTxt?: boolean;
  followExternalLinks?: boolean;
  includeSubdomains?: boolean;
  userAgent?: string;
  requestDelay?: number; // milliseconds
  timeout?: number;
  maxRetries?: number;
  allowedDomains?: string[];
  excludedPaths?: string[];
  allowedFileTypes?: string[];
  extractContent?: boolean;
  renderJavaScript?: boolean;
  followRedirects?: boolean;
  maxRedirects?: number;
}

export interface CrawlResult {
  id: string;
  startUrl: string;
  config: CrawlConfig;
  status: 'running' | 'paused' | 'completed' | 'failed' | 'cancelled';
  startTime: Date;
  endTime?: Date;
  stats: CrawlStats;
  pages: CrawledPage[];
  errors: CrawlError[];
}

export interface CrawlStats {
  totalPages: number;
  successfulPages: number;
  failedPages: number;
  skippedPages: number;
  totalLinks: number;
  internalLinks: number;
  externalLinks: number;
  averageResponseTime: number;
  totalSize: number; // bytes
  maxDepthReached: number;
  crawlDuration: number; // milliseconds
}

export interface CrawledPage {
  url: string;
  statusCode: number;
  redirectedTo?: string;
  depth: number;
  title?: string;
  metaDescription?: string;
  h1?: string;
  contentLength: number;
  contentType?: string;
  responseTime: number;
  links: {
    internal: string[];
    external: string[];
  };
  images: string[];
  scripts: string[];
  stylesheets: string[];
  canonical?: string;
  robots?: string;
  schemaTypes?: string[];
  openGraph?: Record<string, string>;
  errors?: string[];
  crawledAt: Date;
}

export interface CrawlError {
  url: string;
  error: string;
  statusCode?: number;
  timestamp: Date;
}

export interface QueueItem {
  url: string;
  depth: number;
  parentUrl?: string;
  priority: number;
}

@Injectable()
export class CrawlerEngine extends EventEmitter {
  private logger: Logger;
  private activeCrawls: Map<string, CrawlResult> = new Map();
  private urlQueue: Map<string, QueueItem[]> = new Map();
  private visitedUrls: Map<string, Set<string>> = new Map();
  private crawlingUrls: Map<string, Set<string>> = new Map();

  constructor() {
    super();
    this.logger = new Logger('CrawlerEngine');
  }

  public async startCrawl(config: CrawlConfig): Promise<string> {
    const crawlId = this.generateCrawlId();

    // Initialize crawl result
    const crawlResult: CrawlResult = {
      id: crawlId,
      startUrl: config.startUrl,
      config: this.applyDefaults(config),
      status: 'running',
      startTime: new Date(),
      stats: {
        totalPages: 0,
        successfulPages: 0,
        failedPages: 0,
        skippedPages: 0,
        totalLinks: 0,
        internalLinks: 0,
        externalLinks: 0,
        averageResponseTime: 0,
        totalSize: 0,
        maxDepthReached: 0,
        crawlDuration: 0,
      },
      pages: [],
      errors: [],
    };

    this.activeCrawls.set(crawlId, crawlResult);
    this.urlQueue.set(crawlId, []);
    this.visitedUrls.set(crawlId, new Set());
    this.crawlingUrls.set(crawlId, new Set());

    // Add start URL to queue
    this.addToQueue(crawlId, config.startUrl, 0);

    this.logger.info(`Starting crawl ${crawlId} for ${config.startUrl}`);
    this.emit('crawl:started', { crawlId, startUrl: config.startUrl });

    // Start crawling process
    this.processCrawl(crawlId).catch(error => {
      this.logger.error(`Crawl ${crawlId} failed`, { error });
      crawlResult.status = 'failed';
      crawlResult.endTime = new Date();
      this.emit('crawl:failed', { crawlId, error });
    });

    return crawlId;
  }

  private async processCrawl(crawlId: string): Promise<void> {
    const crawlResult = this.activeCrawls.get(crawlId);
    if (!crawlResult) return;

    const config = crawlResult.config;
    const queue = this.urlQueue.get(crawlId)!;
    const visited = this.visitedUrls.get(crawlId)!;
    const crawling = this.crawlingUrls.get(crawlId)!;

    const activeTasks: Promise<void>[] = [];

    while (
      (queue.length > 0 || activeTasks.length > 0) &&
      crawlResult.status === 'running'
    ) {
      // Check limits
      if (config.maxPages && crawlResult.stats.totalPages >= config.maxPages) {
        this.logger.info(`Crawl ${crawlId} reached max pages limit`);
        break;
      }

      // Process URLs up to concurrency limit
      while (
        queue.length > 0 &&
        activeTasks.length < (config.maxConcurrency || 5) &&
        crawlResult.status === 'running'
      ) {
        const item = queue.shift()!;

        // Skip if already visited or currently crawling
        if (visited.has(item.url) || crawling.has(item.url)) {
          continue;
        }

        // Check depth limit
        if (config.maxDepth !== undefined && item.depth > config.maxDepth) {
          crawlResult.stats.skippedPages++;
          continue;
        }

        // Mark as being crawled
        crawling.add(item.url);

        // Crawl the URL
        const task = this.crawlPage(crawlId, item)
          .then(() => {
            visited.add(item.url);
            crawling.delete(item.url);
          })
          .catch(error => {
            this.logger.error(`Error crawling ${item.url}`, { error });
            crawling.delete(item.url);
            crawlResult.errors.push({
              url: item.url,
              error: error.message,
              timestamp: new Date(),
            });
          });

        activeTasks.push(task);

        // Apply request delay
        if (config.requestDelay) {
          await this.delay(config.requestDelay);
        }
      }

      // Wait for at least one task to complete
      if (activeTasks.length > 0) {
        await Promise.race(activeTasks);
        // Remove completed tasks
        for (let i = activeTasks.length - 1; i >= 0; i--) {
          const task = activeTasks[i];
          const isResolved = await Promise.race([
            task.then(() => true),
            Promise.resolve(false),
          ]);
          if (isResolved) {
            activeTasks.splice(i, 1);
          }
        }
      }
    }

    // Wait for remaining tasks
    if (activeTasks.length > 0) {
      await Promise.all(activeTasks);
    }

    // Finalize crawl
    crawlResult.status = 'completed';
    crawlResult.endTime = new Date();
    crawlResult.stats.crawlDuration = crawlResult.endTime.getTime() - crawlResult.startTime.getTime();

    this.logger.info(`Crawl ${crawlId} completed`, {
      totalPages: crawlResult.stats.totalPages,
      duration: crawlResult.stats.crawlDuration,
    });

    this.emit('crawl:completed', { crawlId, stats: crawlResult.stats });
  }

  private async crawlPage(crawlId: string, item: QueueItem): Promise<void> {
    const crawlResult = this.activeCrawls.get(crawlId);
    if (!crawlResult) return;

    const config = crawlResult.config;

    this.logger.debug(`Crawling: ${item.url} (depth: ${item.depth})`);
    this.emit('page:start', { crawlId, url: item.url, depth: item.depth });

    const startTime = Date.now();

    try {
      // Fetch the page
      const response = await this.fetchPage(item.url, config);

      const responseTime = Date.now() - startTime;

      // Parse the page
      const pageData = await this.parsePage(response.html, item.url, config);

      // Create crawled page record
      const page: CrawledPage = {
        url: item.url,
        statusCode: response.statusCode,
        redirectedTo: response.redirectedTo,
        depth: item.depth,
        title: pageData.title,
        metaDescription: pageData.metaDescription,
        h1: pageData.h1,
        contentLength: response.html.length,
        contentType: response.contentType,
        responseTime,
        links: pageData.links,
        images: pageData.images,
        scripts: pageData.scripts,
        stylesheets: pageData.stylesheets,
        canonical: pageData.canonical,
        robots: pageData.robots,
        schemaTypes: pageData.schemaTypes,
        openGraph: pageData.openGraph,
        errors: pageData.errors,
        crawledAt: new Date(),
      };

      // Add to results
      crawlResult.pages.push(page);

      // Update stats
      crawlResult.stats.totalPages++;
      crawlResult.stats.successfulPages++;
      crawlResult.stats.totalSize += response.html.length;
      crawlResult.stats.maxDepthReached = Math.max(crawlResult.stats.maxDepthReached, item.depth);

      // Update average response time
      const totalResponseTime = crawlResult.stats.averageResponseTime * (crawlResult.stats.successfulPages - 1) + responseTime;
      crawlResult.stats.averageResponseTime = totalResponseTime / crawlResult.stats.successfulPages;

      // Extract and queue new URLs
      const newUrls = this.extractUrls(
        pageData.links.internal,
        item.url,
        item.depth,
        config
      );

      for (const newUrl of newUrls) {
        this.addToQueue(crawlId, newUrl, item.depth + 1, item.url);
      }

      // Count links
      crawlResult.stats.internalLinks += pageData.links.internal.length;
      crawlResult.stats.externalLinks += pageData.links.external.length;
      crawlResult.stats.totalLinks += pageData.links.internal.length + pageData.links.external.length;

      this.emit('page:success', { crawlId, url: item.url, page });
    } catch (error) {
      this.logger.error(`Failed to crawl ${item.url}`, { error });

      crawlResult.stats.totalPages++;
      crawlResult.stats.failedPages++;

      crawlResult.errors.push({
        url: item.url,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      });

      this.emit('page:error', { crawlId, url: item.url, error });
    }
  }

  private async fetchPage(
    url: string,
    config: CrawlConfig
  ): Promise<{ html: string; statusCode: number; contentType?: string; redirectedTo?: string }> {
    // TODO: Implement actual HTTP fetching with Axios/Got
    // This is a placeholder
    return {
      html: '<html><body>Placeholder content</body></html>',
      statusCode: 200,
      contentType: 'text/html',
    };
  }

  private async parsePage(
    html: string,
    url: string,
    config: CrawlConfig
  ): Promise<{
    title?: string;
    metaDescription?: string;
    h1?: string;
    links: { internal: string[]; external: string[] };
    images: string[];
    scripts: string[];
    stylesheets: string[];
    canonical?: string;
    robots?: string;
    schemaTypes?: string[];
    openGraph?: Record<string, string>;
    errors?: string[];
  }> {
    // TODO: Implement actual HTML parsing with Cheerio
    // This is a placeholder
    return {
      links: { internal: [], external: [] },
      images: [],
      scripts: [],
      stylesheets: [],
    };
  }

  private extractUrls(
    urls: string[],
    baseUrl: string,
    currentDepth: number,
    config: CrawlConfig
  ): string[] {
    const extracted: string[] = [];
    const baseDomain = this.getDomain(baseUrl);

    for (const url of urls) {
      try {
        const absoluteUrl = this.resolveUrl(url, baseUrl);
        const urlDomain = this.getDomain(absoluteUrl);

        // Check if should follow
        if (!config.followExternalLinks && urlDomain !== baseDomain) {
          continue;
        }

        // Check subdomains
        if (!config.includeSubdomains && !this.isSameDomain(urlDomain, baseDomain)) {
          continue;
        }

        // Check allowed domains
        if (config.allowedDomains && !config.allowedDomains.includes(urlDomain)) {
          continue;
        }

        // Check excluded paths
        if (config.excludedPaths && this.isPathExcluded(absoluteUrl, config.excludedPaths)) {
          continue;
        }

        // Check file types
        if (config.allowedFileTypes && !this.isAllowedFileType(absoluteUrl, config.allowedFileTypes)) {
          continue;
        }

        extracted.push(absoluteUrl);
      } catch (error) {
        // Invalid URL, skip
      }
    }

    return extracted;
  }

  private addToQueue(
    crawlId: string,
    url: string,
    depth: number,
    parentUrl?: string
  ): void {
    const queue = this.urlQueue.get(crawlId);
    const visited = this.visitedUrls.get(crawlId);

    if (!queue || !visited || visited.has(url)) {
      return;
    }

    // Calculate priority (higher priority = lower depth)
    const priority = 100 - depth;

    queue.push({
      url,
      depth,
      parentUrl,
      priority,
    });

    // Sort by priority (descending)
    queue.sort((a, b) => b.priority - a.priority);
  }

  private resolveUrl(url: string, baseUrl: string): string {
    try {
      return new URL(url, baseUrl).href;
    } catch {
      return url;
    }
  }

  private getDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  }

  private isSameDomain(domain1: string, domain2: string): boolean {
    const normalize = (d: string) => d.replace(/^www\./, '');
    return normalize(domain1) === normalize(domain2);
  }

  private isPathExcluded(url: string, excludedPaths: string[]): boolean {
    try {
      const path = new URL(url).pathname;
      return excludedPaths.some(excluded => path.startsWith(excluded));
    } catch {
      return false;
    }
  }

  private isAllowedFileType(url: string, allowedTypes: string[]): boolean {
    const extension = url.split('.').pop()?.toLowerCase();
    return extension ? allowedTypes.includes(extension) : true;
  }

  private applyDefaults(config: CrawlConfig): CrawlConfig {
    return {
      maxDepth: 3,
      maxPages: 1000,
      maxConcurrency: 5,
      respectRobotsTxt: true,
      followExternalLinks: false,
      includeSubdomains: true,
      userAgent: 'SEO-Platform-Bot/1.0',
      requestDelay: 1000,
      timeout: 30000,
      maxRetries: 3,
      extractContent: true,
      renderJavaScript: false,
      followRedirects: true,
      maxRedirects: 5,
      ...config,
    };
  }

  private generateCrawlId(): string {
    return `crawl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // ============================================================================
  // Crawl Control Methods
  // ============================================================================

  public pauseCrawl(crawlId: string): boolean {
    const crawl = this.activeCrawls.get(crawlId);

    if (crawl && crawl.status === 'running') {
      crawl.status = 'paused';
      this.logger.info(`Crawl ${crawlId} paused`);
      this.emit('crawl:paused', { crawlId });
      return true;
    }

    return false;
  }

  public resumeCrawl(crawlId: string): boolean {
    const crawl = this.activeCrawls.get(crawlId);

    if (crawl && crawl.status === 'paused') {
      crawl.status = 'running';
      this.logger.info(`Crawl ${crawlId} resumed`);
      this.emit('crawl:resumed', { crawlId });

      // Resume crawling
      this.processCrawl(crawlId).catch(error => {
        this.logger.error(`Crawl ${crawlId} failed after resume`, { error });
      });

      return true;
    }

    return false;
  }

  public cancelCrawl(crawlId: string): boolean {
    const crawl = this.activeCrawls.get(crawlId);

    if (crawl && (crawl.status === 'running' || crawl.status === 'paused')) {
      crawl.status = 'cancelled';
      crawl.endTime = new Date();
      this.logger.info(`Crawl ${crawlId} cancelled`);
      this.emit('crawl:cancelled', { crawlId });
      return true;
    }

    return false;
  }

  public getCrawlStatus(crawlId: string): CrawlResult | undefined {
    return this.activeCrawls.get(crawlId);
  }

  public getActiveCrawls(): CrawlResult[] {
    return Array.from(this.activeCrawls.values()).filter(
      c => c.status === 'running' || c.status === 'paused'
    );
  }

  public getAllCrawls(): CrawlResult[] {
    return Array.from(this.activeCrawls.values());
  }

  public deleteCrawl(crawlId: string): boolean {
    const deleted = this.activeCrawls.delete(crawlId);

    if (deleted) {
      this.urlQueue.delete(crawlId);
      this.visitedUrls.delete(crawlId);
      this.crawlingUrls.delete(crawlId);
      this.logger.info(`Crawl ${crawlId} deleted`);
    }

    return deleted;
  }

  public getQueueSize(crawlId: string): number {
    return this.urlQueue.get(crawlId)?.length || 0;
  }

  public getVisitedCount(crawlId: string): number {
    return this.visitedUrls.get(crawlId)?.size || 0;
  }

  public exportCrawlData(crawlId: string): string | null {
    const crawl = this.activeCrawls.get(crawlId);

    if (!crawl) {
      return null;
    }

    return JSON.stringify(crawl, null, 2);
  }
}

export default CrawlerEngine;
