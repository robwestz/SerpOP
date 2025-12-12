/**
 * Analysis and metrics types
 * Used for customer analysis, growth tracking, and reporting
 */

/**
 * Monthly growth data point
 * Used in growth charts
 */
export interface GrowthData {
  month: string;            // YYYY-MM format
  count: number;            // Number of links in that month
  cumulative: number;       // Cumulative total up to that month
}

/**
 * Top publisher entry
 * Shows which domains link to customer most
 */
export interface TopPublisher {
  pub_domain: string;       // Publisher domain
  link_count: number;       // Number of links from this publisher
  percentage: number;       // Percentage of total links
}

/**
 * Top anchor text entry
 * Shows most common anchor texts
 */
export interface TopAnchor {
  anchor_text: string;      // The anchor text
  count: number;            // Number of times used
  percentage?: number;      // Percentage of total (optional)
}

/**
 * Top target URL entry
 * Shows which customer pages get most links
 */
export interface TopTarget {
  target_url: string;       // Target URL
  link_count: number;       // Number of links to this URL
  percentage?: number;      // Percentage of total
}

/**
 * Complete customer analysis
 * GET /api/v1/customers/{id}/analysis
 */
export interface CustomerAnalysis {
  customer_id: number;
  brand: string;
  canonical_root: string;
  growth_data: GrowthData[];
  top_publishers: TopPublisher[];
  top_anchors: TopAnchor[];
  top_targets?: TopTarget[];
  monthly_breakdown: Array<{
    month: string;
    count: number;
  }>;
}

/**
 * Anchor text distribution
 * More detailed anchor analysis
 */
export interface AnchorDistribution {
  anchor_text: string;
  count: number;
  percentage: number;
  first_seen?: string;      // ISO date
  last_seen?: string;       // ISO date
}

/**
 * Domain quality metrics
 * For advanced analysis
 */
export interface DomainQuality {
  domain: string;
  domain_authority?: number;
  spam_score?: number;
  link_count: number;
  trust_flow?: number;
  citation_flow?: number;
}

/**
 * Temporal pattern data
 * Shows trends over time
 */
export interface TemporalPattern {
  period: string;           // Time period (month, quarter, year)
  links: number;            // Number of links
  trend: 'up' | 'down' | 'stable';  // Trend direction
  change_percentage?: number;
}

/**
 * Link velocity metrics
 * Shows acquisition rate
 */
export interface LinkVelocity {
  avg_per_month: number;
  trend: 'accelerating' | 'stable' | 'declining';
  peak_month: {
    month: string;
    count: number;
  };
  low_month: {
    month: string;
    count: number;
  };
}

/**
 * Comparison data between two periods
 */
export interface PeriodComparison {
  period1: {
    start: string;
    end: string;
    metrics: {
      total_links: number;
      unique_domains: number;
      target_urls: number;
      new_domains: number;
    };
  };
  period2: {
    start: string;
    end: string;
    metrics: {
      total_links: number;
      unique_domains: number;
      target_urls: number;
      new_domains: number;
    };
  };
  changes: {
    total_links: number;
    unique_domains: number;
    target_urls: number;
    new_domains: number;
  };
}
