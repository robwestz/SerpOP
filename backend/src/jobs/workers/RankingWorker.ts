import { Job } from 'bullmq';
import { Logger } from '../../utils/logger';
import { QueueManager, QueueName, JobPriority } from '../queue/QueueManager';

export interface RankingUpdateJob {
  projectId: string;
  tenantId: string;
  keywords?: string[]; // If not provided, update all tracked keywords
  searchEngines?: ('google' | 'bing' | 'yahoo')[];
  locations?: string[]; // Geographic locations to check
  devices?: ('desktop' | 'mobile' | 'tablet')[];
  forceRefresh?: boolean;
  options?: {
    includeSerp?: boolean; // Include SERP features
    trackCompetitors?: boolean; // Track competitor rankings
    captureScreenshots?: boolean;
  };
}

export interface RankingResult {
  projectId: string;
  keywordsProcessed: number;
  rankingsUpdated: number;
  rankingsFailed: number;
  averagePosition: number;
  positionChanges: {
    improved: number;
    declined: number;
    unchanged: number;
  };
  errors: Array<{ keyword: string; message: string }>;
  duration: number;
  startTime: Date;
  endTime: Date;
}

export interface KeywordRanking {
  keyword: string;
  searchEngine: string;
  location: string;
  device: string;
  position: number;
  previousPosition?: number;
  url: string;
  title: string;
  snippet?: string;
  serpFeatures?: string[];
  competitors?: Array<{
    domain: string;
    position: number;
    url: string;
  }>;
  searchVolume?: number;
  cpc?: number;
}

export class RankingWorker {
  private static instance: RankingWorker;
  private queueManager: QueueManager;
  private logger: Logger;
  private activeUpdates: Map<string, RankingUpdateJob> = new Map();
  private rateLimiters: Map<string, number[]> = new Map(); // Track API calls per minute

  private constructor(queueManager: QueueManager) {
    this.queueManager = queueManager;
    this.logger = new Logger('RankingWorker');
    this.registerWorker();
  }

  public static getInstance(queueManager?: QueueManager): RankingWorker {
    if (!RankingWorker.instance) {
      if (!queueManager) {
        throw new Error('QueueManager required on first initialization');
      }
      RankingWorker.instance = new RankingWorker(queueManager);
    }
    return RankingWorker.instance;
  }

  private registerWorker(): void {
    this.queueManager.registerWorker(
      QueueName.RANKINGS,
      this.processRankingJob.bind(this),
      {
        concurrency: 5, // Max 5 concurrent ranking updates
        limiter: {
          max: 20, // Max 20 ranking jobs per minute
          duration: 60000,
        },
      }
    );

    this.logger.info('Ranking worker registered');
  }

  private async processRankingJob(job: Job<RankingUpdateJob>): Promise<RankingResult> {
    const jobData = job.data;
    const updateKey = `${jobData.projectId}`;

    this.logger.info(`Processing ranking update job ${job.id}`, {
      projectId: jobData.projectId,
      keywordCount: jobData.keywords?.length || 'all',
    });

    // Check if update already active for this project
    if (this.activeUpdates.has(updateKey)) {
      throw new Error(`Ranking update already active for project ${jobData.projectId}`);
    }

    this.activeUpdates.set(updateKey, jobData);

    const startTime = new Date();
    const searchEngines = jobData.searchEngines || ['google'];
    const devices = jobData.devices || ['desktop'];
    const locations = jobData.locations || ['United States'];

    try {
      await job.updateProgress(5);

      // 1. Get keywords to track
      const keywords = jobData.keywords || await this.getProjectKeywords(jobData.projectId);
      this.logger.info(`Updating rankings for ${keywords.length} keywords`);

      await job.updateProgress(10);

      // 2. Process rankings in batches
      const batchSize = 10;
      const results: KeywordRanking[] = [];
      const errors: Array<{ keyword: string; message: string }> = [];

      for (let i = 0; i < keywords.length; i += batchSize) {
        const batch = keywords.slice(i, i + batchSize);
        const batchResults = await this.processBatch(
          jobData.projectId,
          batch,
          searchEngines,
          devices,
          locations,
          jobData.options
        );

        results.push(...batchResults.rankings);
        errors.push(...batchResults.errors);

        // Update progress
        const progress = 10 + Math.floor((i / keywords.length) * 70);
        await job.updateProgress(progress);

        // Rate limiting - wait between batches
        await this.waitForRateLimit('ranking-api', 100); // Max 100 calls per minute
      }

      await job.updateProgress(85);

      // 3. Save rankings to database
      await this.saveRankings(jobData.projectId, results);

      await job.updateProgress(95);

      // 4. Trigger alerts for significant changes
      await this.checkRankingAlerts(jobData.projectId, results);

      await job.updateProgress(100);

      const endTime = new Date();

      // Calculate statistics
      const positionChanges = this.calculatePositionChanges(results);
      const avgPosition = results.reduce((sum, r) => sum + r.position, 0) / results.length;

      const result: RankingResult = {
        projectId: jobData.projectId,
        keywordsProcessed: keywords.length,
        rankingsUpdated: results.length,
        rankingsFailed: errors.length,
        averagePosition: Math.round(avgPosition * 10) / 10,
        positionChanges,
        errors,
        duration: endTime.getTime() - startTime.getTime(),
        startTime,
        endTime,
      };

      this.logger.info(`Ranking update completed successfully`, {
        jobId: job.id,
        projectId: jobData.projectId,
        updated: results.length,
        failed: errors.length,
      });

      return result;
    } catch (error) {
      this.logger.error(`Ranking update failed`, {
        jobId: job.id,
        projectId: jobData.projectId,
        error,
      });

      throw error;
    } finally {
      this.activeUpdates.delete(updateKey);
    }
  }

