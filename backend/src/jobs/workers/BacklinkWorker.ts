import { Job } from 'bullmq';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName, JobPriority } from '../queue/QueueManager';

export interface BacklinkCheckJob {
  projectId: string;
  tenantId: string;
  mode: 'full' | 'new' | 'lost' | 'changes';
  sources?: ('ahrefs' | 'semrush' | 'moz' | 'majestic')[];
  filters?: {
    minDomainRating?: number;
    dofollow?: boolean;
    excludeDomains?: string[];
  };
  options?: {
    checkStatus?: boolean; // Check if backlinks are still live
    analyzeAnchorText?: boolean;
    detectSpam?: boolean;
    trackMetrics?: boolean;
  };
}

export interface BacklinkResult {
  projectId: string;
  totalBacklinks: number;
  newBacklinks: number;
  lostBacklinks: number;
  changedBacklinks: number;
  domains: {
    total: number;
    new: number;
    lost: number;
  };
  metrics: {
    averageDomainRating: number;
    dofollowPercentage: number;
    totalReferringDomains: number;
  };
  alerts: Array<{
    type: 'new-high-quality' | 'lost-high-quality' | 'spam-detected' | 'anchor-change';
    backlink: string;
    details: string;
  }>;
  errors: Array<{ source: string; message: string }>;
  duration: number;
  startTime: Date;
  endTime: Date;
}

export interface Backlink {
  id?: string;
  sourceUrl: string;
  targetUrl: string;
  anchorText: string;
  domain: string;
  domainRating: number;
  urlRating: number;
  firstSeen: Date;
  lastSeen: Date;
  isDofollow: boolean;
  isActive: boolean;
  linkType: 'text' | 'image' | 'redirect' | 'frame';
  httpStatus?: number;
  spamScore?: number;
  trafficEstimate?: number;
  metadata?: {
    pageTitle?: string;
    language?: string;
    country?: string;
  };
}

