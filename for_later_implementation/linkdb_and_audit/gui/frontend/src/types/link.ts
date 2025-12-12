/**
 * Link/Backlink types matching backend models
 * 
 * IMPORTANT: Field names must match backend EXACTLY
 */

/**
 * Link model - matches backend Link table
 * This is the core backlink data structure
 */
export interface Link {
  id: number;               // Auto-increment ID
  customer_id: number;      // Foreign key to Customer
  canonical_root: string;   // Customer domain
  brand: string;            // Customer brand
  pub_domain: string;       // Publisher domain (where link appears)
  target_url: string;       // Full URL to customer page
  anchor_text: string;      // Link anchor text
  published_at: string;     // ISO date: YYYY-MM-DD
  inserted_at: string;      // ISO datetime: YYYY-MM-DDTHH:MM:SS
}

/**
 * Link filter parameters
 * Used for searching and filtering links
 */
export interface LinkFilters {
  pub_domain?: string;      // Filter by publisher domain
  target_url?: string;      // Filter by target URL
  anchor_text?: string;     // Filter by anchor text
  from_date?: string;       // Date range start (YYYY-MM)
  to_date?: string;         // Date range end (YYYY-MM)
}

/**
 * Link statistics
 * Aggregated stats about links
 */
export interface LinkStats {
  total: number;
  unique_domains: number;
  unique_targets: number;
  date_range: {
    earliest: string;       // ISO date string
    latest: string;         // ISO date string
  };
}

/**
 * Link creation payload
 */
export interface LinkPayload {
  customer_id: number;
  pub_domain: string;
  target_url: string;
  anchor_text: string;
  published_at: string;     // YYYY-MM-DD format
}

/**
 * Link update payload
 */
export interface LinkUpdatePayload {
  pub_domain?: string;
  target_url?: string;
  anchor_text?: string;
  published_at?: string;
}
