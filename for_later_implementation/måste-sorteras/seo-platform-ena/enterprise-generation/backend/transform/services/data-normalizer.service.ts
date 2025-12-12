/**
 * @fileoverview Data Normalizer Service
 * 
 * THE INTELLIGENCE BRIDGE - Based on Roxanne's spec
 * 
 * Translates data from various SEO tool formats into a unified schema.
 * Supports:
 * - Ahrefs exports (backlinks, keywords, organic)
 * - SEMrush exports (keywords, backlinks, competitors)
 * - Google Search Console
 * - Moz exports
 * - Generic CSV formats
 */

import { Injectable, Logger } from '@nestjs/common';

// ═══════════════════════════════════════════════════════════════════════════
// INTERFACES
// ═══════════════════════════════════════════════════════════════════════════

export enum DataSourceType {
  AHREFS = 'AHREFS',
  SEMRUSH = 'SEMRUSH',
  GSC = 'GSC',
  MOZ = 'MOZ',
  GENERIC = 'GENERIC',
}

export interface NormalizedKeywordData {
  keyword: string;
  volume: number;
  difficulty: number;
  cpc: number;
  competition: number;
  intent: 'informational' | 'navigational' | 'transactional' | 'commercial' | 'unknown';
  trend: number[];
  position?: number;
  url?: string;
  clicks?: number;
  impressions?: number;
  ctr?: number;
  source: DataSourceType;
  rawData?: Record<string, any>;
}

export interface NormalizedBacklinkData {
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  targetDomain: string;
  anchorText: string;
  domainRating: number;
  urlRating: number;
  dofollow: boolean;
  firstSeen: Date;
  lastSeen: Date;
  isLost: boolean;
  traffic: number;
  source: DataSourceType;
  rawData?: Record<string, any>;
}

export interface NormalizedRankingData {
  keyword: string;
  position: number;
  previousPosition?: number;
  change?: number;
  url: string;
  volume: number;
  difficulty: number;
  traffic: number;
  date: Date;
  source: DataSourceType;
}

// Column mapping definitions for each source
interface ColumnMapping {
  [normalizedField: string]: string[];
}

// ═══════════════════════════════════════════════════════════════════════════
// SERVICE
// ═══════════════════════════════════════════════════════════════════════════

@Injectable()
export class DataNormalizerService {
  private readonly logger = new Logger(DataNormalizerService.name);

  // ═══════════════════════════════════════════════════════════════════════════
  // COLUMN MAPPINGS
  // ═══════════════════════════════════════════════════════════════════════════

  private readonly ahrefsKeywordMapping: ColumnMapping = {
    keyword: ['Keyword', 'keyword', 'Query'],
    volume: ['Volume', 'Search Volume', 'volume'],
    difficulty: ['KD', 'Keyword Difficulty', 'difficulty'],
    cpc: ['CPC', 'cpc', 'Cost Per Click'],
    competition: ['Competition', 'Comp.'],
    position: ['Position', 'position', 'Rank'],
    url: ['URL', 'url', 'Current URL'],
    clicks: ['Clicks', 'clicks'],
    impressions: ['Impressions', 'impressions'],
    ctr: ['CTR', 'ctr'],
    traffic: ['Traffic', 'Organic Traffic'],
  };

  private readonly semrushKeywordMapping: ColumnMapping = {
    keyword: ['Keyword', 'keyword', 'Search Query'],
    volume: ['Search Volume', 'Volume', 'MSV'],
    difficulty: ['Keyword Difficulty', 'KD%', 'Difficulty'],
    cpc: ['CPC', 'CPC (USD)', 'Cost Per Click'],
    competition: ['Competition', 'Com.', 'Competitive Density'],
    position: ['Position', 'Pos.', 'Rank'],
    url: ['URL', 'Landing Page', 'Target URL'],
    traffic: ['Traffic', 'Traffic %', 'Organic Traffic'],
    trend: ['Trend', 'Monthly Trend'],
    intent: ['Intent', 'Search Intent'],
  };

  private readonly gscKeywordMapping: ColumnMapping = {
    keyword: ['Query', 'query', 'Top queries'],
    position: ['Position', 'Average position'],
    clicks: ['Clicks', 'clicks'],
    impressions: ['Impressions', 'impressions'],
    ctr: ['CTR', 'ctr', 'Click through rate'],
    url: ['Page', 'page', 'URL'],
  };