export class BacklinkWorker {
  private static instance: BacklinkWorker;
  private queueManager: QueueManager;
  private logger: Logger;
  private activeChecks: Map<string, BacklinkCheckJob> = new Map();

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('BacklinkWorker');
    this.registerWorker();
  }

  public static getInstance(queueManager?: QueueManager): BacklinkWorker {
    if (!BacklinkWorker.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      BacklinkWorker.instance = new BacklinkWorker(queueManager);
    }
    return BacklinkWorker.instance;
  }

  private registerWorker(): void {
    this.queueManager.registerWorker(
      QueueName.BACKLINKS,
      this.processBacklinkJob.bind(this),
      {
        concurrency: 3, // Max 3 concurrent backlink checks
        limiter: {
          max: 10, // Max 10 backlink jobs per minute
          duration: 60000,
        },
      }
    );

    this.logger.info('Backlink worker registered');
  }

  private async processBacklinkJob(job: Job<BacklinkCheckJob>): Promise<BacklinkResult> {
    const jobData = job.data;
    const checkKey = `${jobData.projectId}`;

    this.logger.info(`Processing backlink check job ${job.id}`, {
      projectId: jobData.projectId,
      mode: jobData.mode,
    });

    if (this.activeChecks.has(checkKey)) {
      throw new Error(`Backlink check already active for project ${jobData.projectId}`);
    }

    this.activeChecks.set(checkKey, jobData);

    const startTime = new Date();
    const sources = jobData.sources || ['ahrefs'];

    try {
      await job.updateProgress(5);

      // 1. Get project domain
      const projectDomain = await this.getProjectDomain(jobData.projectId);
      this.logger.info(`Checking backlinks for domain: ${projectDomain}`);

      await job.updateProgress(10);

      // 2. Fetch backlinks from all sources
      const allBacklinks: Backlink[] = [];
      const errors: Array<{ source: string; message: string }> = [];

      for (const source of sources) {
        try {
          const backlinks = await this.fetchBacklinksFromSource(
            source,
            projectDomain,
            jobData.mode,
            jobData.filters
          );
          allBacklinks.push(...backlinks);

          this.logger.info(`Fetched ${backlinks.length} backlinks from ${source}`);
        } catch (error) {
          this.logger.error(`Failed to fetch backlinks from ${source}`, { error });
          errors.push({
            source,
            message: error instanceof Error ? error.message : 'Unknown error',
          });
        }

        const progress = 10 + Math.floor((sources.indexOf(source) / sources.length) * 40);
        await job.updateProgress(progress);
      }

      await job.updateProgress(55);

      // 3. Deduplicate backlinks (same source URL + target URL)
      const uniqueBacklinks = this.deduplicateBacklinks(allBacklinks);
      this.logger.info(`Deduplicated to ${uniqueBacklinks.length} unique backlinks`);

      await job.updateProgress(60);

      // 4. Check backlink status if requested
      if (jobData.options?.checkStatus) {
        await this.checkBacklinkStatus(uniqueBacklinks);
      }

      await job.updateProgress(70);

      // 5. Analyze anchor text if requested
      if (jobData.options?.analyzeAnchorText) {
        await this.analyzeAnchorText(jobData.projectId, uniqueBacklinks);
      }

      await job.updateProgress(75);

      // 6. Detect spam if requested
      if (jobData.options?.detectSpam) {
        await this.detectSpamBacklinks(uniqueBacklinks);
      }

      await job.updateProgress(80);

      // 7. Compare with previous data to find new/lost/changed backlinks
      const comparison = await this.compareBacklinks(jobData.projectId, uniqueBacklinks);

      await job.updateProgress(90);

      // 8. Save backlinks to database
      await this.saveBacklinks(jobData.projectId, uniqueBacklinks);

      await job.updateProgress(95);

      // 9. Generate alerts for significant changes
      const alerts = await this.generateBacklinkAlerts(
        jobData.projectId,
        comparison.newBacklinks,
        comparison.lostBacklinks
      );

      await job.updateProgress(100);

      const endTime = new Date();

      // Calculate metrics
      const metrics = this.calculateMetrics(uniqueBacklinks);
      const domains = this.calculateDomainStats(comparison);

      const result: BacklinkResult = {
        projectId: jobData.projectId,
        totalBacklinks: uniqueBacklinks.length,
        newBacklinks: comparison.newBacklinks.length,
        lostBacklinks: comparison.lostBacklinks.length,
        changedBacklinks: comparison.changedBacklinks.length,
        domains,
        metrics,
        alerts,
        errors,
        duration: endTime.getTime() - startTime.getTime(),
        startTime,
        endTime,
      };

      this.logger.info(`Backlink check completed successfully`, {
        jobId: job.id,
        projectId: jobData.projectId,
        total: uniqueBacklinks.length,
        new: comparison.newBacklinks.length,
        lost: comparison.lostBacklinks.length,
      });

      return result;
    } catch (error) {
      this.logger.error(`Backlink check failed`, {
        jobId: job.id,
        projectId: jobData.projectId,
        error,
      });

      throw error;
    } finally {
      this.activeChecks.delete(checkKey);
    }
  }

  private async fetchBacklinksFromSource(
    source: string,
    domain: string,
    mode: string,
    filters?: BacklinkCheckJob['filters']
  ): Promise<Backlink[]> {
    // TODO: Integrate with actual backlink APIs
    // This is a placeholder implementation

    switch (source) {
      case 'ahrefs':
        return this.fetchFromAhrefs(domain, mode, filters);
      case 'semrush':
        return this.fetchFromSEMrush(domain, mode, filters);
      case 'moz':
        return this.fetchFromMoz(domain, mode, filters);
      case 'majestic':
        return this.fetchFromMajestic(domain, mode, filters);
      default:
        throw new Error(`Unknown backlink source: ${source}`);
    }
  }

  private async fetchFromAhrefs(
    domain: string,
    mode: string,
    filters?: BacklinkCheckJob['filters']
  ): Promise<Backlink[]> {
    // TODO: Implement Ahrefs API integration
    // Placeholder: Return simulated data
    await this.simulateApiCall(500);

    return Array.from({ length: 100 }, (_, i) => ({
      sourceUrl: `https://source${i}.com/article`,
      targetUrl: `https://${domain}/page`,
      anchorText: `Example Anchor ${i}`,
      domain: `source${i}.com`,
      domainRating: Math.floor(Math.random() * 100),
      urlRating: Math.floor(Math.random() * 100),
      firstSeen: new Date(Date.now() - Math.random() * 365 * 24 * 60 * 60 * 1000),
      lastSeen: new Date(),
      isDofollow: Math.random() > 0.3,
      isActive: Math.random() > 0.1,
      linkType: 'text',
      spamScore: Math.floor(Math.random() * 100),
    }));
  }

  private async fetchFromSEMrush(
    domain: string,
    mode: string,
    filters?: BacklinkCheckJob['filters']
  ): Promise<Backlink[]> {
    // TODO: Implement SEMrush API integration
    await this.simulateApiCall(500);
    return [];
  }

  private async fetchFromMoz(
    domain: string,
    mode: string,
    filters?: BacklinkCheckJob['filters']
  ): Promise<Backlink[]> {
    // TODO: Implement Moz API integration
    await this.simulateApiCall(500);
    return [];
  }

  private async fetchFromMajestic(
    domain: string,
    mode: string,
    filters?: BacklinkCheckJob['filters']
  ): Promise<Backlink[]> {
    // TODO: Implement Majestic API integration
    await this.simulateApiCall(500);
    return [];
  }

  private deduplicateBacklinks(backlinks: Backlink[]): Backlink[] {
    const seen = new Map<string, Backlink>();

    for (const backlink of backlinks) {
      const key = `${backlink.sourceUrl}::${backlink.targetUrl}`;

      if (!seen.has(key)) {
        seen.set(key, backlink);
      } else {
        // Keep the one with more recent lastSeen date
        const existing = seen.get(key)!;
        if (backlink.lastSeen > existing.lastSeen) {
          seen.set(key, backlink);
        }
      }
    }

    return Array.from(seen.values());
  }

  private async checkBacklinkStatus(backlinks: Backlink[]): Promise<void> {
    // Check if backlinks are still live by making HTTP requests
    const batchSize = 10;

    for (let i = 0; i < backlinks.length; i += batchSize) {
      const batch = backlinks.slice(i, i + batchSize);

      await Promise.all(
        batch.map(async backlink => {
          try {
            const status = await this.checkUrlStatus(backlink.sourceUrl);
            backlink.httpStatus = status;
            backlink.isActive = status === 200;
          } catch (error) {
            backlink.httpStatus = 0;
            backlink.isActive = false;
          }
        })
      );

      // Rate limiting
      if (i + batchSize < backlinks.length) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }
  }

  private async checkUrlStatus(url: string): Promise<number> {
    // TODO: Implement actual HTTP check
    // Placeholder: Simulate check
    await this.simulateApiCall(50);
    return Math.random() > 0.1 ? 200 : 404;
  }

  private async analyzeAnchorText(projectId: string, backlinks: Backlink[]): Promise<void> {
    // Analyze anchor text distribution
    const anchorTextCounts = new Map<string, number>();

    for (const backlink of backlinks) {
      const anchor = backlink.anchorText.toLowerCase().trim();
      anchorTextCounts.set(anchor, (anchorTextCounts.get(anchor) || 0) + 1);
    }

    // TODO: Save anchor text analysis to database
    this.logger.info(`Analyzed ${anchorTextCounts.size} unique anchor texts`, { projectId });
  }

  private async detectSpamBacklinks(backlinks: Backlink[]): Promise<void> {
    for (const backlink of backlinks) {
      // Calculate spam score based on multiple factors
      let spamScore = 0;

      // Low domain rating
      if (backlink.domainRating < 10) spamScore += 20;

      // Suspicious domain patterns
      if (backlink.domain.match(/\d{3,}/)) spamScore += 15; // Many numbers in domain

      // Exact match anchor text (potentially manipulative)
      if (backlink.anchorText.split(' ').length > 5) spamScore += 10;

      backlink.spamScore = Math.min(spamScore, 100);
    }
  }

  private async compareBacklinks(
    projectId: string,
    currentBacklinks: Backlink[]
  ): Promise<{
    newBacklinks: Backlink[];
    lostBacklinks: Backlink[];
    changedBacklinks: Backlink[];
  }> {
    // TODO: Fetch previous backlinks from database
    const previousBacklinks = await this.getPreviousBacklinks(projectId);

    const currentKeys = new Set(
      currentBacklinks.map(b => `${b.sourceUrl}::${b.targetUrl}`)
    );
    const previousKeys = new Set(
      previousBacklinks.map(b => `${b.sourceUrl}::${b.targetUrl}`)
    );

    // Find new backlinks
    const newBacklinks = currentBacklinks.filter(
      b => !previousKeys.has(`${b.sourceUrl}::${b.targetUrl}`)
    );

    // Find lost backlinks
    const lostBacklinks = previousBacklinks.filter(
      b => !currentKeys.has(`${b.sourceUrl}::${b.targetUrl}`)
    );

    // Find changed backlinks (anchor text or dofollow status changed)
    const changedBacklinks: Backlink[] = [];
    for (const current of currentBacklinks) {
      const key = `${current.sourceUrl}::${current.targetUrl}`;
      const previous = previousBacklinks.find(
        b => `${b.sourceUrl}::${b.targetUrl}` === key
      );

      if (previous) {
        if (
          current.anchorText !== previous.anchorText ||
          current.isDofollow !== previous.isDofollow
        ) {
          changedBacklinks.push(current);
        }
      }
    }

    return { newBacklinks, lostBacklinks, changedBacklinks };
  }

  private calculateMetrics(backlinks: Backlink[]): {
    averageDomainRating: number;
    dofollowPercentage: number;
    totalReferringDomains: number;
  } {
    if (backlinks.length === 0) {
      return {
        averageDomainRating: 0,
        dofollowPercentage: 0,
        totalReferringDomains: 0,
      };
    }

    const totalDR = backlinks.reduce((sum, b) => sum + b.domainRating, 0);
    const dofollowCount = backlinks.filter(b => b.isDofollow).length;
    const uniqueDomains = new Set(backlinks.map(b => b.domain));

    return {
      averageDomainRating: Math.round((totalDR / backlinks.length) * 10) / 10,
      dofollowPercentage: Math.round((dofollowCount / backlinks.length) * 1000) / 10,
      totalReferringDomains: uniqueDomains.size,
    };
  }

  private calculateDomainStats(comparison: {
    newBacklinks: Backlink[];
    lostBacklinks: Backlink[];
  }): { total: number; new: number; lost: number } {
    const newDomains = new Set(comparison.newBacklinks.map(b => b.domain));
    const lostDomains = new Set(comparison.lostBacklinks.map(b => b.domain));

    return {
      total: newDomains.size + lostDomains.size,
      new: newDomains.size,
      lost: lostDomains.size,
    };
  }

  private async generateBacklinkAlerts(
    projectId: string,
    newBacklinks: Backlink[],
    lostBacklinks: Backlink[]
  ): Promise<
    Array<{
      type: 'new-high-quality' | 'lost-high-quality' | 'spam-detected' | 'anchor-change';
      backlink: string;
      details: string;
    }>
  > {
    const alerts: Array<{
      type: 'new-high-quality' | 'lost-high-quality' | 'spam-detected' | 'anchor-change';
      backlink: string;
      details: string;
    }> = [];

    // Alert for new high-quality backlinks (DR > 70)
    const highQualityNew = newBacklinks.filter(b => b.domainRating > 70);
    for (const backlink of highQualityNew) {
      alerts.push({
        type: 'new-high-quality',
        backlink: backlink.sourceUrl,
        details: `New backlink from high-authority domain (DR: ${backlink.domainRating})`,
      });
    }

    // Alert for lost high-quality backlinks
    const highQualityLost = lostBacklinks.filter(b => b.domainRating > 70);
    for (const backlink of highQualityLost) {
      alerts.push({
        type: 'lost-high-quality',
        backlink: backlink.sourceUrl,
        details: `Lost backlink from high-authority domain (DR: ${backlink.domainRating})`,
      });
    }

    // Alert for spam backlinks
    const spamBacklinks = newBacklinks.filter(b => (b.spamScore || 0) > 70);
    for (const backlink of spamBacklinks) {
      alerts.push({
        type: 'spam-detected',
        backlink: backlink.sourceUrl,
        details: `Potential spam backlink detected (Spam Score: ${backlink.spamScore})`,
      });
    }

    // Trigger email alert if there are significant changes
    if (alerts.length > 0) {
      await this.queueManager.addJob(
        QueueName.EMAIL,
        'backlink-alert',
        {
          type: 'backlink-alert',
          projectId,
          alerts: alerts.slice(0, 10), // Top 10 alerts
        },
        { priority: JobPriority.HIGH }
      );
    }

    return alerts;
  }

  private async simulateApiCall(delay: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  // Placeholder methods
  private async getProjectDomain(projectId: string): Promise<string> {
    // TODO: Fetch from database
    return 'example.com';
  }

  private async getPreviousBacklinks(projectId: string): Promise<Backlink[]> {
    // TODO: Fetch from database
    return [];
  }

  private async saveBacklinks(projectId: string, backlinks: Backlink[]): Promise<void> {
    // TODO: Implement database save
    this.logger.debug(`Saving ${backlinks.length} backlinks to database`, { projectId });
  }

  public async queueBacklinkCheck(jobData: BacklinkCheckJob): Promise<Job> {
    const priority = jobData.mode === 'full' ? JobPriority.NORMAL : JobPriority.HIGH;

    const job = await this.queueManager.addJob(
      QueueName.BACKLINKS,
      `backlink-check-${jobData.projectId}`,
      jobData,
      { priority }
    );

    this.logger.info(`Backlink check job queued: ${job.id}`, {
      projectId: jobData.projectId,
    });

    return job;
  }

  public getActiveChecks(): BacklinkCheckJob[] {
    return Array.from(this.activeChecks.values());
  }

  public isProjectChecking(projectId: string): boolean {
    return this.activeChecks.has(projectId);
  }
}

export default BacklinkWorker;
