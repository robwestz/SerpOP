/**
 * Dashboard metrics and activity types
 * Used for main dashboard overview
 */

/**
 * Dashboard overview metrics
 * GET /api/v1/dashboard/metrics
 */
export interface DashboardMetrics {
  total_customers: number;      // Total number of customers
  total_links: number;          // Total backlinks across all customers
  total_publishers: number;     // Total unique publisher domains
  total_domains: number;        // Total unique domains
  avg_links_per_customer: number;
  growth_last_month: number;    // New links in last month
  growth_percentage: number;    // Growth rate percentage
}

/**
 * Activity feed item
 * Shows recent system activity
 */
export interface ActivityItem {
  id: string;
  type: 'new_link' | 'new_customer' | 'milestone' | 'alert';
  title: string;
  description: string;
  timestamp: string;            // ISO datetime string
  customer?: string;            // Customer brand (optional)
  metadata?: Record<string, any>;
}

/**
 * Quick stat display
 * For metric cards
 */
export interface QuickStat {
  label: string;
  value: number | string;
  change?: number;              // Change from previous period
  trend?: 'up' | 'down' | 'stable';
  icon?: string;                // Icon name
}

/**
 * Top performers data
 * Shows best performing customers
 */
export interface TopPerformer {
  customer_id: number;
  brand: string;
  canonical_root: string;
  link_count: number;
  growth_rate: number;
  rank: number;
}

/**
 * System health status
 */
export interface SystemHealth {
  status: 'healthy' | 'warning' | 'critical';
  last_update: string;          // ISO datetime
  metrics: {
    api_response_time: number;  // ms
    cache_hit_rate: number;     // percentage
    active_customers: number;
  };
}