  private readonly ahrefsBacklinkMapping: ColumnMapping = {
    sourceUrl: ['Referring Page URL', 'Source URL', 'Ref. Page'],
    sourceDomain: ['Referring Domain', 'Source Domain', 'Ref. Domain'],
    targetUrl: ['Target URL', 'URL To'],
    anchorText: ['Anchor', 'Anchor Text', 'Anchor and Target URL'],
    domainRating: ['DR', 'Domain Rating', 'Ahrefs DR'],
    urlRating: ['UR', 'URL Rating', 'Ahrefs UR'],
    dofollow: ['Type', 'Link Type', 'DoFollow'],
    firstSeen: ['First Seen', 'First seen', 'Discovered'],
    lastSeen: ['Last Check', 'Last Seen'],
    traffic: ['Traffic', 'Ref. Page Traffic'],
  };

  private readonly semrushBacklinkMapping: ColumnMapping = {
    sourceUrl: ['Source URL', 'Page URL', 'Backlink'],
    sourceDomain: ['Source Domain', 'Domain'],
    targetUrl: ['Target URL', 'Target Page'],
    anchorText: ['Anchor Text', 'Anchor'],
    domainRating: ['Authority Score', 'AS'],
    dofollow: ['Type', 'Attribute', 'Follow/NoFollow'],
    firstSeen: ['First Seen', 'Date Found'],
    lastSeen: ['Last Seen', 'Last Updated'],
  };

  // ═══════════════════════════════════════════════════════════════════════════
  // PUBLIC METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Normalize keyword data from any source
   */
  normalize(
    rows: Array<Record<string, any>>,
    source: DataSourceType,
  ): NormalizedKeywordData[] {
    const mapping = this.getKeywordMapping(source);
    
    return rows.map(row => this.normalizeKeywordRow(row, mapping, source));
  }

  /**
   * Normalize backlink data
   */
  normalizeBacklinks(
    rows: Array<Record<string, any>>,
    source: DataSourceType,
    targetDomain?: string,
  ): NormalizedBacklinkData[] {
    const mapping = this.getBacklinkMapping(source);
    
    return rows.map(row => this.normalizeBacklinkRow(row, mapping, source, targetDomain));
  }

  /**
   * Auto-detect source type from column headers
   */
  detectSource(headers: string[]): DataSourceType {
    const headerSet = new Set(headers.map(h => h.toLowerCase()));

    // Ahrefs indicators
    if (headerSet.has('dr') || headerSet.has('ur') || headerSet.has('ahrefs rank')) {
      return DataSourceType.AHREFS;
    }

    // SEMrush indicators
    if (headerSet.has('authority score') || headerSet.has('kd%') || headerSet.has('com.')) {
      return DataSourceType.SEMRUSH;
    }

    // GSC indicators
    if (headerSet.has('query') && headerSet.has('clicks') && headerSet.has('impressions')) {
      return DataSourceType.GSC;
    }

    // Moz indicators
    if (headerSet.has('page authority') || headerSet.has('domain authority') || headerSet.has('spam score')) {
      return DataSourceType.MOZ;
    }

    return DataSourceType.GENERIC;
  }

  /**
   * Merge data from multiple sources
   */
  mergeKeywordData(
    datasets: Array<{
      source: DataSourceType;
      data: NormalizedKeywordData[];
    }>,
  ): NormalizedKeywordData[] {
    const merged = new Map<string, NormalizedKeywordData>();

    // Priority order: GSC > Ahrefs > SEMrush > Others
    const priority: Record<DataSourceType, number> = {
      [DataSourceType.GSC]: 1,
      [DataSourceType.AHREFS]: 2,
      [DataSourceType.SEMRUSH]: 3,
      [DataSourceType.MOZ]: 4,
      [DataSourceType.GENERIC]: 5,
    };

    // Sort by priority
    const sorted = [...datasets].sort(
      (a, b) => priority[a.source] - priority[b.source]
    );

    for (const dataset of sorted) {
      for (const row of dataset.data) {
        const key = row.keyword.toLowerCase().trim();
        const existing = merged.get(key);

        if (!existing) {
          merged.set(key, row);
        } else {
          // Merge: prefer existing high-priority data, fill gaps from new
          merged.set(key, {
            ...row,
            ...existing,
            // Take best values
            volume: existing.volume || row.volume,
            difficulty: existing.difficulty || row.difficulty,
            clicks: existing.clicks || row.clicks,
            impressions: existing.impressions || row.impressions,
            ctr: existing.ctr || row.ctr,
            position: existing.position || row.position,
          });
        }
      }
    }

    return Array.from(merged.values());
  }

  // ═══════════════════════════════════════════════════════════════════════════
  // PRIVATE METHODS
  // ═══════════════════════════════════════════════════════════════════════════

  /**
   * Get keyword mapping for source
   */
  private getKeywordMapping(source: DataSourceType): ColumnMapping {
    switch (source) {
      case DataSourceType.AHREFS:
        return this.ahrefsKeywordMapping;
      case DataSourceType.SEMRUSH:
        return this.semrushKeywordMapping;
      case DataSourceType.GSC:
        return this.gscKeywordMapping;
      default:
        return { ...this.ahrefsKeywordMapping, ...this.semrushKeywordMapping };
    }
  }