  private async processBatch(
    projectId: string,
    keywords: string[],
    searchEngines: string[],
    devices: string[],
    locations: string[],
    options?: RankingUpdateJob['options']
  ): Promise<{ rankings: KeywordRanking[]; errors: Array<{ keyword: string; message: string }> }> {
    const rankings: KeywordRanking[] = [];
    const errors: Array<{ keyword: string; message: string }> = [];

    for (const keyword of keywords) {
      for (const searchEngine of searchEngines) {
        for (const device of devices) {
          for (const location of locations) {
            try {
              const ranking = await this.checkRanking(
                projectId,
                keyword,
                searchEngine,
                device,
                location,
                options
              );

              if (ranking) {
                rankings.push(ranking);
              } else {
                // Not found in top 100
                rankings.push({
                  keyword,
                  searchEngine,
                  location,
                  device,
                  position: 101, // Indicating not found
                  url: '',
                  title: '',
                });
              }
            } catch (error) {
              this.logger.warn(`Failed to check ranking for keyword: ${keyword}`, { error });
              errors.push({
                keyword,
                message: error instanceof Error ? error.message : 'Unknown error',
              });
            }
          }
        }
      }
    }

    return { rankings, errors };
  }

  private async checkRanking(
    projectId: string,
    keyword: string,
    searchEngine: string,
    device: string,
    location: string,
    options?: RankingUpdateJob['options']
  ): Promise<KeywordRanking | null> {
    // TODO: Integrate with actual ranking API (e.g., DataForSEO, Bright Data, etc.)
    // This is a placeholder implementation

    await this.simulateApiCall(100); // Simulate API latency

    // Get project domain
    const projectDomain = await this.getProjectDomain(projectId);

    // Simulate SERP results
    const serpResults = await this.fetchSerpResults(keyword, searchEngine, device, location);

    // Find our domain in results
    const position = serpResults.findIndex(result =>
      result.url.includes(projectDomain)
    );

    if (position === -1) {
      return null; // Not found in top 100
    }

    const result = serpResults[position];

    // Get previous position for comparison
    const previousPosition = await this.getPreviousPosition(
      projectId,
      keyword,
      searchEngine,
      device,
      location
    );

    const ranking: KeywordRanking = {
      keyword,
      searchEngine,
      location,
      device,
      position: position + 1, // 1-indexed
      previousPosition,
      url: result.url,
      title: result.title,
      snippet: result.snippet,
      serpFeatures: options?.includeSerp ? result.serpFeatures : undefined,
      competitors: options?.trackCompetitors ? this.extractCompetitors(serpResults, projectDomain) : undefined,
    };

    return ranking;
  }

  private async fetchSerpResults(
    keyword: string,
    searchEngine: string,
    device: string,
    location: string
  ): Promise<Array<{ url: string; title: string; snippet: string; serpFeatures?: string[] }>> {
    // TODO: Implement actual SERP API call
    // Placeholder: Return simulated results
    return Array.from({ length: 100 }, (_, i) => ({
      url: `https://example${i}.com/page`,
      title: `Result ${i + 1} for ${keyword}`,
      snippet: `This is the snippet for result ${i + 1}`,
      serpFeatures: i < 5 ? ['featured-snippet', 'people-also-ask'] : [],
    }));
  }

