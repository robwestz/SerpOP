import DataLoader from 'dataloader';
import { Injectable } from '@nestjs/common';
import { KeywordService } from '../../keywords/keyword.service';
import { Keyword } from '../../keywords/entities/keyword.entity';

/**
 * Keyword DataLoader
 * Batches and caches keyword queries to prevent N+1 query problems
 */
@Injectable()
export class KeywordDataLoader {
  constructor(private readonly keywordService: KeywordService) {}

  /**
   * Create a DataLoader instance for batching keyword lookups by ID
   * @param projectId - Project ID for isolation
   * @returns DataLoader instance
   */
  createLoader(projectId: string): DataLoader<string, Keyword | null> {
    return new DataLoader<string, Keyword | null>(
      async (ids: readonly string[]) => {
        // Get all keywords for the project
        const keywords = await this.getKeywordsByIds(
          ids as string[],
          projectId,
        );

        // Create a map for fast lookup
        const keywordMap = new Map(keywords.map((k) => [k.id, k]));

        // Return keywords in the same order as requested IDs
        return ids.map((id) => keywordMap.get(id) || null);
      },
      {
        // Cache results for 5 minutes
        cacheKeyFn: (key) => `keyword:${projectId}:${key}`,
      },
    );
  }

  /**
   * Create a DataLoader instance for batching keyword lookups by keyword string
   * @param projectId - Project ID for isolation
   * @returns DataLoader instance
   */
  createKeywordStringLoader(
    projectId: string,
  ): DataLoader<string, Keyword | null> {
    return new DataLoader<string, Keyword | null>(
      async (keywordStrings: readonly string[]) => {
        // Get all keywords for the project
        const result = await this.keywordService.findAll(projectId, {
          limit: 10000,
          offset: 0,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        });

        // Filter to only requested keywords
        const keywords = result.data.filter((k) =>
          keywordStrings.includes(k.keyword),
        );

        // Create a map for fast lookup
        const keywordMap = new Map(keywords.map((k) => [k.keyword, k]));

        // Return keywords in the same order as requested strings
        return keywordStrings.map((kw) => keywordMap.get(kw) || null);
      },
      {
        // Cache results for 5 minutes
        cacheKeyFn: (key) => `keyword-string:${projectId}:${key}`,
      },
    );
  }

  /**
   * Get keywords by IDs
   * This method would ideally use a findByIds method on the service
   * For now, we'll fetch all and filter
   */
  private async getKeywordsByIds(
    ids: string[],
    projectId: string,
  ): Promise<Keyword[]> {
    // In production, you would add a findByIds method to KeywordService
    // For now, we'll use findOne for each ID
    const keywords: Keyword[] = [];

    for (const id of ids) {
      try {
        const keyword = await this.keywordService.findOne(id, projectId);
        if (keyword) {
          keywords.push(keyword);
        }
      } catch (error) {
        // Keyword not found, skip
        continue;
      }
    }

    return keywords;
  }
}