  /**
   * Get backlink mapping for source
   */
  private getBacklinkMapping(source: DataSourceType): ColumnMapping {
    switch (source) {
      case DataSourceType.AHREFS:
        return this.ahrefsBacklinkMapping;
      case DataSourceType.SEMRUSH:
        return this.semrushBacklinkMapping;
      default:
        return { ...this.ahrefsBacklinkMapping, ...this.semrushBacklinkMapping };
    }
  }

  /**
   * Normalize a single keyword row
   */
  private normalizeKeywordRow(
    row: Record<string, any>,
    mapping: ColumnMapping,
    source: DataSourceType,
  ): NormalizedKeywordData {
    const getValue = (field: string): any => {
      const possibleColumns = mapping[field] || [];
      for (const col of possibleColumns) {
        if (row[col] !== undefined && row[col] !== null && row[col] !== '') {
          return row[col];
        }
      }
      return undefined;
    };

    const parseNumber = (value: any, defaultVal = 0): number => {
      if (value === undefined || value === null) return defaultVal;
      const num = typeof value === 'string' 
        ? parseFloat(value.replace(/[^0-9.-]/g, ''))
        : value;
      return isNaN(num) ? defaultVal : num;
    };

    const parseIntent = (value: any): NormalizedKeywordData['intent'] => {
      if (!value) return 'unknown';
      const lower = String(value).toLowerCase();
      if (lower.includes('info')) return 'informational';
      if (lower.includes('nav')) return 'navigational';
      if (lower.includes('trans')) return 'transactional';
      if (lower.includes('comm')) return 'commercial';
      return 'unknown';
    };

    return {
      keyword: String(getValue('keyword') || '').trim(),
      volume: parseNumber(getValue('volume')),
      difficulty: parseNumber(getValue('difficulty')),
      cpc: parseNumber(getValue('cpc')),
      competition: parseNumber(getValue('competition')),
      intent: parseIntent(getValue('intent')),
      trend: [],
      position: getValue('position') ? parseNumber(getValue('position')) : undefined,
      url: getValue('url'),
      clicks: getValue('clicks') ? parseNumber(getValue('clicks')) : undefined,
      impressions: getValue('impressions') ? parseNumber(getValue('impressions')) : undefined,
      ctr: getValue('ctr') ? parseNumber(getValue('ctr')) : undefined,
      source,
      rawData: row,
    };
  }

  /**
   * Normalize a single backlink row
   */
  private normalizeBacklinkRow(
    row: Record<string, any>,
    mapping: ColumnMapping,
    source: DataSourceType,
    targetDomain?: string,
  ): NormalizedBacklinkData {
    const getValue = (field: string): any => {
      const possibleColumns = mapping[field] || [];
      for (const col of possibleColumns) {
        if (row[col] !== undefined && row[col] !== null && row[col] !== '') {
          return row[col];
        }
      }
      return undefined;
    };

    const parseNumber = (value: any, defaultVal = 0): number => {
      if (value === undefined || value === null) return defaultVal;
      const num = typeof value === 'string'
        ? parseFloat(value.replace(/[^0-9.-]/g, ''))
        : value;
      return isNaN(num) ? defaultVal : num;
    };

    const parseDate = (value: any): Date => {
      if (!value) return new Date();
      const date = new Date(value);
      return isNaN(date.getTime()) ? new Date() : date;
    };

    const parseDoFollow = (value: any): boolean => {
      if (value === undefined || value === null) return true;
      const str = String(value).toLowerCase();
      return !str.includes('nofollow') && !str.includes('no follow');
    };

    const sourceUrl = getValue('sourceUrl') || '';
    let sourceDomain = getValue('sourceDomain') || '';
    
    if (!sourceDomain && sourceUrl) {
      try {
        sourceDomain = new URL(sourceUrl).hostname;
      } catch {
        sourceDomain = '';
      }
    }

    return {
      sourceUrl,
      sourceDomain,
      targetUrl: getValue('targetUrl') || '',
      targetDomain: targetDomain || '',
      anchorText: String(getValue('anchorText') || '').trim(),
      domainRating: parseNumber(getValue('domainRating')),
      urlRating: parseNumber(getValue('urlRating')),
      dofollow: parseDoFollow(getValue('dofollow')),
      firstSeen: parseDate(getValue('firstSeen')),
      lastSeen: parseDate(getValue('lastSeen')),
      isLost: false,
      traffic: parseNumber(getValue('traffic')),
      source,
      rawData: row,
    };
  }
}