  private extractCompetitors(
    serpResults: Array<{ url: string; title: string }>,
    projectDomain: string
  ): Array<{ domain: string; position: number; url: string }> {
    const competitors: Array<{ domain: string; position: number; url: string }> = [];

    serpResults.slice(0, 10).forEach((result, index) => {
      try {
        const url = new URL(result.url);
        const domain = url.hostname.replace('www.', '');

        if (domain !== projectDomain) {
          competitors.push({
            domain,
            position: index + 1,
            url: result.url,
          });
        }
      } catch (error) {
        // Invalid URL, skip
      }
    });

    return competitors;
  }

  private calculatePositionChanges(rankings: KeywordRanking[]): {
    improved: number;
    declined: number;
    unchanged: number;
  } {
    let improved = 0;
    let declined = 0;
    let unchanged = 0;

    for (const ranking of rankings) {
      if (!ranking.previousPosition) {
        unchanged++;
        continue;
      }

      const change = ranking.previousPosition - ranking.position;

      if (change > 0) {
        improved++;
      } else if (change < 0) {
        declined++;
      } else {
        unchanged++;
      }
    }

    return { improved, declined, unchanged };
  }

  private async checkRankingAlerts(projectId: string, rankings: KeywordRanking[]): Promise<void> {
    // Check for significant ranking changes and trigger alerts
    const significantChanges = rankings.filter(ranking => {
      if (!ranking.previousPosition) return false;

      const change = Math.abs(ranking.previousPosition - ranking.position);
      return change >= 5; // Alert if position changed by 5 or more
    });

    if (significantChanges.length > 0) {
      // Queue alert email job
      await this.queueManager.addJob(
        QueueName.EMAIL,
        'ranking-alert',
        {
          type: 'ranking-alert',
          projectId,
          rankings: significantChanges.map(r => ({
            keyword: r.keyword,
            currentPosition: r.position,
            previousPosition: r.previousPosition,
            change: r.previousPosition! - r.position,
          })),
        },
        { priority: JobPriority.HIGH }
      );

      this.logger.info(`Ranking alert triggered for ${significantChanges.length} keywords`, {
        projectId,
      });
    }
  }

  private async waitForRateLimit(limiterKey: string, maxPerMinute: number): Promise<void> {
    const now = Date.now();
    const oneMinuteAgo = now - 60000;

    // Get or create rate limiter for this key
    let timestamps = this.rateLimiters.get(limiterKey) || [];

    // Remove timestamps older than 1 minute
    timestamps = timestamps.filter(ts => ts > oneMinuteAgo);

    // Check if we've hit the limit
    if (timestamps.length >= maxPerMinute) {
      const oldestTimestamp = timestamps[0];
      const waitTime = oldestTimestamp + 60000 - now;

      if (waitTime > 0) {
        this.logger.debug(`Rate limit reached, waiting ${waitTime}ms`, { limiterKey });
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }

      // Re-filter after waiting
      const nowAfterWait = Date.now();
      timestamps = timestamps.filter(ts => ts > nowAfterWait - 60000);
    }

    // Add current timestamp
    timestamps.push(Date.now());
    this.rateLimiters.set(limiterKey, timestamps);
  }

  private async simulateApiCall(delay: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, delay));
  }

  // Placeholder methods - would integrate with actual database
  private async getProjectKeywords(projectId: string): Promise<string[]> {
    // TODO: Fetch from database
    return ['seo platform', 'keyword research tool', 'rank tracker'];
  }

  private async getProjectDomain(projectId: string): Promise<string> {
    // TODO: Fetch from database
    return 'example.com';
  }

  private async getPreviousPosition(
    projectId: string,
    keyword: string,
    searchEngine: string,
    device: string,
    location: string
  ): Promise<number | undefined> {
    // TODO: Fetch from database
    return Math.floor(Math.random() * 50) + 1;
  }

  private async saveRankings(projectId: string, rankings: KeywordRanking[]): Promise<void> {
    // TODO: Implement database save
    this.logger.debug(`Saving ${rankings.length} rankings to database`, { projectId });
  }

  public async queueRankingUpdate(jobData: RankingUpdateJob): Promise<Job> {
    const priority = jobData.forceRefresh ? JobPriority.HIGH : JobPriority.NORMAL;

    const job = await this.queueManager.addJob(
      QueueName.RANKINGS,
      `ranking-update-${jobData.projectId}`,
      jobData,
      { priority }
    );

    this.logger.info(`Ranking update job queued: ${job.id}`, {
      projectId: jobData.projectId,
    });

    return job;
  }

  public getActiveUpdates(): RankingUpdateJob[] {
    return Array.from(this.activeUpdates.values());
  }

  public isProjectUpdating(projectId: string): boolean {
    return this.activeUpdates.has(projectId);
  }
}

export default RankingWorker;
